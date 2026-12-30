"""Integration tests for full mission lifecycle, FastAPI endpoints, approval workflow, timeout, and rejection."""
import asyncio
import sys
from unittest.mock import AsyncMock, MagicMock, patch
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, ".")

import main
import security
from guardrail import GuardrailEngine, ActionProposal, reset_guardian
from agent import run_mission


class _FakePlaywrightCtx:
    def __init__(self, page):
        self.browser = MagicMock()
        self.browser.close = AsyncMock()
        self.context = MagicMock()
        self.context.new_page = AsyncMock(return_value=page)
        self.browser.new_context = AsyncMock(return_value=self.context)
        self.chromium = MagicMock()
        self.chromium.launch = AsyncMock(return_value=self.browser)

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False


def _make_page(url="https://example.com", empty=False):
    page = MagicMock()
    page.url = url
    page.goto = AsyncMock()
    page.wait_for_timeout = AsyncMock()
    page.content = AsyncMock(return_value="" if empty else "<html><body>" + "ok " * 100 + "</body></html>")
    page.on = MagicMock()
    page.evaluate = AsyncMock(side_effect=['[1] BUTTON: "Buy" (id: #buy)', 1] * 10)
    page.query_selector_all = AsyncMock(return_value=[])
    page.screenshot = AsyncMock(return_value=b"\x89PNG\r\n\x1a\n")
    return page


