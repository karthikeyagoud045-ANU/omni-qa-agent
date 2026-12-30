"""FastAPI — SSE logs, mission lifecycle, trust boundary."""
import asyncio, json, uuid, time, os
from pathlib import Path
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, HTTPException, Query, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse, Response, StreamingResponse
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse
from supabase_client import (
    create_session,
    save_report,
    get_reports,
    save_event,
    get_persisted_events,
    update_approval_status,
)
from agent import run_mission
from security import validate_url, set_dev_mode
from guardrail import GuardrailEngine, get_guardian
from streaming import (
    get_or_create_runtime,
    get_runtime,
    get_frame_payload,
    get_browser_state,
    get_mission_state,
    record_event,
    get_events as get_runtime_events,
    update_state,
)

app = FastAPI(
    title="Omni-QA Agent",
    version="2.0",
    description="Autonomous QA agent backend with SSRF protection, deterministic guardrails, human-in-the-loop approvals, and live browser streaming.",
)

# CORS — ponytail: allow 5173 only, not wildcard *
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173","http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory log bus — ponytail: dict not Redis until multi-instance
log_queues: Dict[str, asyncio.Queue] = {}
reports_store: Dict[str, dict] = {}
cancel_flags: Dict[str, bool] = {}
# Per-mission guardrail engines so approval endpoints control the running mission
guardians: Dict[str, GuardrailEngine] = {}


def _find_guardian_for_approval(approval_id: str) -> GuardrailEngine:
    for g in guardians.values():
        if approval_id in g._approval_store:
            return g
    return get_guardian()
# ponytail: in-memory rate limiter, Redis if multi-instance
_rate: Dict[str, list] = {}
def _allow(ip: str, limit=10, window=60) -> bool:
    now = time.time()
    lst = _rate.get(ip, [])
    lst = [t for t in lst if now - t < window]
    if len(lst) >= limit:
        _rate[ip] = lst
        return False
    lst.append(now)
    _rate[ip] = lst
    return True

class MissionReq(BaseModel):
    url: str = Field(..., description="Target HTTP/HTTPS URL to audit")
    bug_description: str = Field(..., description="Issue or flow description for the agent")
    mode: str = Field(default="bug_hunter", description="Mission mode: bug_hunter | preflight | full_audit | quick_check")


class FrameResponse(BaseModel):
    mission_id: str
    frame_seq: int
    content_type: str = "image/jpeg"
    base64: str
    streaming_mode: str
    connected: bool
    url: str = ""
    step: int = 0
    current_action: str = ""
    updated_at: float


class BrowserStateResponse(BaseModel):
    mission_id: str
    connected: bool
    streaming_mode: str
    frame_seq: int
    url: str = ""
    step: int = 0
    current_action: str = ""
    updated_at: float


class MissionStateResponse(BaseModel):
    mission_id: str
    status: str
    url: str = ""
    mode: str = "bug_hunter"
    ai_mode: str = "mock"
    step: int = 0
    current_action: str = ""
    connected: bool
    streaming_mode: str
    frame_seq: int
    event_seq: int
    verdict: Optional[str] = None
    pending_approvals_count: int = 0
    updated_at: float


class EventHistoryResponse(BaseModel):
    mission_id: str
    events: List[Dict[str, Any]]
    count: int
    source: str

@app.get("/health")
async def health():
    return {"status":"ok","time":time.time()}

@app.get("/api/ai-status")
async def ai_status():
    from llm_client import get_ai_status, verify_connection, get_provider
    s = get_ai_status()
    if not s.get("checked"):
        s = await verify_connection()
    return {"live": s.get("live", False), "model": s.get("model"), "checked": s.get("checked", False), "provider": get_provider() if s.get("live") else "Auto-pilot"}

@app.on_event("startup")
async def startup_ai_check():
    try:
        from llm_client import verify_connection
        await verify_connection()
    except Exception as e:
        print(f"startup AI check failed: {e}")
    # Enable dev mode for local testing (saucedemo, etc.)
    dev_mode = os.getenv("DEV_MODE", "false").lower() == "true"
    set_dev_mode(dev_mode)
    if dev_mode:
        print("DEV MODE: Local host access enabled for testing")

@app.get("/api/reports")
async def list_reports():
    return get_reports()

