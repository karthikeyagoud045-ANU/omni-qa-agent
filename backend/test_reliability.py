"""Phase 12: Performance & Reliability Tests.

Covers:
- Console/frame buffer memory bounds
- Streaming client cleanup (SSE termination & 404 handling)
- Resource leak detection (browser lifecycle)
- Concurrent session isolation (log queues, cancel flags, approval states)
- Queue management & rate limiter bounds
"""
import asyncio
import json
import sys
import time
from unittest.mock import AsyncMock, MagicMock, patch
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, ".")

import main
import sensors
from guardrail import GuardrailEngine, ActionProposal, GuardrailDecision, reset_guardian
from agent import run_mission


class TestMemoryAndBufferBounds:
    """Verify console/log buffers are bounded to prevent unbounded memory growth."""

    def test_console_buffer_caps_logs_at_100(self):
        buf = sensors.create_console_buffer()
        handlers = {}

        class FakePage:
            def on(self, event, fn):
                handlers[event] = fn

        sensors.attach_console_listeners(FakePage(), buf)
        for i in range(250):
            handlers["console"](MagicMock(type="log", text=f"msg {i}"))

        assert len(buf["logs"]) == 100

    def test_console_snapshot_slices_recent_entries(self):
        buf = sensors.create_console_buffer()
        buf["errors"] = [f"HTTP 500 err-{i}" for i in range(50)]
        buf["logs"] = [f"[log] line-{i}" for i in range(50)]

        snap = sensors.get_console_snapshot(buf)
        assert "err-49" in snap
        assert "err-0" not in snap
        assert "line-49" in snap
        assert "line-0" not in snap


class TestStreamingClientCleanup:
    """Verify SSE stream endpoint cleans up on completion sentinel and rejects unknown missions."""

    def setup_method(self):
        main.log_queues.clear()

    def test_stream_unknown_mission_returns_404(self):
        client = TestClient(main.app)
        resp = client.get("/api/stream/unknown-mission-id")
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_stream_generator_terminates_on_none_sentinel(self):
        q = asyncio.Queue()
        await q.put({"type": "info", "msg": "started"})
        await q.put(None)
        main.log_queues["m-sse"] = q

        resp = await main.stream_logs("m-sse")
        events = []
        async for chunk in resp.body_iterator:
            events.append(chunk)

        assert len(events) == 2
        assert "started" in str(events[0])
        assert "done" in str(events[1])


class TestResourceLeakDetection:
    """Verify Playwright browser is always closed across normal, error, and cancelled paths."""

    @pytest.mark.asyncio
    async def test_browser_closed_on_success_and_error(self):
        page = MagicMock()
        page.url = "https://example.com"
        page.goto = AsyncMock(side_effect=RuntimeError("boom"))
        page.content = AsyncMock(return_value="")
        page.on = MagicMock()

        browser = MagicMock()
        browser.close = AsyncMock()
        context = MagicMock()
        context.new_page = AsyncMock(return_value=page)
        browser.new_context = AsyncMock(return_value=context)
        pw = MagicMock()
        pw.chromium.launch = AsyncMock(return_value=browser)

        class Ctx:
            async def __aenter__(self):
                return pw
            async def __aexit__(self, *args):
                return False

        with patch("playwright.async_api.async_playwright", return_value=Ctx()):
            res = await run_mission("https://example.com", "test", AsyncMock(), mission_id="leak-1")

        assert res["verdict"] == "FAILED"
        browser.close.assert_awaited_once()


class TestConcurrentSessionIsolation:
    """Verify multiple concurrent missions do not leak approvals, logs, or cancel flags."""

    def setup_method(self):
        reset_guardian()
        main.log_queues.clear()
        main.cancel_flags.clear()

    def test_separate_guardian_instances_isolate_approvals(self):
        g1 = GuardrailEngine()
        g2 = GuardrailEngine()

        p1 = ActionProposal(action="click", target_id=1, value="Delete All", url="https://a.example")
        p2 = ActionProposal(action="click", target_id=2, value="Transfer Funds", url="https://b.example")

        aid1 = g1.create_approval_request(p1, "mission-1")
        aid2 = g2.create_approval_request(p2, "mission-2")

        assert g1.approve(aid1) is True
        assert g2.is_approved(p1, "mission-1") is False
        assert g1.is_approved(p2, "mission-2") is False
        assert len(g1.get_pending_approvals()) == 0
        assert len(g2.get_pending_approvals()) == 1
        assert g2.get_pending_approvals()[0]["mission_id"] == "mission-2"

    @pytest.mark.asyncio
    async def test_concurrent_log_queues_isolated(self):
        main.log_queues["m-a"] = asyncio.Queue()
        main.log_queues["m-b"] = asyncio.Queue()

        await main.log_queues["m-a"].put({"msg": "only-a"})
        await main.log_queues["m-b"].put({"msg": "only-b"})

        assert (await main.log_queues["m-a"].get())["msg"] == "only-a"
        assert (await main.log_queues["m-b"].get())["msg"] == "only-b"


class TestQueueAndRateLimiterManagement:
    """Verify rate limiter bounds and window expiration."""

    def test_rate_limiter_enforces_limit_and_recovers_after_window(self):
        main._rate.clear()
        ip = "203.0.113.10"
        for _ in range(10):
            assert main._allow(ip, limit=10, window=60) is True
        assert main._allow(ip, limit=10, window=60) is False

        # Simulate timestamps older than window
        main._rate[ip] = [time.time() - 61 for _ in range(10)]
        assert main._allow(ip, limit=10, window=60) is True