class TestMissionLifecycleIntegration:
    """Full mission lifecycle: start -> observe -> act -> evaluate -> finish."""

    def setup_method(self):
        reset_guardian()
        security.set_dev_mode(False)

    @pytest.mark.asyncio
    async def test_full_mission_observe_act_evaluate_finish_clean(self):
        page = _make_page()
        pw_ctx = _FakePlaywrightCtx(page)
        events = []

        async def log_cb(entry):
            events.append(entry)

        actions = [
            {"thought": "Click buy button", "action": "click", "target_id": 1, "value": ""},
            {"thought": "No bug detected", "action": "finish", "target_id": 0, "value": "No bug detected"},
        ]

        with patch("playwright.async_api.async_playwright", return_value=pw_ctx), \
             patch("agent.get_next_action", new=AsyncMock(side_effect=actions)), \
             patch("agent.resolve_and_act", new=AsyncMock(return_value="clicked [1]")), \
             patch("sensors.run_axe", new=AsyncMock(return_value="[axe: no violations]")):
            result = await run_mission(
                "https://example.com",
                "Check buy button",
                log_cb,
                max_steps=5,
                guardian=GuardrailEngine(),
                mission_id="m-clean",
            )

        assert result["verdict"] == "CLEAN"
        assert len(result["steps"]) == 2
        types = [e["type"] for e in events]
        assert "observe" in types
        assert "think" in types
        assert "act_result" in types
        pw_ctx.browser.close.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_full_mission_bug_found_from_console_500(self):
        page = _make_page()
        pw_ctx = _FakePlaywrightCtx(page)
        events = []

        async def log_cb(entry):
            events.append(entry)

        with patch("playwright.async_api.async_playwright", return_value=pw_ctx), \
             patch("agent.get_console_snapshot", return_value="Console Errors:\nHTTP 500 https://example.com/api/pay"), \
             patch("agent.get_next_action", new=AsyncMock(return_value={"thought": "Found 500", "action": "finish", "target_id": 0, "value": "Server error"})), \
             patch("sensors.run_axe", new=AsyncMock(return_value="[axe: no violations]")):
            result = await run_mission(
                "https://example.com",
                "Checkout fails",
                log_cb,
                max_steps=5,
                guardian=GuardrailEngine(),
                mission_id="m-bug",
            )

        assert result["verdict"] == "BUG_FOUND"
        assert "500" in result["summary"] or "failing" in result["summary"].lower()

    @pytest.mark.asyncio
    async def test_mission_goto_failure_returns_failed(self):
        page = _make_page(empty=True)
        page.goto = AsyncMock(side_effect=RuntimeError("ERR_CONNECTION_REFUSED"))
        pw_ctx = _FakePlaywrightCtx(page)

        with patch("playwright.async_api.async_playwright", return_value=pw_ctx):
            result = await run_mission(
                "https://example.com",
                "Load page",
                AsyncMock(),
                max_steps=2,
                guardian=GuardrailEngine(),
                mission_id="m-fail",
            )

        assert result["verdict"] == "FAILED"
        assert "Could not load" in result["summary"]
        pw_ctx.browser.close.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_mission_cancelled_mid_run_returns_stopped(self):
        page = _make_page()
        pw_ctx = _FakePlaywrightCtx(page)

        with patch("playwright.async_api.async_playwright", return_value=pw_ctx), \
             patch("sensors.run_axe", new=AsyncMock(return_value="[axe: no violations]")):
            result = await run_mission(
                "https://example.com",
                "Cancel test",
                AsyncMock(),
                is_cancelled=lambda: True,
                guardian=GuardrailEngine(),
                mission_id="m-stop",
            )

        assert result["verdict"] == "STOPPED"

    @pytest.mark.asyncio
    async def test_mission_approval_approved_executes_action(self):
        page = _make_page()
        pw_ctx = _FakePlaywrightCtx(page)
        guardian = GuardrailEngine()
        events = []

        async def log_cb(entry):
            events.append(entry)
            if entry.get("type") == "approval_pending":
                guardian.approve(entry["approval_id"])

        actions = [
            {"thought": "Click delete all", "action": "click", "target_id": 1, "value": "Delete All Records"},
            {"thought": "Done", "action": "finish", "target_id": 0, "value": "Completed"},
        ]

        with patch("playwright.async_api.async_playwright", return_value=pw_ctx), \
             patch("agent.get_next_action", new=AsyncMock(side_effect=actions)), \
             patch("agent.resolve_and_act", new=AsyncMock(return_value="clicked [1]")) as act_mock, \
             patch("sensors.run_axe", new=AsyncMock(return_value="[axe: no violations]")):
            result = await run_mission(
                "https://example.com",
                "Delete records",
                log_cb,
                max_steps=5,
                guardian=guardian,
                mission_id="m-approve",
            )

        assert result["verdict"] == "CLEAN"
        assert any(e["type"] == "approval_granted" for e in events)
        act_mock.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_mission_guardrail_block_skips_execution(self):
        page = _make_page()
        pw_ctx = _FakePlaywrightCtx(page)
        events = []

        async def log_cb(entry):
            events.append(entry)

        actions = [
            {"thought": "Run arbitrary code", "action": "execute_code", "target_id": 0, "value": "alert(1)"},
            {"thought": "Done", "action": "finish", "target_id": 0, "value": "No bug detected"},
        ]

        with patch("playwright.async_api.async_playwright", return_value=pw_ctx), \
             patch("agent.get_next_action", new=AsyncMock(side_effect=actions)), \
             patch("agent.resolve_and_act", new=AsyncMock()) as act_mock, \
             patch("sensors.run_axe", new=AsyncMock(return_value="[axe: no violations]")):
            result = await run_mission(
                "https://example.com",
                "Test block",
                log_cb,
                max_steps=5,
                guardian=GuardrailEngine(),
                mission_id="m-block",
            )

        assert any(e["type"] == "guardrail_block" for e in events)
        act_mock.assert_not_awaited()
        assert result["verdict"] == "CLEAN"


