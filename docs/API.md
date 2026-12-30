# OmniQA 2.0 — API Reference

Base URL: `http://localhost:8000` (local development)

## Rate Limiting & Security

- **`POST /api/mission`** is rate-limited to **10 requests per 60 seconds per client IP** (`429 Too Many Requests` when exceeded).
- **SSRF Protection**: Every submitted `url` is validated by `security.validate_url()` before a mission starts. Private IPs (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, multicast/reserved) and non-HTTP(S) schemes (`file://`, `javascript:`, `data:`) return `400 Bad Request` unless `DEV_MODE=true` for `localhost` / `127.0.0.1` / `0.0.0.0`.

---

## Endpoints

### 1. Health Check
- **GET `/health`**
- **Response `200 OK`**:
```json
{
  "status": "ok",
  "time": 1735535000.123
}
```

### 2. AI Provider Status
- **GET `/api/ai-status`**
- **Response `200 OK`**:
```json
{
  "live": true,
  "model": "z-ai/glm-5.2",
  "checked": true,
  "provider": "OpenRouter"
}
```
When `OPENROUTER_KEYS` is unset or unreachable, `"live"` is `false` and `"provider"` is `"Auto-pilot"`.

### 3. Start Mission
- **POST `/api/mission`**
- **Request Body**:
```json
{
  "url": "https://example.com",
  "bug_description": "Checkout returns 500 when applying discount code",
  "mode": "bug_hunter"
}
```
  - `mode`: `"bug_hunter"` / `"full_audit"` (normalized to `"bug_hunter"`) or `"preflight"` / `"quick_check"` (normalized to `"preflight"`).
- **Response `200 OK`**:
```json
{
  "mission_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```
- **Error Responses**:
  - `400 Bad Request`: `{"detail": "Invalid URL: ..."}`
  - `429 Too Many Requests`: `{"detail": "Rate limited: 10 missions/min"}`

### 4. Stream Mission Logs (SSE)
- **GET `/api/stream/{mission_id}`**
- **Response**: `text/event-stream` (`EventSourceResponse`)
  - `event: log`, `data: {"type": "observe|think|thought|action|act_result|guardrail_block|approval_pending|approval_granted|error|info|done", "msg": "...", "ts": "10:30:00"}`
  - `event: done`, `data: {"done": true}`
- **Error Responses**:
  - `404 Not Found`: `{"detail": "mission not found"}`

### 5. Stop Mission
- **POST `/api/stop`** (body: `{"mission_id": "..."}` optional) or **POST `/api/stop/{mission_id}`**
- **Response `200 OK`**:
```json
{
  "ok": true,
  "mission_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

### 6. List Reports
- **GET `/api/reports`**
- **Response `200 OK`**: Array of report objects sorted newest-first (merged from Supabase and local `reports.json` fallback).

### 7. Get Report by Mission ID
- **GET `/api/report/{mission_id}`**
- **Response `200 OK`**: Report JSON including `verdict` (`BUG_FOUND`, `CLEAN`, `FAILED`, `STOPPED`), `summary`, `steps`, `console_errors`, `screenshot_url`, `perf`, `a11y_violations`.
- **Error Responses**:
  - `404 Not Found`: `{"detail": "report not found"}`

### 8. Dismiss Report
- **POST `/api/reports/{report_id}/dismiss`**
- **Response `200 OK`**: `{"ok": true}`

### 9. Get Screenshot
- **GET `/api/screenshot/{fname}`**
- **Response `200 OK`**: `image/png` file.
- **Error Responses**:
  - `404 Not Found`: `{"detail": "screenshot not found"}`

### 10. Human-in-the-Loop Approval Endpoints
- **GET `/api/approvals/{mission_id}`**
  - Returns `{"approvals": [...], "count": N}` of pending approvals for `mission_id`.
- **POST `/api/approval`**
  - Request: `{"approval_id": "...", "decision": "approve" | "reject"}`
  - Response: `{"ok": true, "status": "APPROVED" | "REJECTED", "approval_id": "..."}` or `{"ok": false, "error": "..."}`.
- **GET `/api/approval/{approval_id}/status`**
  - Returns approval metadata or `404 Not Found`.
