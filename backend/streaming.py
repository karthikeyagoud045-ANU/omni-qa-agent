"""Live browser frame & mission state store (CDP screencast + checkpoint fallback).

ponytail: in-memory per-process store with bounded event deque and single latest frame.
Upgrade to Redis pub/sub + object storage if scaling beyond one backend instance.
"""
import asyncio
import base64
import time
from collections import deque
from dataclasses import dataclass, field
from typing import Any, Callable, Deque, Dict, List, Optional


MAX_EVENTS_PER_MISSION = 500


@dataclass
class MissionRuntime:
    mission_id: str
    url: str = ""
    mode: str = "bug_hunter"
    ai_mode: str = "mock"
    status: str = "pending"  # pending | running | completed | stopped | error
    connected: bool = False
    streaming_mode: str = "none"  # cdp | checkpoint | none
    step: int = 0
    current_action: str = ""
    verdict: Optional[str] = None
    last_frame: Optional[bytes] = None
    last_frame_mime: str = "image/jpeg"
    frame_seq: int = 0
    frame_updated_at: float = 0.0
    event_seq: int = 0
    events: Deque[Dict[str, Any]] = field(default_factory=lambda: deque(maxlen=MAX_EVENTS_PER_MISSION))
    frame_event: asyncio.Event = field(default_factory=asyncio.Event)
    updated_at: float = field(default_factory=time.time)


_runtimes: Dict[str, MissionRuntime] = {}


def get_or_create_runtime(
    mission_id: str,
    url: str = "",
    mode: Optional[str] = None,
    ai_mode: Optional[str] = None,
) -> MissionRuntime:
    rt = _runtimes.get(mission_id)
    if rt is None:
        rt = MissionRuntime(
            mission_id=mission_id,
            url=url,
            mode=mode or "bug_hunter",
            ai_mode=ai_mode or "mock",
        )
        _runtimes[mission_id] = rt
    else:
        if url and not rt.url:
            rt.url = url
        if mode is not None:
            rt.mode = mode
        if ai_mode is not None:
            rt.ai_mode = ai_mode
    return rt


def get_runtime(mission_id: str) -> Optional[MissionRuntime]:
    return _runtimes.get(mission_id)


def reset_runtimes() -> None:
    """Clear runtime store (for tests)."""
    _runtimes.clear()


def update_state(mission_id: str, **fields: Any) -> MissionRuntime:
    rt = get_or_create_runtime(mission_id)
    for k, v in fields.items():
        if hasattr(rt, k) and k not in ("events", "frame_event", "mission_id"):
            setattr(rt, k, v)
    rt.updated_at = time.time()
    return rt


def record_frame(
    mission_id: str,
    frame_bytes: bytes,
    mime: str = "image/jpeg",
    streaming_mode: str = "checkpoint",
) -> int:
    rt = get_or_create_runtime(mission_id)
    rt.last_frame = frame_bytes
    rt.last_frame_mime = mime
    rt.streaming_mode = streaming_mode
    rt.frame_seq += 1
    rt.frame_updated_at = time.time()
    rt.updated_at = rt.frame_updated_at
    # Wake any waiting MJPEG / WebSocket consumers
    old_event = rt.frame_event
    rt.frame_event = asyncio.Event()
    old_event.set()
    return rt.frame_seq


def get_frame_payload(mission_id: str) -> Optional[Dict[str, Any]]:
    rt = _runtimes.get(mission_id)
    if rt is None or rt.last_frame is None:
        return None
    b64 = base64.b64encode(rt.last_frame).decode("ascii")
    return {
        "mission_id": mission_id,
        "frame_seq": rt.frame_seq,
        "content_type": rt.last_frame_mime,
        "base64": f"data:{rt.last_frame_mime};base64,{b64}",
        "streaming_mode": rt.streaming_mode,
        "connected": rt.connected,
        "url": rt.url,
        "step": rt.step,
        "current_action": rt.current_action,
        "updated_at": rt.frame_updated_at,
    }


