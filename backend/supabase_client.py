"""Supabase + local fallback — demo never crashes if RLS/network fails."""
import os, json, uuid, time
from datetime import datetime, timezone
from pathlib import Path

def _iso_now():
    return datetime.now(timezone.utc).isoformat()

LOCAL_FILE = Path(__file__).parent / "reports.json"

def _load_local():
    if LOCAL_FILE.exists():
        try:
            return json.loads(LOCAL_FILE.read_text())
        except:
            return []
    return []

def _save_local(reports):
    LOCAL_FILE.write_text(json.dumps(reports, indent=2))

def get_supabase():
    # Local-only mode by default (set USE_SUPABASE=true to re-enable Supabase)
    if os.getenv("USE_SUPABASE", "false").lower() != "true":
        return None
    try:
        from supabase import create_client
        url = os.getenv("SUPABASE_URL","")
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY","")
        if not url or "your-project" in url or key == "mock_key" or not key:
            return None
        return create_client(url, key)
    except Exception:
        return None

def create_session(url: str, bug_description: str, mode: str = "bug_hunter", ai_mode: str = "mock") -> str:
    sid = str(uuid.uuid4())
    sb = get_supabase()
    if sb:
        try:
            sb.table("sessions").insert({"id":sid,"url":url,"bug_description":bug_description,"status":"running","mode":mode,"ai_mode":ai_mode}).execute()
            return sid
        except Exception:
            try:
                sb.table("sessions").insert({"id":sid,"url":url,"bug_description":bug_description,"status":"running","mode":mode}).execute()
                return sid
            except Exception:
                try:
                    sb.table("sessions").insert({"id":sid,"url":url,"bug_description":bug_description,"status":"running"}).execute()
                    return sid
                except Exception as e2:
                    print(f"supabase session fail, fallback local: {e2}")
    # local fallback
    reports = _load_local()
    reports.append({"session_id":sid,"url":url,"bug_description":bug_description,"mode":mode,"ai_mode":ai_mode,"status":"running","created_at":_iso_now()})
    _save_local(reports)
    return sid

def save_report(session_id: str, report: dict):
    sb = get_supabase()
    if sb:
        try:
            payload = {"session_id":session_id,"verdict":report.get("verdict",""),"summary":report.get("summary",""),"steps":report.get("steps",[]),"console_errors":report.get("console_errors",""),"screenshot_url":report.get("screenshot_url",""),"mode":report.get("mode",""),"url":report.get("url",""),"bug_description":report.get("bug_description",""),"perf":report.get("perf"),"a11y_violations":report.get("a11y_violations",0),"warnings":report.get("warnings",[]),"dismissed":report.get("dismissed",False),"created_at":report.get("created_at", _iso_now())}
            # remove None to avoid insert errors
            payload = {k:v for k,v in payload.items() if v is not None}
            sb.table("bug_reports").insert(payload).execute()
            sb.table("sessions").update({"status":"done"}).eq("id",session_id).execute()
            return
        except Exception as e:
            # retry without new columns for old schema
            try:
                sb.table("bug_reports").insert({"session_id":session_id,"verdict":report.get("verdict",""),"summary":report.get("summary",""),"steps":report.get("steps",[]),"console_errors":report.get("console_errors",""),"screenshot_url":report.get("screenshot_url","")}).execute()
                sb.table("sessions").update({"status":"done"}).eq("id",session_id).execute()
                return
            except Exception as e2:
                print(f"supabase save fail, fallback: {e2}")
    # local fallback — update reports.json (store ISO)
    reports = _load_local()
    # ensure report has ISO timestamps + extra fields
    if "created_at" not in report or not isinstance(report.get("created_at"), str):
        report = {**report, "created_at": _iso_now()}
    for r in reports:
        if r.get("session_id")==session_id:
            r.update(report)
            r["status"]="done"
            r["created_at"]=report.get("created_at") or r.get("created_at") or _iso_now()
            break
    else:
        reports.append({"session_id":session_id,**report,"status":"done","created_at":report.get("created_at", _iso_now())})
    _save_local(reports)

