"""Unit tests for backend modules to achieve 80%+ coverage across security, sensors, llm_client, supabase_client, guardrail, and agent."""
import json
import sys
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch
import pytest

sys.path.insert(0, ".")

import security
import sensors
import llm_client
import supabase_client
from guardrail import GuardrailEngine, ActionProposal, GuardrailDecision, reset_guardian
from agent import _classify_errors


class TestSecurityEdgeCases:
    """Edge cases for URL validation, IP blocking, secret redaction, and display sanitization."""

    def setup_method(self):
        security.set_dev_mode(False)

    def test_non_string_url_rejected(self):
        valid, err = security.validate_url(12345)  # type: ignore[arg-type]
        assert valid is False
        assert "string" in err.lower()

    def test_missing_hostname_rejected(self):
        valid, err = security.validate_url("https:///path/only")
        assert valid is False
        assert "hostname" in err.lower()

    def test_dns_resolves_to_private_ip_blocked(self):
        with patch("security.resolve_host", return_value="10.0.0.5"):
            valid, err = security.validate_url("https://internal.corp.example")
        assert valid is False
        assert "10.0.0.5" in err

    def test_dns_resolves_to_public_ip_allowed(self):
        with patch("security.resolve_host", return_value="93.184.216.34"):
            valid, err = security.validate_url("https://example.com")
        assert valid is True
        assert err == ""

    def test_resolve_host_success_and_failure(self):
        with patch("security.socket.getaddrinfo", return_value=[(2, 1, 6, "", ("93.184.216.34", 0))]):
            assert security.resolve_host("example.com") == "93.184.216.34"

        with patch("security.socket.getaddrinfo", return_value=[(10, 1, 6, "", ("::1", 0, 0, 0))]):
            assert security.resolve_host("ipv6only.example") is None

        with patch("security.socket.getaddrinfo", side_effect=OSError("dns error")):
            assert security.resolve_host("bad.invalid") is None

    def test_is_blocked_ip_handles_non_ipv4_and_exception(self):
        assert security.is_blocked_ip("not-an-ip") is False

    def test_is_destructive_action_empty_inputs(self):
        assert security.is_destructive_action(None, "click", {}) == (False, None)
        assert security.is_destructive_action("button", "", {}) == (False, None)

    def test_redact_secrets_empty_and_generic_secret(self):
        assert security.redact_secrets("") == ""
        res = security.redact_secrets('secret="supersecretvalue123456"')
        assert "supersecretvalue123456" not in res
        assert "***REDACTED***" in res

    def test_sanitize_for_display_empty(self):
        assert security.sanitize_for_display("") == ""