@app.post("/api/mission")
async def start_mission(req: MissionReq, request: Request):
    ip = request.client.host if request.client else "127.0.0.1"
    if not _allow(ip):
        raise HTTPException(429, "Rate limited: 10 missions/min")
    # Validate URL — SSRF guard: block private IPs, validate hostname resolution
    is_valid, error_msg = validate_url(req.url)
    if not is_valid:
        raise HTTPException(400, f"Invalid URL: {error_msg}")

    mode = req.mode if req.mode in ("bug_hunter","preflight","full_audit","quick_check") else "bug_hunter"
    # normalize new terminology to legacy values
    if mode in ("full_audit","bug_hunter"): mode = "bug_hunter"
    if mode in ("quick_check","preflight"): mode = "preflight"
    ai_mode = "mock"
    try:
        from llm_client import get_ai_status
        ai_mode = "live" if get_ai_status().get("live") else "mock"
    except Exception:
        pass
    mission_id = create_session(req.url, req.bug_description, mode, ai_mode=ai_mode)
    log_queues[mission_id] = asyncio.Queue()
    get_or_create_runtime(mission_id, url=req.url, mode=mode, ai_mode=ai_mode)
    guardians[mission_id] = GuardrailEngine(dev_mode=os.getenv("DEV_MODE", "false").lower() == "true")

    async def log_cb(entry: dict):
        enriched = record_event(mission_id, entry)
        save_event(mission_id, enriched)
        await log_queues[mission_id].put(enriched)

    async def runner():
        # reset deterministic mock counter per mission
        try:
            from llm_client import reset_mock
            reset_mock()
        except: pass
        def is_cancelled(): return cancel_flags.get(mission_id, False)

        guardian = guardians[mission_id]
        update_state(mission_id, status="running")

        result = await run_mission(
            req.url, req.bug_description, log_cb,
            is_cancelled=is_cancelled,
            guardian=guardian,
            mission_id=mission_id
        )
        result["mode"] = mode
        reports_store[mission_id] = result
        save_report(mission_id, result)
        # formatted verdict line, not raw JSON dump
        steps_n = len(result.get("steps", []))
        console_n = len([l for l in result.get("console_errors","").splitlines() if "HTTP" in l])
        verdict = result.get("verdict","")
        shot = "saved" if result.get("screenshot_url") or result.get("screenshot_b64") else "none"
        done_event = record_event(
            mission_id,
            {"type":"done","msg":f"VERDICT: {verdict} | steps: {steps_n} | console errors: {console_n} | screenshot: {shot}"},
        )
        save_event(mission_id, done_event)
        await log_queues[mission_id].put(done_event)
        await log_queues[mission_id].put(None)  # sentinel
        cancel_flags.pop(mission_id, None)

    asyncio.create_task(runner())
    return {"mission_id": mission_id}

@app.post("/api/stop")
async def stop_mission_generic(payload: dict = None):
    mid = (payload or {}).get("mission_id") if isinstance(payload, dict) else None
    if mid and mid in cancel_flags or mid in log_queues:
        cancel_flags[mid]=True
        if mid in log_queues:
            await log_queues[mid].put({"type":"info","msg":"Audit stopped by user."})
        return {"ok": True, "mission_id": mid}
    # if no id, stop most recent running
    for mid in list(log_queues.keys()):
        if mid not in reports_store:
            cancel_flags[mid]=True
            await log_queues[mid].put({"type":"info","msg":"Audit stopped by user."})
            return {"ok": True, "mission_id": mid}
    return {"ok": False}

@app.post("/api/stop/{mission_id}")
async def stop_mission(mission_id: str):
    cancel_flags[mission_id]=True
    if mission_id in log_queues:
        await log_queues[mission_id].put({"type":"info","msg":"Audit stopped by user."})
    return {"ok": True, "mission_id": mission_id}

@app.get("/api/stream/{mission_id}")
async def stream_logs(mission_id: str):
    if mission_id not in log_queues:
        raise HTTPException(404, "mission not found")

    async def gen():
        q = log_queues[mission_id]
        while True:
            item = await q.get()
            if item is None:
                yield {"event":"done","data": json.dumps({"done":True})}
                break
            yield {"event":"log","data": json.dumps(item)}
    return EventSourceResponse(gen())

@app.get("/api/screenshot/{fname}")
async def get_screenshot(fname: str):
    p = Path(__file__).parent / "screenshots" / fname
    if not p.exists():
        raise HTTPException(404, "screenshot not found")
    return FileResponse(p, media_type="image/png")