def record_event(mission_id: str, entry: Dict[str, Any]) -> Dict[str, Any]:
    rt = get_or_create_runtime(mission_id)
    rt.event_seq += 1
    enriched = {
        **entry,
        "seq": rt.event_seq,
        "ts": entry.get("ts") or time.strftime("%H:%M:%S"),
    }
    if rt.current_action and "current_action" not in enriched:
        enriched["current_action"] = rt.current_action
    rt.events.append(enriched)
    rt.updated_at = time.time()
    return enriched


def get_events(mission_id: str, since_seq: int = 0, limit: int = 200) -> List[Dict[str, Any]]:
    rt = _runtimes.get(mission_id)
    if rt is None:
        return []
    items = [e for e in rt.events if e.get("seq", 0) > since_seq]
    return items[: max(1, min(limit, MAX_EVENTS_PER_MISSION))]


def get_browser_state(mission_id: str) -> Optional[Dict[str, Any]]:
    rt = _runtimes.get(mission_id)
    if rt is None:
        return None
    return {
        "mission_id": mission_id,
        "connected": rt.connected,
        "streaming_mode": rt.streaming_mode,
        "frame_seq": rt.frame_seq,
        "url": rt.url,
        "step": rt.step,
        "current_action": rt.current_action,
        "updated_at": rt.updated_at,
    }


def get_mission_state(mission_id: str, pending_approvals_count: int = 0) -> Optional[Dict[str, Any]]:
    rt = _runtimes.get(mission_id)
    if rt is None:
        return None
    return {
        "mission_id": mission_id,
        "status": rt.status,
        "url": rt.url,
        "mode": rt.mode,
        "ai_mode": rt.ai_mode,
        "step": rt.step,
        "current_action": rt.current_action,
        "connected": rt.connected,
        "streaming_mode": rt.streaming_mode,
        "frame_seq": rt.frame_seq,
        "event_seq": rt.event_seq,
        "verdict": rt.verdict,
        "pending_approvals_count": pending_approvals_count,
        "updated_at": rt.updated_at,
    }


class CDPScreencastController:
    """Manages Chrome DevTools Protocol screencasting with safe fallback."""

    def __init__(self, mission_id: str, quality: int = 60, max_width: int = 1280, max_height: int = 720):
        self.mission_id = mission_id
        self.quality = quality
        self.max_width = max_width
        self.max_height = max_height
        self._cdp = None
        self.active = False

    async def start(self, page: Any) -> bool:
        try:
            self._cdp = await page.context.new_cdp_session(page)

            def _on_frame(event: Dict[str, Any]) -> None:
                data = event.get("data")
                session_id = event.get("sessionId")
                if data:
                    try:
                        raw = base64.b64decode(data)
                        record_frame(self.mission_id, raw, mime="image/jpeg", streaming_mode="cdp")
                    except Exception:
                        pass
                if session_id is not None and self._cdp is not None:
                    asyncio.create_task(self._ack(session_id))

            self._cdp.on("Page.screencastFrame", _on_frame)
            await self._cdp.send(
                "Page.startScreencast",
                {
                    "format": "jpeg",
                    "quality": self.quality,
                    "maxWidth": self.max_width,
                    "maxHeight": self.max_height,
                    "everyNthFrame": 2,
                },
            )
            self.active = True
            update_state(self.mission_id, connected=True, streaming_mode="cdp")
            return True
        except Exception:
            self.active = False
            update_state(self.mission_id, connected=True, streaming_mode="checkpoint")
            return False

    async def _ack(self, session_id: int) -> None:
        if self._cdp is None:
            return
        try:
            await self._cdp.send("Page.screencastFrameAck", {"sessionId": session_id})
        except Exception:
            pass

    async def capture_checkpoint(self, page: Any) -> None:
        """Fallback screenshot capture when CDP screencast is inactive."""
        if self.active:
            return
        try:
            jpeg = await page.screenshot(type="jpeg", quality=self.quality, full_page=False)
            record_frame(self.mission_id, jpeg, mime="image/jpeg", streaming_mode="checkpoint")
        except Exception:
            pass

    async def stop(self) -> None:
        if self._cdp is not None:
            try:
                if self.active:
                    await self._cdp.send("Page.stopScreencast")
            except Exception:
                pass
            try:
                await self._cdp.detach()
            except Exception:
                pass
        self._cdp = None
        self.active = False
        update_state(self.mission_id, connected=False)
