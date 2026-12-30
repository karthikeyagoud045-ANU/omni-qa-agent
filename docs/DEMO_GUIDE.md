# OmniQA 2.0 — Step-by-Step Demo Guide

## Prerequisites

1. Backend running on `http://localhost:8000` (`DEV_MODE=true` if testing against local mock website on `http://localhost:3000`).
2. Frontend running on `http://localhost:5173`.
3. Optional: Mock website running on `http://localhost:3000` (`python -m http.server 3000 --directory tests/fixtures/mock-website`).

## Phase 1: Autonomous QA with Live Browser Frames

1. Open `http://localhost:5173` and click **Continue as guest (demo)**.
2. Enter target URL (e.g., `https://www.saucedemo.com` or `http://localhost:3000` with `DEV_MODE=true`) and bug description.
3. Click **Start Audit** — observe real-time `OBSERVE -> THINK -> ACT -> EVALUATE` logs in `LiveTerminal` and the visible Playwright browser window.
4. Inspect the final verdict card (`BUG_FOUND` or `CLEAN`) and export Markdown.

## Phase 2: Guardrail Prompt Injection & SSRF Drills

Run the automated guardrail drill suite or `scripts/drill-demo.sh`:
```bash
cd backend
pytest test_guardrail_drills.py -v
```

## Phase 3: Human Approval Workflow

1. Trigger a mission targeting a destructive button (e.g., **Transfer Funds** or **Delete All** on the mock website).
2. Observe `approval_pending` in the SSE stream.
3. Approve or reject via `POST /api/approval` (`{"approval_id": "...", "decision": "approve"}`) or run `scripts/approval-demo.sh`.

## Troubleshooting

- **400 Invalid URL for localhost**: Ensure `DEV_MODE=true` is set in `.env` and backend is restarted.
- **Auto-pilot mode instead of OpenRouter**: Verify `OPENROUTER_KEYS` is set in `.env` and check `GET /api/ai-status`.
- **429 Rate limited**: Wait 60 seconds (limit is 10 missions/minute per IP).
