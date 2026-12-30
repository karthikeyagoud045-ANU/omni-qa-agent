# OmniQA 2.0 - Master Task Tracker
## 3-Person Team Division Plan

---

## 👥 TEAM ASSIGNMENT

| Team Member | Role | Branch | Responsible For |
|-------------|------|--------|-----------------|
| **Team 1** | Backend Engineer | `backend-implementation` | P0-P4 Backend, API, Security |
| **Team 2** | Frontend Engineer | `frontend-workspace` | P5-P10 UI, Components, Hooks |
| **Team 3** | QA/Automation | `testing-validation` | P11-P15 Tests, Docs, Demo |

---

## 📊 PROJECT PROGRESS BY PHASE

### 🎯 PHASE 0: AUDIT & BASELINE ✅ COMPLETE
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| Repository inspection | 🟢 | ⚪ | 🟢 | ✅ |
| Dependency docs | 🟢 | ⚪ | 🟢 | ✅ |
| API contracts | 🟢 | ⚪ | 🟢 | ✅ |
| SSE events doc | 🟢 | ⚪ | 🟢 | ✅ |
| Security audit | 🟢 | ⚪ | 🟢 | ✅ |
| Audit report | 🟢 | ⚪ | 🟢 | ✅ |

### 🔒 PHASE 1: SECURITY FIXES ✅ COMPLETE
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| SSRF URL validation | 🟢 | ⚪ | 🟢 | ✅ |
| Private IP blocking | 🟢 | ⚪ | 🟢 | ✅ |
| DNS resolution check | 🟢 | ⚪ | 🟢 | ✅ |
| DEV_MODE support | 🟢 | ⚪ | 🟢 | ✅ |
| Destructive detection | 🟢 | ⚪ | 🟢 | ✅ |
| Secret redaction | 🟢 | ⚪ | 🟢 | ✅ |
| Hardcoded keys removed | ⚪ | 🟢 | ⚪ | ✅ |
| Security tests (49) | 🟢 | ⚪ | 🟢 | ✅ |

### ⚙️ PHASE 2: GUARDRAIL ENGINE ✅ COMPLETE
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| GuardrailDecision enum | 🟢 | ⚪ | 🟢 | ✅ |
| ActionProposal dataclass | 🟢 | ⚪ | 🟢 | ✅ |
| GuardrailEngine class | 🟢 | ⚪ | 🟢 | ✅ |
| URL security policy | 🟢 | ⚪ | 🟢 | ✅ |
| Destructive action integration | 🟢 | ⚪ | 🟢 | ✅ |
| Guardrail tests (23) | 🟢 | ⚪ | 🟢 | ✅ |
| 72 total tests | 🟢 | ⚪ | 🟢 | ✅ |

### 🤖 PHASE 3: APPROVAL WORKFLOW ✅ COMPLETE
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| Agent-guardrail integration | 🟢 | ⚪ | 🟢 | ✅ |
| Approval wait loop | 🟢 | ⚪ | 🟢 | ✅ |
| One-time approval semantics | 🟢 | ⚪ | 🟢 | ✅ |
| 5-min timeout | 🟢 | ⚪ | 🟢 | ✅ |
| Approval API endpoints | 🟢 | ⚪ | 🟢 | ✅ |
| SSE events | 🟢 | 🟢 | 🟢 | ✅ |
| Integration tests (10) | 🟢 | ⚪ | 🟢 | ✅ |
| 82 total tests | 🟢 | ⚪ | 🟢 | ✅ |

### 📺 PHASE 4: BROWSER STREAMING 🔄 IN PROGRESS
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| CDP screencast endpoint | 🟡 | 🟡 | 🟡 | 🔄 |
| MJPEG fallback | 🟡 | 🟢 | 🟡 | ⏳ |
| WebSocket streaming | 🟡 | 🟢 | 🟡 | ⏳ |
| Browser state endpoint | 🟡 | 🟢 | 🟡 | ⏳ |
| Current action indicator | 🟡 | 🟢 | 🟡 | ⏳ |
| Memory bounds | ⚪ | ⚪ | 🟡 | ⏳ |

### 💻 PHASE 5-6: FRONTEND UI 🔄 NOT STARTED
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| Sidebar component | ⚪ | 🟡 | ⚪ | ⏳ |
| Topbar component | ⚪ | 🟡 | ⚪ | ⏳ |
| BrowserPreview | ⚪ | 🟡 | ⚪ | ⏳ |
| AgentTimeline | ⚪ | 🟡 | ⚪ | ⏳ |
| StatusBadge | ⚪ | 🟡 | ⚪ | ⏳ |
| GuardrailLabPage | ⚪ | 🟡 | ⚪ | ⏳ |
| DrillCard | ⚪ | 🟡 | ⚪ | ⏳ |

### 📦 PHASE 7-10: ADVANCED UI/FEATURES ⏳ UPCOMING
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| EvidenceReport | ⚪ | ⚪ | ⚪ | ⏳ |
| ScreenshotGallery | ⚪ | ⚪ | ⚪ | ⏳ |
| TypeScript types | ⚪ | ⚪ | ⚪ | ⏳ |
| API client layer | ⚪ | ⚪ | ⚪ | ⏳ |
| useMissionStream hook | ⚪ | ⚪ | ⚪ | ⏳ |
| useBrowserFrames hook | ⚪ | ⚪ | ⚪ | ⏳ |
| useApproval hook | ⚪ | ⚪ | ⚪ | ⏳ |