class TestFastAPIEndpointsIntegration:
    """Integration tests for FastAPI routes in main.py."""

    def setup_method(self):
        reset_guardian()
        security.set_dev_mode(False)
        main._rate.clear()
        main.log_queues.clear()
        main.reports_store.clear()
        main.cancel_flags.clear()

    def test_health_and_ai_status_and_reports(self):
        client = TestClient(main.app)
        r_health = client.get("/health")
        assert r_health.status_code == 200
        assert r_health.json()["status"] == "ok"

        with patch("llm_client.verify_connection", new=AsyncMock(return_value={"live": False, "model": None, "checked": True})):
            r_ai = client.get("/api/ai-status")
            assert r_ai.status_code == 200
            assert "provider" in r_ai.json()

        with patch("main.get_reports", return_value=[]):
            r_rep = client.get("/api/reports")
            assert r_rep.status_code == 200
            assert r_rep.json() == []

    def test_start_mission_rejects_ssrf_and_enforces_rate_limit(self):
        client = TestClient(main.app)
        r_ssrf = client.post("/api/mission", json={
            "url": "http://127.0.0.1:8000/admin",
            "bug_description": "test ssrf",
        })
        assert r_ssrf.status_code == 400
        assert "Invalid URL" in r_ssrf.json()["detail"]

        # Exhaust rate limit (10/min)
        with patch("main.run_mission", new=AsyncMock(return_value={"verdict": "CLEAN", "steps": [], "console_errors": ""})), \
             patch("main.create_session", side_effect=[f"m-{i}" for i in range(12)]), \
             patch("main.save_report"):
            for _ in range(9):
                resp = client.post("/api/mission", json={"url": "https://example.com", "bug_description": "test"})
                assert resp.status_code == 200
            resp_429 = client.post("/api/mission", json={"url": "https://example.com", "bug_description": "test"})
            assert resp_429.status_code == 429

    def test_stop_and_report_and_screenshot_and_dismiss(self, tmp_path):
        client = TestClient(main.app)
        main.log_queues["m-1"] = asyncio.Queue()
        r_stop = client.post("/api/stop/m-1")
        assert r_stop.status_code == 200
        assert r_stop.json()["ok"] is True

        r_stop_generic = client.post("/api/stop", json={"mission_id": "m-1"})
        assert r_stop_generic.status_code == 200
        assert r_stop_generic.json()["ok"] is True

        main.reports_store["m-1"] = {"session_id": "m-1", "verdict": "CLEAN", "summary": "ok"}
        r_get = client.get("/api/report/m-1")
        assert r_get.status_code == 200
        assert r_get.json()["verdict"] == "CLEAN"

        assert client.get("/api/report/missing-id").status_code == 404
        assert client.get("/api/screenshot/nonexistent.png").status_code == 404

        r_dismiss = client.post("/api/reports/m-1/dismiss")
        assert r_dismiss.status_code == 200
        assert r_dismiss.json()["ok"] is True

    def test_approval_endpoints_approve_reject_and_status(self):
        client = TestClient(main.app)
        from guardrail import get_guardian
        g = get_guardian()
        aid1 = g.create_approval_request(ActionProposal(action="click", value="Delete All"), "m-app")
        aid2 = g.create_approval_request(ActionProposal(action="click", value="Transfer Funds"), "m-app")

        r_list = client.get("/api/approvals/m-app")
        assert r_list.status_code == 200
        assert r_list.json()["count"] == 2

        r_status = client.get(f"/api/approval/{aid1}/status")
        assert r_status.status_code == 200
        assert r_status.json()["status"] == "PENDING"

        r_app = client.post("/api/approval", json={"approval_id": aid1, "decision": "approve"})
        assert r_app.status_code == 200
        assert r_app.json()["status"] == "APPROVED"

        r_rej = client.post("/api/approval", json={"approval_id": aid2, "decision": "reject"})
        assert r_rej.status_code == 200
        assert r_rej.json()["status"] == "REJECTED"

        r_bad = client.post("/api/approval", json={"approval_id": "none", "decision": "invalid"})
        assert r_bad.status_code == 200
        assert r_bad.json()["ok"] is False

        assert client.get("/api/approval/unknown/status").status_code == 404