def get_reports():
    # ponytail: merge Supabase + local, dedupe by id, newest first
    merged = {}
    def _put(r):
        key = r.get("id") or r.get("session_id") or ""
        if key and key not in merged:
            merged[key] = r
        elif not key:
            merged[f"local-{len(merged)}"] = r
    sb = get_supabase()
    if sb:
        try:
            res = sb.table("bug_reports").select("*").order("created_at",desc=True).limit(50).execute()
            for r in res.data or []:
                # normalize: ensure history fields with defaults, sorted newest-first
                r.setdefault("mode", r.get("mode") or "bug_hunter")
                r.setdefault("url", r.get("url") or "")
                r.setdefault("bug_description", r.get("bug_description") or "")
                r.setdefault("screenshot_url", r.get("screenshot_url") or r.get("screenshot_b64") or "")
                r.setdefault("steps", r.get("steps") or [])
                _put(r)
        except Exception as e:
            print(f"supabase reports fail, using local: {e}")
    for r in _load_local():
        # normalize local file too + fix legacy epoch floats
        r.setdefault("id", r.get("id") or r.get("session_id") or "")
        r.setdefault("mode", r.get("mode") or "bug_hunter")
        r.setdefault("verdict", r.get("verdict") or r.get("status") or "CLEAN")
        ca=r.get("created_at")
        if isinstance(ca, (int,float)):
            # legacy epoch → ISO
            try:
                r["created_at"]=datetime.fromtimestamp(ca, tz=timezone.utc).isoformat()
            except: r["created_at"]=_iso_now()
        elif not isinstance(ca, str):
            r["created_at"]=_iso_now()
        r.setdefault("steps", r.get("steps") or [])
        r.setdefault("warnings", r.get("warnings") or [])
        r.setdefault("dismissed", r.get("dismissed") or False)
        _put(r)
    data = list(merged.values())
    # newest first — parse ISO
    def _key(x):
        try: return datetime.fromisoformat(x.get("created_at").replace("Z","+00:00"))
        except: return datetime.min.replace(tzinfo=timezone.utc)
    try:
        data = sorted(data, key=_key, reverse=True)
    except: pass
    return data


# --- OmniQA 2.0 best-effort persistence helpers (events, approvals, drills) ---

EVENTS_FILE = Path(__file__).parent / "events_local.json"
DRILLS_FILE = Path(__file__).parent / "drills_local.json"


def _load_json_dict(path: Path) -> dict:
    if path.exists():
        try:
            return json.loads(path.read_text())
        except Exception:
            return {}
    return {}


def save_event(mission_id: str, event: dict) -> None:
    """Persist a single agent event (best-effort Supabase, local JSON fallback)."""
    row = {
        "mission_id": mission_id,
        "sequence": int(event.get("seq", 0)),
        "event_type": event.get("type", "info"),
        "action_summary": event.get("current_action") or event.get("msg", "")[:200],
        "payload": event,
        "created_at": _iso_now(),
    }
    sb = get_supabase()
    if sb:
        try:
            sb.table("agent_events").insert(row).execute()
            return
        except Exception:
            pass
    data = _load_json_dict(EVENTS_FILE)
    data.setdefault(mission_id, []).append(row)
    # ponytail: keep last 500 events per mission on disk
    data[mission_id] = data[mission_id][-500:]
    EVENTS_FILE.write_text(json.dumps(data, indent=2))


def get_persisted_events(mission_id: str, since_seq: int = 0, limit: int = 200) -> list:
    sb = get_supabase()
    if sb:
        try:
            res = (
                sb.table("agent_events")
                .select("*")
                .eq("mission_id", mission_id)
                .gt("sequence", since_seq)
                .order("sequence", desc=False)
                .limit(limit)
                .execute()
            )
            if res.data:
                return res.data
        except Exception:
            pass
    data = _load_json_dict(EVENTS_FILE)
    items = [e for e in data.get(mission_id, []) if e.get("sequence", 0) > since_seq]
    return items[:limit]


def save_approval_record(approval_id: str, mission_id: str, record: dict) -> None:
    sb = get_supabase()
    if not sb:
        return
    try:
        sb.table("approvals").upsert({
            "id": approval_id,
            "mission_id": mission_id,
            "action_hash": record.get("proposal_hash", ""),
            "proposed_action": record.get("proposal_summary", {}),
            "reason": record.get("reason", ""),
            "status": record.get("status", "PENDING"),
            "expires_at": datetime.fromtimestamp(
                record.get("expires_at", time.time() + 300), tz=timezone.utc
            ).isoformat(),
        }).execute()
    except Exception:
        pass


def update_approval_status(approval_id: str, status: str) -> None:
    sb = get_supabase()
    if not sb:
        return
    try:
        sb.table("approvals").update({
            "status": status,
            "resolved_at": _iso_now(),
        }).eq("id", approval_id).execute()
    except Exception:
        pass


def save_drill_result(drill: dict) -> dict:
    row = {
        "id": str(uuid.uuid4()),
        "drill_key": drill.get("drill_key", ""),
        "expected_decision": drill.get("expected_decision", "BLOCK"),
        "actual_decision": drill.get("actual_decision", "BLOCK"),
        "passed": bool(drill.get("passed", False)),
        "evidence": drill.get("evidence", {}),
        "created_at": _iso_now(),
    }
    sb = get_supabase()
    if sb:
        try:
            sb.table("guardrail_drills").insert(row).execute()
            return row
        except Exception:
            pass
    existing = []
    if DRILLS_FILE.exists():
        try:
            existing = json.loads(DRILLS_FILE.read_text())
        except Exception:
            existing = []
    existing.insert(0, row)
    DRILLS_FILE.write_text(json.dumps(existing[:200], indent=2))
    return row


def get_drill_results(limit: int = 50) -> list:
    sb = get_supabase()
    if sb:
        try:
            res = sb.table("guardrail_drills").select("*").order("created_at", desc=True).limit(limit).execute()
            if res.data:
                return res.data
        except Exception:
            pass
    if DRILLS_FILE.exists():
        try:
            return json.loads(DRILLS_FILE.read_text())[:limit]
        except Exception:
            return []
    return []