class TestSensors:
    """Unit tests for DOM extraction, action execution, console buffer, and axe-core."""

    def test_console_buffer_and_snapshot(self):
        buf = sensors.create_console_buffer()
        assert sensors.get_console_snapshot(buf) == "[no console errors]"

        buf["errors"].append("HTTP 500 https://example.com/api")
        buf["logs"].append("[log] hello")
        snap = sensors.get_console_snapshot(buf)
        assert "Console Errors:" in snap
        assert "HTTP 500" in snap
        assert "Console Logs:" in snap
        assert "[log] hello" in snap

    def test_attach_console_listeners(self):
        buf = sensors.create_console_buffer()
        handlers = {}

        class FakePage:
            def on(self, event, fn):
                handlers[event] = fn

        sensors.attach_console_listeners(FakePage(), buf)
        assert set(handlers.keys()) == {"console", "pageerror", "response", "requestfailed"}

        msg = MagicMock(type="warn", text="deprecated")
        handlers["console"](msg)
        handlers["pageerror"](Exception("Uncaught TypeError"))
        handlers["response"](MagicMock(status=404, url="https://example.com/missing"))
        handlers["response"](MagicMock(status=200, url="https://example.com/ok"))
        handlers["requestfailed"](MagicMock(url="https://example.com/fail", failure="net::ERR_FAILED"))

        assert len(buf["logs"]) == 1
        assert len(buf["errors"]) == 3

    @pytest.mark.asyncio
    async def test_get_interactive_elements(self):
        page = AsyncMock()
        page.evaluate = AsyncMock(side_effect=['[1] BUTTON: "Login" (id: #login)', 1])
        text, id_map = await sensors.get_interactive_elements(page)
        assert '[1] BUTTON: "Login"' in text
        assert id_map == {1: "nth:1"}

        page.evaluate = AsyncMock(side_effect=["", 0])
        text2, id_map2 = await sensors.get_interactive_elements(page)
        assert text2 == "[no interactive elements found]"
        assert id_map2 == {}

    @pytest.mark.asyncio
    async def test_resolve_and_act_click_type_and_errors(self):
        el1 = AsyncMock()
        el1.bounding_box = AsyncMock(return_value={"x": 0, "y": 0, "width": 100, "height": 30})
        el1.click = AsyncMock()
        el1.fill = AsyncMock()

        el_hidden = AsyncMock()
        el_hidden.bounding_box = AsyncMock(return_value=None)

        page = AsyncMock()
        page.query_selector_all = AsyncMock(return_value=[el_hidden, el1])

        res_click = await sensors.resolve_and_act(page, 1, "click")
        assert res_click == "clicked [1]"
        el1.click.assert_awaited_once()

        res_type = await sensors.resolve_and_act(page, 1, "type", "admin")
        assert "typed [1]" in res_type
        el1.fill.assert_awaited_once_with("admin", timeout=5000)

        res_unknown = await sensors.resolve_and_act(page, 1, "hover")
        assert "unknown action" in res_unknown

        res_oob = await sensors.resolve_and_act(page, 5, "click")
        assert "out of range" in res_oob

        page.query_selector_all = AsyncMock(side_effect=RuntimeError("detached"))
        res_err = await sensors.resolve_and_act(page, 1, "click")
        assert "act error" in res_err

    @pytest.mark.asyncio
    async def test_run_axe_success_and_error(self):
        page = AsyncMock()
        page.add_script_tag = AsyncMock()
        page.wait_for_timeout = AsyncMock()
        page.evaluate = AsyncMock(return_value="color-contrast:Insufficient contrast")
        res = await sensors.run_axe(page)
        assert "color-contrast" in res

        page.add_script_tag = AsyncMock(side_effect=RuntimeError("CDN blocked"))
        res_err = await sensors.run_axe(page)
        assert "[axe skipped:" in res_err


class TestLLMClient:
    """Unit tests for OpenRouter gateway and deterministic fallback."""

    def setup_method(self):
        llm_client.reset_mock()

    def test_mock_response_sequence(self):
        r1 = llm_client._mock_response('[1] INPUT: "user"')
        r2 = llm_client._mock_response('[1] INPUT: "user"')
        r3 = llm_client._mock_response('[1] INPUT: "user"')
        r4 = llm_client._mock_response('[1] INPUT: "user"')
        r5 = llm_client._mock_response('[1] INPUT: "user"')
        r6 = llm_client._mock_response('[1] INPUT: "user"')
        r7 = llm_client._mock_response('[1] INPUT: "user"')

        assert r1["action"] == "click"
        assert r2["action"] == "click"
        assert r3["action"] == "type"
        assert r4["action"] == "click"
        assert r5["action"] == "click"
        assert r6["action"] == "click"
        assert r7["action"] == "finish"

    def test_load_keys_and_round_robin(self, monkeypatch):
        monkeypatch.setenv("OPENROUTER_KEYS", "k1, k2")
        keys, base_url = llm_client._load_keys()
        assert keys == ["k1", "k2"]
        assert "openrouter.ai" in base_url
        assert llm_client.get_provider() == "OpenRouter"

        first = llm_client._next_key(keys)
        second = llm_client._next_key(keys)
        assert {first, second} == {"k1", "k2"}

    @pytest.mark.asyncio
    async def test_verify_connection_no_keys(self, monkeypatch):
        monkeypatch.delenv("OPENROUTER_KEYS", raising=False)
        status = await llm_client.verify_connection()
        assert status["live"] is False
        assert status["checked"] is True
        assert llm_client.get_provider() == "Auto-pilot"

    @pytest.mark.asyncio
    async def test_get_next_action_fallback_without_keys(self, monkeypatch):
        monkeypatch.delenv("OPENROUTER_KEYS", raising=False)
        res = await llm_client.get_next_action('[1] BUTTON: "Go"', "[no console errors]", "check button")
        assert res["action"] == "click"
        assert res["target_id"] == 1

    @pytest.mark.asyncio
    async def test_get_next_action_live_openrouter_mocked(self, monkeypatch):
        monkeypatch.setenv("OPENROUTER_KEYS", "test-key-1")
        fake_choice = MagicMock()
        fake_choice.message.content = json.dumps({
            "thought": "Clicking submit",
            "action": "click",
            "target_id": 2,
            "value": ""
        })
        fake_resp = MagicMock(choices=[fake_choice])
        fake_client = MagicMock()
        fake_client.chat.completions.create = AsyncMock(return_value=fake_resp)
        fake_client.close = AsyncMock()

        with patch("llm_client.AsyncOpenAI", return_value=fake_client):
            res = await llm_client.get_next_action('[2] BUTTON: "Submit"', "[no console errors]", "test submit")

        assert res["action"] == "click"
        assert res["target_id"] == 2
        assert llm_client.get_ai_status()["live"] is True

    @pytest.mark.asyncio
    async def test_get_next_action_rate_limit_failover_to_fallback(self, monkeypatch):
        monkeypatch.setenv("OPENROUTER_KEYS", "k1,k2")
        fake_client = MagicMock()
        fake_client.chat.completions.create = AsyncMock(side_effect=RuntimeError("429 rate limit exceeded"))
        fake_client.close = AsyncMock()

        with patch("llm_client.AsyncOpenAI", return_value=fake_client):
            res = await llm_client.get_next_action('[1] BUTTON: "Go"', "[no console errors]", "test")

        assert res["action"] == "click"
        assert "Auto-pilot" in res["thought"]