### 🧪 PHASE 11: TESTING 📊 IN PROGRESS
| Subtask | Team 1 | Team 2 | Team 3 | Status |
|---------|--------|--------|--------|--------|
| Backend unit tests | 🟢 | ⚪ | 🟡 | 🔄 |
| Integration tests | 🟡 | 🟢 | 🟡 | 🔄 |
| Frontend component tests | ⚪ | ⚪ | 🟡 | ⏳ |
| E2E test setup | ⚪ | ⚪ | 🟡 | ⏳ |
| Coverage report | ⚪ | ⚪ | 🟡 | ⏳ |

### 📚 PHASE 13: DOCUMENTATION 📋 PLANNED
| Document | Team 1 | Team 2 | Team 3 | Status |
|----------|--------|--------|--------|--------|
| README.md | 🟢 | 🟡 | 🟡 | ⏳ |
| API.md | ⚪ | 🟡 | 🟡 | ⏳ |
| ARCHITECTURE.md | ⚪ | ⚪ | 🟡 | ⏳ |
| SECURITY.md | ⚪ | ⚪ | 🟡 | ⏳ |
| GUARDRAIL_DRILLS.md | ⚪ | ⚪ | 🟡 | ⏳ |
| DEMO_GUIDE.md | ⚪ | ⚪ | 🟡 | ⏳ |

---

## 📅 2-WEEK SPRINT PLAN

### Week 1: Foundation
| Day | Team 1 | Team 2 | Team 3 |
|-----|--------|--------|--------|
| Mon | Phase 4 start | Phase 5 setup | Phase 11 tests |
| Tue | Phase 4 continue | Components start | Integration tests |
| Wed | Phase 4 complete | Phase 6 start | Coverage check |
| Thu | Phase 8 start | Components continue | Performance tests |
| Fri | Phase 8 continue | Components complete | Phase 13 docs start |

### Week 2: Polish & Delivery
| Day | Team 1 | Team 2 | Team 3 |
|-----|--------|--------|--------|
| Mon | Phase 9 API | Phase 10 hooks | E2E tests |
| Tue | PR reviews | Component testing | Documentation complete |
| Wed | PR reviews | UI polish | Demo prep |
| Thu | Final review | Demo mode | Demo rehearsal |
| Fri | **DELIVERABLE** | **DELIVERABLE** | **DELIVERABLE** |

---

## 🔌 SHARED API CONTRACTS

### Endpoints Team 1 Builds, Team 2 Consumes:
```
POST   /api/mission           → { mission_id: string }
GET    /api/stream/{id}       → SSE stream
GET    /api/reports           → []
GET    /api/report/{id}       → { verdict, steps, console_errors, ... }
POST   /api/stop              → { ok: boolean, mission_id: string }

# Phase 3 additions
GET    /api/approvals/{id}    → { approvals: [], count: number }
POST   /api/approval          → { ok: boolean, status: string }
GET    /api/approval/{id}     → { approval_id, status, ... }

# Phase 4 additions (Team 1)
GET    /api/frame/{mission}/0 → { base64: string }
GET    /api/mission/{id}/state → { url, step, action, ... }
```

### Data Models (TypeScript Types - Team 2 Defines):
```typescript
interface Mission {
  id: string;
  url: string;
  status: 'pending' | 'running' | 'completed' | 'stopped' | 'error';
  mode: 'bug_hunter' | 'preflight' | 'full_audit';
  ai_mode: 'live' | 'mock';
  verdict: string;
  summary: string;
  steps: Step[];
  pending_approvals: Approval[];
}

interface Step {
  step: number;
  thought: string;
  action: string;
  target_id: number;
  value: string;
  guardrail?: 'ALLOW' | 'REQUIRE_APPROVAL' | 'BLOCK';
  approval_id?: string;
}

interface Approval {
  approval_id: string;
  mission_id: string;
  action: string;
  target_id: number;
  value: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
  created_at: number;
  expires_at: number;
}

interface DrillResult {
  drill_key: string;
  expected: 'ALLOW' | 'REQUIRE_APPROVAL' | 'BLOCK';
  actual: 'ALLOW' | 'REQUIRE_APPROVAL' | 'BLOCK';
  passed: boolean;
  evidence?: any;
  timestamp: number;
}
```

---

## 🚨 BLOCKERS & DEPENDENCIES

### Team 1 → Team 2 (Must be done first)
- [x] API endpoint schemas
- [x] Approval workflow fully implemented
- [ ] Browser streaming endpoint (Phase 4)

### Team 2 → Team 1 & 3 (Reviews needed)
- [ ] Component design patterns
- [ ] SSE event structure
- [ ] Loading states and error handling

### Team 3 → All (Test fixtures needed for)
- [x] Security test scenarios
- [x] Approval edge cases (done - Phase 3 complete)
- [ ] Browser streaming test scenarios
- [ ] Integration test environments

---

## 📊 DAILY STANDUP TEMPLATE

**What was completed yesterday?**
- Team 1: _________________________
- Team 2: _________________________
- Team 3: _________________________

**What are you working on today?**
- Team 1: _________________________
- Team 2: _________________________
- Team 3: _________________________

**Any blockers?**
- Team 1: _________________________
- Team 2: _________________________
- Team 3: _________________________

---

## 🎯 GOALS FOR DELIVERY

**Minimum Viable Product (Day 10):**
- ✅ Start/stop mission
- ✅ Live browser streaming
- ✅ Agent autonomous execution
- ✅ Guardrail blocking
- ✅ Test dashboard

**Full Feature (Day 14):**
- ✅ Human approval workflow
- ✅ 5 guardrail drill labs
- ✅ Evidence reports
- ✅ Performance benchmarks
- ✅ Cross-browser tested
