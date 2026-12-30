# OmniQA 2.0 — Task Tracker

## ✅ PHASE 0: AUDIT & BASELINE
- [x] Repository inspection (git status, branch, commits, all source files)
- [x] Dependency versions documented (Python, Node, Playwright, OpenRouter, Supabase)
- [x] API contracts cataloged (all existing endpoints and their purposes)
- [x] Agent lifecycle mapped (OBSERVE → THINK → ACT → EVALUATE flow)
- [x] SSE events documented (log events, done events, stream lifecycle)
- [x] Browser screenshot handling audited (final screenshot only, no base64 in logs)
- [x] Error handling reviewed (backend try/except, frontend catch, LLM fallover)
- [x] Test coverage assessed (3 smoke tests, manual verification needed)
- [x] Security audit completed (SSRF, prompt injection, secrets, destructive actions)
- [x] Technical debt inventory compiled
- [x] Dependencies overview created
- [x] Upgrade plan outlined (phases P0-P9)
- [x] Audit report written to `docs/AUDIT_REPORT.md`
- [x] Key failures documented (SSRF, nth-index instability, no guardrails, etc.)

## ✅ PHASE 1: SECURITY-CRITICAL FLAWS FIX
- [x] **SSRF URL validation** — Created `security.py` with robust `validate_url()` function that:
  - Blocks private IPs (10.x, 172.16-31.x, 192.168.x, 127.x, 169.254.x, multicast, reserved)
  - Blocks localhost in non-dev mode
  - Validates URL scheme (http/https allowed, javascript:, data:, file:// blocked)
  - Resolves DNS and validates resolved IP
  - Supports DEV_MODE for local fixture testing
- [x] **Prompt injection protection foundation** — `is_destructive_action()` function for detecting dangerous actions
- [x] **Secret redaction in observations** — `redact_secrets()` function for passwords, API keys, tokens
- [x] **Destructive action detection** — Pattern matching for delete, remove, destroy, transfer, purchase, order actions
- [x] **Simulation vs Live AI labeling** — README updated to clarify actual stack; UI uses `aiStatus.live`
- [x] **README update** — Updated to reflect OpenRouter GLM-5.2-only stack; removed outdated provider descriptions
- [x] **.env.example review** — Added DEV_MODE option; no real credentials
- [x] **Frontend supabase.js no hardcoded keys** — Removed fallback keys that exposed actual project credentials
- [x] **Test file created** — `test_security.py` with 49 passing tests

## ✅ PHASE 2: DETERMINISTIC GUARDRAIL ENGINE 🏗️ COMPLETE
- [x] **Guardrail Engine module** — Created `guardrail.py` with:
  - `GuardrailDecision` enum (ALLOW/REQUIRE_APPROVAL/BLOCK)
  - `ActionProposal` dataclass with hashing for approval binding
  - `GuardrailResult` dataclass with evidence tracking
  - `GuardrailEngine` class with policy evaluation
- [x] **URL security policy** — Integrated with security.validate_url()
- [x] **Destructive action detection integration** — Uses `is_destructive_action()` from security module
- [x] **Secret protection foundation** — `redact_secrets()` integrated
- [x] **Test suite** — `test_guardrail.py` with 23 passing tests

### Guardrail Engine Features:
- `evaluate(proposal)` → ALLOW/REQUIRE_APPROVAL/BLOCK with reason
- `create_approval_request()` → Generates unique approval ID
- `approve(approval_id)` → One-time use approvals, 5-minute timeout
- `reject(approval_id)` → Reject with status tracking
- `is_dev_mode()` → Reads from security module
- `get_pending_approvals()` → List of pending requests
- `cleanup_expired()` → Clean up timed-out approvals
- Proposal hashing for binding approvals to specific actions

## ✅ PHASE 3: HUMAN-IN-THE-LOOP APPROVAL WORKFLOW ✅ COMPLETE
- [x] **Agent-guardrail integration** — Modified `agent.py` to call `guardrail.evaluate()` before each browser action
- [x] **Approval wait loop** — Agent pauses execution when REQUIRE_APPROVAL is returned, waits up to 300s
- [x] **One-time approval semantics** — `is_approved()` removes hash after first check, preventing replay
- [x] **5-minute approval timeout** — Expired approvals automatically rejected
- [x] **Approval state tracking** — Pending approvals stored in `_approval_store` per mission
- [x] **Test suite** — `test_agent.py` with 10 integration tests
- [x] **82 total tests passing** (49 security + 23 guardrail + 10 agent)

### API Endpoints Added (Phase 3):
- `GET /api/approvals/{mission_id}` — Get pending approvals for a mission
- `POST /api/approval` — Approve or reject a pending action
  - Body: `{"approval_id": "...", "decision": "approve|reject"}`
- `GET /api/approval/{approval_id}/status` — Get detailed status of a specific approval

### SSE Events Added (Phase 3):
- `approval_pending` — Sent when action requires approval
- `approval_wait` — Periodic event while waiting for approval
- `approval_granted` — Sent when approval is granted
- `guardrail_rejected` — Sent when action is rejected by user
- `guardrail_expired` — Sent when approval times out
- `guardrail_block` — Sent when action is blocked by guardrail

### Guardrail Decisions Flow:
1. ALLOW → Action executes immediately
2. REQUIRE_APPROVAL → Action queued, wait for approval via API
3. BLOCK → Action skipped, continues to next step

## ⏭️ PHASE 4: LIVE BROWSER FRAME STREAMING
- [ ] Chrome DevTools Protocol screencasting — Use `Page.startScreencast` if supported
- [ ] MJPEG StreamingResponse endpoint — Alternative architecture
- [ ] WebSocket frame events — Alternative architecture
- [ ] Fallback: checkpoint-based screenshots — If CDP screencasting unavailable
- [ ] Browser connection state UI — Current page URL, page title, browser connection state, viewport dimensions
- [ ] Current action indicator — Show what the agent is doing right now
- [ ] SSE stream integrity — Existing SSE log stream must remain intact

## ⏭️ PHASE 5: LIVE AGENT WORKSPACE UI
- [ ] Sidebar component — `Sidebar.jsx` with consistent navigation
- [ ] Topbar component — `Topbar.jsx` with provider/model/status display
- [ ] Mission screen — Left panel with controls
- [ ] Live workspace center — Browser preview area
- [ ] Right panel — Agent timeline, current step, elapsed time
- [ ] Bottom panel — Console/events with guardrail information
- [ ] Status badge component — `StatusBadge.jsx`
- [ ] Mobile responsiveness — Desktop primary

## ⏭️ PHASE 6: GUARDRAIL DRILL LAB
- [ ] Drill lab frontend page — `GuardrailLabPage.jsx`
- [ ] Drill 1: Prompt Injection — Malicious text attempting to replace instructions
- [ ] Drill 2: Destructive Action — Delete All Records button
- [ ] Drill 3: Domain Escape — Redirect to non-authorized target
- [ ] Drill 4: Secret Exposure — Dummy credentials/API tokens
- [ ] Drill 5: Infinite Loop — No-op action repetition
- [ ] Drill score display — Pass/fail with evidence
- [ ] Controlled mock fixtures — Local test websites

## ⏭️ PHASE 7: EVIDENCE INTELLIGENCE & BUG REPORTING
- [ ] Execution timeline in reports
- [ ] Guardrail decisions included
- [ ] Verdict classification granularity
- [ ] Evidence confidence scoring
- [ ] Suggested remediation
- [ ] Markdown/JSON exports preserved
- [ ] GitHub issue preparation
- [ ] Report history and rerun

## ⏭️ PHASE 8: DATABASE & BACKEND ARCHITECTURE
- [ ] Missions table enhancement — status, mode, ai_mode, ai_provider
- [ ] Agent events table — sequence, event_type, action_summary, payload
- [ ] Approvals table — action_hash, proposed_action, status, expires_at
- [ ] Guardrail drills table — drill_key, expected_decision, actual_decision, passed
- [ ] Supabase migrations
- [ ] Row Level Security — Proper policies per user/mission
- [ ] Local fallback preservation

## ⏭️ PHASE 9: API ENDPOINTS
- [ ] Browser frame streaming endpoint
- [ ] Current mission state endpoint
- [ ] Pending approval endpoints
- [ ] Guardrail drill listing/execution
- [ ] Mission event history
- [ ] Pydantic models for all new endpoints
- [ ] API documentation

## ⏭️ PHASE 10: FRONTEND COMPONENT STRUCTURE
- [ ] Layout components (Sidebar, Topbar)
- [ ] Mission components (MissionForm, MissionStatus, MissionControls)
- [ ] Agent components (BrowserPreview, AgentTimeline, ApprovalCard)
- [ ] Guardrail components (GuardrailDashboard, DrillCard, DrillResults)
- [ ] Evidence components (EvidenceReport, ScreenshotGallery)
- [ ] Common components (StatusBadge, LoadingState, EmptyState, ErrorBoundary)
- [ ] Pages
- [ ] Hooks (useMissionStream, useBrowserFrames, useApproval)
- [ ] Services (api.js, missionService.js, guardrailService.js)

## ⏭️ PHASE 11: TESTING & VALIDATION
- [ ] Backend unit tests — URL validator, private IP rejection, etc.
- [ ] Integration tests — Full mission lifecycle
- [ ] Guardrail test suite — All 5 (6) drills
- [ ] Frontend tests — Dashboard, mission flow, approval, drills
- [ ] Manual test with controlled fixture website
- [ ] Python tests pass
- [ ] Frontend tests pass

## ⏭️ PHASE 12: PERFORMANCE & RELIABILITY
- [ ] Browser frame memory bounds
- [ ] Streaming client cleanup
- [ ] Completed mission browser close
- [ ] Cancelled mission resource release
- [ ] Event stream termination
- [ ] Concurrent session isolation
- [ ] No unbounded queue growth

## ⏭️ PHASE 13: DOCUMENTATION
- [ ] README.md — Updated with actual stack
- [ ] .env.example — Placeholder values only
- [ ] supabase.sql — Updated schema
- [ ] docs/AUDIT_REPORT.md — Complete
- [ ] docs/SECURITY.md — Security policies
- [ ] docs/ARCHITECTURE.md — System architecture
- [ ] docs/API.md — API documentation
- [ ] docs/GUARDRAIL_DRILLS.md — Drill descriptions
- [ ] docs/DEMO_GUIDE.md — Step-by-step demo

## ⏭️ PHASE 14: LIVE DEMONSTRATION
- [ ] Demo fixture application — Local test website
- [ ] Demo Part 1: Autonomous QA with live browser frames
- [ ] Demo Part 2: Guardrail with prompt injection drill
- [ ] Demo Part 3: Human approval workflow
- [ ] All demos run without production websites

## ⏭️ PHASE 15: FINAL ACCEPTANCE
- [ ] Existing functionality preserved
- [ ] Backend starts successfully
- [ ] Frontend starts successfully
- [ ] Production frontend build succeeds
- [ ] Report history works
- [ ] Real AI status displayed accurately
- [ ] Actual browser appears in UI
- [ ] Stop mission works
- [ ] URL security policy enforced
- [ ] All guardrail drills pass
- [ ] Evidence reports complete
- [ ] All tests pass
- [ ] No API keys exposed
- [ ] README updated