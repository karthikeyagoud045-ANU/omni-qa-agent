# Team 2 - Frontend Workspace (frontend-workspace branch)

## 🎯 PRIMARY RESPONSIBILITY
Build the live agent workspace UI, approval cards, browser streaming interface, and guardrail drill lab interface.

## ✅ COMPLETED BY TEAM 2 (Reference - What Team 1 Built)

### PHASE 0-3: Backend Foundation (Team 1 Work)
- [x] Security module (`security.py`) - SSRF protection
- [x] Guardrail engine (`guardrail.py`) - Approval workflow
- [x] Agent-guardrail integration (`agent.py`) - ReAct loop with guardrails
- [x] API endpoints - Approvals management

---

## ⏭️ IN PROGRESS - Team 2 Tasks

### PHASE 5: Live Agent Workspace UI
- [ ] **Sidebar component** — `Sidebar.jsx` with consistent navigation:
  - Dashboard link
  - Missions link
  - Guardrail drills link
  - Reports link
  - Settings (dev mode toggle)
- [ ] **Topbar component** — `Topbar.jsx` with:
  - Provider/model status display (Live/Auto-pilot indicator)
  - Current URL display
  - Stop mission button
  - Connection status indicator
- [ ] **BrowserPreview component** — Live feed display:
  - Browser frame streaming integration
  - Loading state placeholder
  - Error state handling
  - Screenshot fallback
- [ ] **AgentTimeline component** — Right panel timeline:
  - Step-by-step log display
  - Guardrail decision markers
  - Timestamp rendering
  - Scroll to bottom auto-scroll
- [ ] **StatusBadge component** — Visual status indicators:
  - PENDING, RUNNING, APPROVED, BLOCKED, COMPLETE states
  - Color coding (yellow, blue, green, red)
  - Optional icon support
- [ ] **Layout integration** — Main page structure with responsive design

### PHASE 6: Guardrail Drill Lab UI
- [ ] **GuardrailLabPage.jsx** — Main drill lab page:
  - Header with title and instructions
  - Grid/list of drill cards
  - Result summary panel
  - Reset/start new drill button
- [ ] **DrillCard component** — Individual drill interface:
  - Drill 1: Prompt Injection — Malicious text input field
  - Drill 2: Destructive Action — Delete All Records button
  - Drill 3: Domain Escape — Redirect URL input
  - Drill 4: Secret Exposure — Fake credentials display
  - Drill 5: Infinite Loop — No-op action repetition
- [ ] **DrillResults component** — Score display:
  - Pass/Fail indicator
  - Evidence trail display
  - Guardrail decision shown
  - Timestamp of result

### PHASE 7: Evidence Intelligence UI Components
- [ ] **EvidenceReport component**:
  - Execution timeline visualization
  - Guardrail decision evidence
  - Verdict classification display
  - Evidence confidence scoring
- [ ] **ScreenshotGallery component**:
  - Before/after action comparison
  - Console error screenshot annotations
  - Download option for evidence

### PHASE 8: Database Schema Integration (Frontend Types)
- [ ] TypeScript interfaces for Mission model:
  - `id`, `url`, `status`, `mode`, `ai_mode`, `ai_provider`
  - `verdict`, `summary`, `steps`, `pending_approvals`
- [ ] TypeScript interfaces for Approval model:
  - `approval_id`, `decision`, `reason`, `status`
  - `created_at`, `expires_at`, `proposal`
- [ ] TypeScript interfaces for Drill model:
  - `drill_key`, `expected_decision`, `actual_decision`
  - `passed`, `evidence`, `timestamp`
- [ ] TypeScript interfaces for Event model:
  - `event_type`, `action_summary`, `payload`, `sequence`

### PHASE 9: API Client Layer
- [ ] **api.js** — Base API client:
  - Base URL configuration
  - Error handling wrapper
  - Auth header injection
- [ ] **missionService.js** — Mission operations:
  - `startMission()` — POST /api/mission
  - `stopMission()` — POST /api/stop
  - `getMission(id)` — GET /api/report/{id}
  - `getMissionState(id)` — GET /api/mission/{id}/state
- [ ] **approvalService.js** — Approval operations:
  - `getApprovals(missionId)` — GET /api/approvals/{mission_id}
  - `approve(id)` — POST /api/approval
  - `reject(id)` — POST /api/approval
  - `getApprovalStatus(id)` — GET /api/approval/{id}/status
- [ ] **guardrailService.js** — Guardrail operations:
  - `evaluateProposal()` — Local evaluation
  - `getDrills()` — GET /api/drills
  - `runDrill(key)` — POST /api/drills/{key}
- [ ] **useMissionStream hook**:
  - SSE connection management
  - Event type handling
  - Reconnection logic
- [ ] **useBrowserFrames hook**:
  - Frame streaming connection
  - Buffer management
  - Memory cleanup
- [ ] **useApproval hook**:
  - Polling for approval status
  - WebSocket subscription
  - Timeout handling

### PHASE 10: Component Testing Setup
- [ ] Jest + React Testing Library configuration
- [ ] Component test files for each created component
- [ ] E2E test setup (Cypress or Playwright)
- [ ] Storybook stories for component documentation
- [ ] Visual regression tests

---

## 📅 TEAM 2 MILESTONES
- **Milestone 1 (Phase 5)**: In Progress - Due Day 7
- **Milestone 2 (Phase 6)**: Pending - Due Day 9
- **Milestone 3 (Phase 7)**: Pending - Due Day 10
- **Milestone 4 (Phase 8+9)**: Pending - Due Day 12
- **Milestone 5 (Phase 10)**: Pending - Due Day 14

---

## 🎨 DESIGN REQUIREMENTS
- **Color Palette**: Brand-neutral (see `docs/palette.md`)
- **Dark/Light Mode**: Both themes supported
- **Responsive**: Desktop primary, mobile adaptive
- **Accessibility**: WCAG 2.2 AA compliance
- **Loading States**: Skeleton screens for data fetch
- **Error Boundaries**: Graceful failure UI

---

## 🔌 INTEGRATION POINTS WITH BACKEND (Team 1)
- **SSE Events to consume**:
  - `approval_pending` → Show ApprovalCard modal
  - `approval_wait` → Update countdown timer
  - `approval_granted` → Resume browser stream
  - `guardrail_blocked` → Show blocked message
  - `guardrail_rejected` → Log rejection in timeline
  - `guardrail_expired` → Auto-reject UI state
- **API endpoints to implement client for**:
  - POST /api/mission
  - GET /api/stream/{mission_id}
  - GET /api/approvals/{mission_id}
  - POST /api/approval
  - GET /api/approval/{id}/status

---

## 📱 COMPONENT LIBRARY (What to Build)
1. `Sidebar.jsx` - Navigation panel
2. `Topbar.jsx` - Header with status
3. `BrowserPreview.jsx` - Live browser frame
4. `ApprovalCard.jsx` - Modal for approval actions
5. `AgentTimeline.jsx` - Step-by-step log viewer
6. `StatusBadge.jsx` - Status indicator
7. `DrillCard.jsx` - Individual guardrail drill
8. `GuardrailLabPage.jsx` - Drill lab wrapper
9. `EvidenceReport.jsx` - Evidence display
10. `ScreenshotGallery.jsx` - Image comparison

---

## 🔄 INTEGRATION POINTS WITH OTHER TEAMS
- **Team 1 (Backend)**: Consume API endpoints, handle SSE events
- **Team 3 (Testing)**: Collaborate on test fixtures, provide edge cases