@app.post("/api/reports/{report_id}/dismiss")
async def dismiss_report(report_id: str):
    # mark dismissed locally and in supabase best-effort
    try:
        from supabase_client import get_supabase, _load_local, _save_local, _iso_now
        sb=get_supabase()
        if sb:
            try:
                sb.table("bug_reports").update({"dismissed": True}).eq("id", report_id).execute()
            except:
                try: sb.table("bug_reports").update({"dismissed": True}).eq("session_id", report_id).execute()
                except: pass
        # local file
        data=_load_local()
        for r in data:
            if r.get("id")==report_id or r.get("session_id")==report_id:
                r["dismissed"]=True
                break
        _save_local(data)
        # in-mem
        for k,v in reports_store.items():
            if k==report_id or v.get("id")==report_id or v.get("session_id")==report_id:
                v["dismissed"]=True
    except Exception as e:
        print(f"dismiss fail {e}")
    return {"ok": True}

@app.get("/api/report/{mission_id}")
async def get_report(mission_id: str):
    if mission_id in reports_store:
        return reports_store[mission_id]
    # fallback to local file
    for r in get_reports():
        if r.get("session_id")==mission_id or r.get("id")==mission_id:
            return r
    raise HTTPException(404, "report not found")

# Approval Management Endpoints (Phase 3: Human-in-the-Loop)
class ApprovalReq(BaseModel):
    approval_id: str
    decision: str = Field(..., description="'approve' or 'reject'")


@app.get("/api/approvals/{mission_id}", tags=["approvals"])
async def get_approvals(mission_id: str):
    """Get pending approvals for a mission."""
    guardian = guardians.get(mission_id) or get_guardian()
    pending = guardian.get_pending_approvals()
    mission_approvals = [a for a in pending if a.get("mission_id") == mission_id]
    return {"approvals": mission_approvals, "count": len(mission_approvals)}


@app.post("/api/approval", tags=["approvals"])
async def approve_action(req: ApprovalReq):
    """Approve or reject a pending action approval."""
    guardian = _find_guardian_for_approval(req.approval_id)

    if req.decision == "approve":
        result = guardian.approve(req.approval_id)
        if result:
            update_approval_status(req.approval_id, "APPROVED")
            return {"ok": True, "status": "APPROVED", "approval_id": req.approval_id}
        return {"ok": False, "error": "Approval not found or expired"}

    elif req.decision == "reject":
        result = guardian.reject(req.approval_id)
        if result:
            update_approval_status(req.approval_id, "REJECTED")
            return {"ok": True, "status": "REJECTED", "approval_id": req.approval_id}
        return {"ok": False, "error": "Approval not found or already processed"}

    return {"ok": False, "error": "Invalid decision"}


@app.get("/api/approval/{approval_id}/status", tags=["approvals"])
async def get_approval_status(approval_id: str):
    """Get detailed status of a specific approval."""
    guardian = _find_guardian_for_approval(approval_id)
    approval = guardian._approval_store.get(approval_id)
    if not approval:
        raise HTTPException(404, "Approval not found")
    return {"approval_id": approval_id, **approval}


# --- Phase 4: Live Browser Frame Streaming Endpoints ---

@app.get("/api/stream/frame/{mission_id}", tags=["streaming"])
async def get_latest_frame(mission_id: str, format: str = Query("json", pattern="^(json|raw)$")):
    """Get the latest captured browser frame (CDP screencast or checkpoint fallback)."""
    if format == "raw":
        rt = get_runtime(mission_id)
        if rt is None or rt.last_frame is None:
            raise HTTPException(404, "frame not available")
        return Response(content=rt.last_frame, media_type=rt.last_frame_mime)
    payload = get_frame_payload(mission_id)
    if payload is None:
        raise HTTPException(404, "frame not available")
    return FrameResponse(**payload)


@app.get("/api/frame/{mission_id}/0", response_model=FrameResponse, tags=["streaming"])
async def get_frame_alias(mission_id: str):
    """Alias matching shared frontend contract for latest frame."""
    payload = get_frame_payload(mission_id)
    if payload is None:
        raise HTTPException(404, "frame not available")
    return FrameResponse(**payload)


