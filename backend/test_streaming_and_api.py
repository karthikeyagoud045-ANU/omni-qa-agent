"""Tests for Phase 4 (streaming), Phase 8 (schema/migration), Phase 9 (API & OpenAPI)."""
from pathlib import Path
from fastapi.testclient import TestClient

import main
from guardrail import GuardrailEngine, ActionProposal, reset_guardian
from streaming import (
    MAX_EVENTS_PER_MISSION,
    get_or_create_runtime,
    record_event,
    record_frame,
    reset_runtimes,
    update_state,
)


def _setup():
    reset_runtimes()
    reset_guardian()
    main.guardians.clear()
    return TestClient(main.app)


def test_frame_endpoints_json_raw_and_alias():
    client = _setup()
    mid = "mission-frame-1"
    update_state(mid, status="running", connected=True, url="https://example.com", step=2, current_action="clicking")
    seq = record_frame(mid, b"\xff\xd8\xff\xe0fakejpeg", mime="image/jpeg", streaming_mode="cdp")
    assert seq == 1

    r = client.get(f"/api/stream/frame/{mid}")
    assert r.status_code == 200
    body = r.json()
    assert body["frame_seq"] == 1
    assert body["streaming_mode"] == "cdp"
    assert body["base64"].startswith("data:image/jpeg;base64,")
    assert body["current_action"] == "clicking"

    r_raw = client.get(f"/api/stream/frame/{mid}?format=raw")
    assert r_raw.status_code == 200
    assert r_raw.headers["content-type"] == "image/jpeg"
    assert r_raw.content.startswith(b"\xff\xd8")

    r_alias = client.get(f"/api/frame/{mid}/0")
    assert r_alias.status_code == 200
    assert r_alias.json()["frame_seq"] == 1


def test_browser_and_mission_state_endpoints():
    client = _setup()
    mid = "mission-state-1"
    get_or_create_runtime(mid, url="https://example.com", mode="preflight", ai_mode="live")
    update_state(mid, status="running", connected=True, step=3, current_action="step 3: observing")
    record_frame(mid, b"img", streaming_mode="checkpoint")
    record_event(mid, {"type": "observe", "msg": "Step 3: OBSERVING"})

    bs = client.get(f"/api/browser/{mid}/state")
    assert bs.status_code == 200
    assert bs.json()["connected"] is True
    assert bs.json()["streaming_mode"] == "checkpoint"

    ms = client.get(f"/api/mission/{mid}/state")
    assert ms.status_code == 200
    data = ms.json()
    assert data["status"] == "running"
    assert data["mode"] == "preflight"
    assert data["ai_mode"] == "live"
    assert data["event_seq"] == 1
    assert data["frame_seq"] == 1


def test_event_history_sequence_and_bounds():
    client = _setup()
    mid = "mission-events-1"
    for i in range(MAX_EVENTS_PER_MISSION + 15):
        record_event(mid, {"type": "info", "msg": f"evt {i}"})

    r = client.get(f"/api/mission/{mid}/events?since_seq=500&limit=50")
    assert r.status_code == 200
    body = r.json()
    assert body["source"] == "memory"
    assert body["count"] == 15
    assert body["events"][0]["seq"] == 501
    assert body["events"][-1]["seq"] == MAX_EVENTS_PER_MISSION + 15


def test_websocket_frame_stream():
    client = _setup()
    mid = "mission-ws-1"
    update_state(mid, status="completed", connected=True, url="https://example.com")
    record_frame(mid, b"ws-jpeg", streaming_mode="cdp")

    with client.websocket_connect(f"/api/stream/ws/{mid}") as ws:
        msg1 = ws.receive_json()
        assert msg1["type"] == "frame"
        assert msg1["frame_seq"] == 1
        msg2 = ws.receive_json()
        assert msg2["type"] == "done"


def test_per_mission_guardian_isolation():
    client = _setup()
    mid = "mission-guard-1"
    g = GuardrailEngine(dev_mode=False)
    main.guardians[mid] = g
    proposal = ActionProposal(action="click", target_id=1, value="Delete Account", url="https://example.com")
    approval_id = g.create_approval_request(proposal, mid)

    pending = client.get(f"/api/approvals/{mid}")
    assert pending.status_code == 200
    assert pending.json()["count"] == 1

    status_before = client.get(f"/api/approval/{approval_id}/status")
    assert status_before.status_code == 200
    assert status_before.json()["status"] == "PENDING"

    approve = client.post("/api/approval", json={"approval_id": approval_id, "decision": "approve"})
    assert approve.status_code == 200
    assert approve.json()["status"] == "APPROVED"
    assert g.is_approved(proposal, mid) is True
    assert g.is_approved(proposal, mid) is False  # one-time use


def test_openapi_contains_new_endpoints():
    client = _setup()
    schema = client.get("/openapi.json").json()
    paths = schema["paths"]
    for p in (
        "/api/stream/frame/{mission_id}",
        "/api/frame/{mission_id}/0",
        "/api/stream/mjpeg/{mission_id}",
        "/api/browser/{mission_id}/state",
        "/api/mission/{mission_id}/state",
        "/api/mission/{mission_id}/events",
    ):
        assert p in paths, f"missing {p} in OpenAPI schema"


def test_migration_file_contains_required_tables_and_rls():
    sql = (Path(__file__).parent.parent / "supabase" / "migrations" / "001_omniqa_v2.sql").read_text()
    for token in (
        "create table if not exists missions",
        "create table if not exists agent_events",
        "create table if not exists approvals",
        "create table if not exists guardrail_drills",
        "enable row level security",
        "ai_mode",
        "action_hash",
        "drill_key",
    ):
        assert token in sql, f"missing {token} in migration"
