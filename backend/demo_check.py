"""OmniQA pre-interview checklist — probes backend, provider, browser, Supabase, history.
Run:  .venv/bin/python demo_check.py   (from backend/)
Prints a green/red checklist. No secrets are printed.
"""
import json, os, sys, urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
try:
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).parent.parent / ".env", override=False)
except Exception:
    pass

BASE = os.getenv("BACKEND_URL", "http://localhost:8000")
OK, BAD = "PASS", "FAIL"
results = []

def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(f"[{OK if ok else BAD}] {name}" + (f" — {detail}" if detail else ""))

def get(path, timeout=15):
    with urllib.request.urlopen(BASE + path, timeout=timeout) as r:
        return json.loads(r.read().decode())

# backend
try:
    h = get("/health")
    check("backend", h.get("status") == "ok", f":8000 t={h.get('time'):.0f}")
except Exception as e:
    check("backend", False, str(e)[:100])

# provider + model
try:
    s = get("/api/ai-status", timeout=30)
    check("provider+model", bool(s.get("live")), f"{s.get('provider')}/{s.get('model')}")
except Exception as e:
    check("provider+model", False, str(e)[:100])

# browser
try:
    import asyncio
    from playwright.async_api import async_playwright
    async def _t():
        async with async_playwright() as p:
            headless = os.getenv("HEADLESS", "false").lower() == "true"
            b = await p.chromium.launch(headless=headless)
            pg = await b.new_page()
            await pg.goto("https://example.com", timeout=20000)
            t = await pg.title()
            await b.close()
            return t
    title = asyncio.run(_t())
    check("browser", True, f"chromium headless={os.getenv('HEADLESS','false')} title={title!r}")
except Exception as e:
    check("browser", False, str(e)[:150])

# supabase
try:
    from supabase import create_client
    url, key = os.getenv("SUPABASE_URL", ""), os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    sb = create_client(url, key)
    r = sb.table("bug_reports").select("id", count="exact").limit(1).execute()
    check("supabase", True, f"ACTIVE rows={r.count}")
except Exception as e:
    msg = str(e)[:150]
    paused = "paused" in msg.lower() or "connection" in msg.lower()
    check("supabase", False, ("PAUSED? " if paused else "") + msg)

# history
try:
    from supabase_client import get_reports
    rows = get_reports()
    dates = sorted(r.get("created_at", "") for r in rows if r.get("created_at"))
    rng = f"{dates[0][:10]}..{dates[-1][:10]}" if dates else "none"
    check("history", len(rows) > 0, f"rows={len(rows)} ({rng})")
except Exception as e:
    check("history", False, str(e)[:100])

# screenshots
try:
    shots = list((Path(__file__).parent / "screenshots").glob("*.png"))
    check("screenshots", len(shots) > 0, f"local={len(shots)}")
except Exception as e:
    check("screenshots", False, str(e)[:100])

print()
fails = [n for n, ok, _ in results if not ok]
print("READY" if not fails else f"NOT READY: {fails}")
sys.exit(1 if fails else 0)