@app.get("/api/stream/mjpeg/{mission_id}", tags=["streaming"])
async def stream_mjpeg(mission_id: str):
    """Stream browser frames as multipart MJPEG."""
    rt = get_runtime(mission_id)
    if rt is None:
        raise HTTPException(404, "mission not found")

    async def gen():
        last_seq = -1
        while True:
            cur = get_runtime(mission_id)
            if cur is None:
                break
            if cur.last_frame is not None and cur.frame_seq != last_seq:
                last_seq = cur.frame_seq
                yield (
                    b"--frame\r\n"
                    b"Content-Type: " + cur.last_frame_mime.encode("ascii") + b"\r\n\r\n"
                    + cur.last_frame
                    + b"\r\n"
                )
            if cur.status in ("completed", "stopped", "error") and cur.frame_seq == last_seq:
                break
            try:
                await asyncio.wait_for(cur.frame_event.wait(), timeout=1.0)
            except asyncio.TimeoutError:
                continue

    return StreamingResponse(gen(), media_type="multipart/x-mixed-replace; boundary=frame")


@app.websocket("/api/stream/ws/{mission_id}")
async def stream_frames_ws(websocket: WebSocket, mission_id: str):
    """Stream live browser frames over WebSocket as JSON messages."""
    await websocket.accept()
    last_seq = -1
    try:
        while True:
            rt = get_runtime(mission_id)
            if rt is None:
                await websocket.send_json({"type": "waiting", "mission_id": mission_id})
                await asyncio.sleep(0.5)
                continue
            if rt.last_frame is not None and rt.frame_seq != last_seq:
                last_seq = rt.frame_seq
                payload = get_frame_payload(mission_id)
                if payload:
                    await websocket.send_json({"type": "frame", **payload})
            if rt.status in ("completed", "stopped", "error") and rt.frame_seq == last_seq:
                await websocket.send_json({"type": "done", "mission_id": mission_id, "status": rt.status})
                break
            try:
                await asyncio.wait_for(rt.frame_event.wait(), timeout=1.0)
            except asyncio.TimeoutError:
                continue
    except WebSocketDisconnect:
        return


@app.get("/api/browser/{mission_id}/state", response_model=BrowserStateResponse, tags=["streaming"])
async def browser_state(mission_id: str):
    """Get live browser connection and streaming state for a mission."""
    state = get_browser_state(mission_id)
    if state is None:
        raise HTTPException(404, "mission not found")
    return BrowserStateResponse(**state)


# --- Phase 9: Mission State & Event History Endpoints ---

@app.get("/api/mission/{mission_id}/state", response_model=MissionStateResponse, tags=["missions"])
async def mission_state(mission_id: str):
    """Get current mission lifecycle, browser, and approval state."""
    guardian = guardians.get(mission_id) or get_guardian()
    pending_count = len([a for a in guardian.get_pending_approvals() if a.get("mission_id") == mission_id])
    state = get_mission_state(mission_id, pending_approvals_count=pending_count)
    if state is None:
        # Fall back to stored report if mission finished in a previous process
        for r in get_reports():
            if r.get("session_id") == mission_id or r.get("id") == mission_id:
                return MissionStateResponse(
                    mission_id=mission_id,
                    status=r.get("status", "completed"),
                    url=r.get("url", ""),
                    mode=r.get("mode", "bug_hunter"),
                    ai_mode=r.get("ai_mode", "mock"),
                    step=len(r.get("steps", [])),
                    current_action="completed",
                    connected=False,
                    streaming_mode="none",
                    frame_seq=0,
                    event_seq=0,
                    verdict=r.get("verdict"),
                    pending_approvals_count=0,
                    updated_at=time.time(),
                )
        raise HTTPException(404, "mission not found")
    return MissionStateResponse(**state)


@app.get("/api/mission/{mission_id}/events", response_model=EventHistoryResponse, tags=["missions"])
async def mission_events(
    mission_id: str,
    since_seq: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=500),
):
    """Get ordered event history for a mission (in-memory first, persisted fallback)."""
    events = get_runtime_events(mission_id, since_seq=since_seq, limit=limit)
    if events:
        return EventHistoryResponse(mission_id=mission_id, events=events, count=len(events), source="memory")
    persisted = get_persisted_events(mission_id, since_seq=since_seq, limit=limit)
    return EventHistoryResponse(mission_id=mission_id, events=persisted, count=len(persisted), source="persisted")

# ponytail: one runnable check
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