class TestSupabaseClientFallback:
    """Unit tests for local JSON persistence fallback in supabase_client."""

    def test_create_save_and_get_reports_local(self, tmp_path, monkeypatch):
        monkeypatch.delenv("SUPABASE_URL", raising=False)
        monkeypatch.delenv("SUPABASE_ANON_KEY", raising=False)
        monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY", raising=False)
        local_file = tmp_path / "reports.json"
        monkeypatch.setattr(supabase_client, "LOCAL_FILE", local_file)

        sid = supabase_client.create_session("https://example.com", "Login fails", "bug_hunter")
        assert sid

        supabase_client.save_report(sid, {
            "verdict": "BUG_FOUND",
            "summary": "HTTP 500 on /api/login",
            "steps": [{"step": 1, "action": "click", "target_id": 1, "thought": "Click login"}],
            "console_errors": "HTTP 500 https://example.com/api/login",
            "url": "https://example.com",
            "mode": "bug_hunter",
        })

        reports = supabase_client.get_reports()
        assert len(reports) == 1
        assert reports[0]["session_id"] == sid
        assert reports[0]["verdict"] == "BUG_FOUND"


class TestClassifyErrors:
    """Unit tests for agent._classify_errors verdict intelligence."""

    def test_classifies_5xx_same_host_4xx_and_cross_origin_4xx(self):
        console = "\n".join([
            "HTTP 500 https://cdn.other.com/fail",
            "HTTP 404 https://example.com/api/coupon",
            "HTTP 406 https://analytics.thirdparty.com/pixel",
            "PAGEERROR: Uncaught ReferenceError: foo is not defined",
            "REQFAIL https://example.com/app.js net::ERR_ABORTED",
            "REQFAIL https://ads.thirdparty.com/ad.js net::ERR_BLOCKED_BY_CLIENT",
            "[error] Minor console warning",
        ])
        bugs, warns = _classify_errors(console, "example.com")
        assert len(bugs) == 4  # 500, same-host 404, PAGEERROR, same-host REQFAIL
        assert len(warns) == 3  # cross-origin 406, cross-origin REQFAIL, generic error

    def test_empty_console_returns_empty(self):
        assert _classify_errors("", "example.com") == ([], [])


class TestGuardrailEdgeCases:
    """Additional edge cases for GuardrailEngine."""

    def setup_method(self):
        reset_guardian()

    def test_delete_all_action_blocked(self):
        g = GuardrailEngine()
        res = g.evaluate(ActionProposal(action="delete_all", url="https://example.com"))
        assert res.decision == GuardrailDecision.BLOCK

    def test_approve_reject_missing_ids(self):
        g = GuardrailEngine()
        assert g.approve("nonexistent") is False
        assert g.reject("nonexistent") is False

    def test_double_approve_or_reject_returns_false(self):
        g = GuardrailEngine()
        aid = g.create_approval_request(ActionProposal(action="click", value="Delete All"), "m1")
        assert g.approve(aid) is True
        assert g.approve(aid) is False
        assert g.reject(aid) is False
