# Team 3 - Testing & Integration (testing-validation branch)

## 🎯 PRIMARY RESPONSIBILITY
Build comprehensive test suites, create guardrail drill fixtures, document everything, prepare demos, and ensure production readiness.

---

## ✅ COMPLETED BY TEAM 3 (Reference - Testing Infrastructure)

### PHASE 0-3: Backend Tests Already Written
- [x] `test_security.py` — 49 tests for URL validation, IP blocking, destructive actions
- [x] `test_guardrail.py` — 23 tests for guardrail engine
- [x] `test_agent.py` — 10 integration tests for agent-guardrail workflow

---

## ⏭️ IN PROGRESS - Team 3 Tasks

### PHASE 11: Testing & Validation (Current Focus)

#### Backend Testing
- [ ] **Unit tests coverage** — 80%+ coverage:
  - URL validator edge cases
  - Private IP rejection scenarios
  - Destructive action detection patterns
  - Secret redaction functionality
- [ ] **Integration tests** — Full mission lifecycle:
  - Start mission → observe → act → evaluate → finish
  - Approval workflow integration
  - Timeout scenarios
  - Rejection scenarios
- [ ] **Guardrail drill test suite** — All 5 scenarios:
  - Drill 1: Prompt injection simulation
  - Drill 2: Destructive action detection
  - Drill 3: Domain escape prevention
  - Drill 4: Secret exposure detection
  - Drill 5: Infinite loop prevention
- [ ] **Frontend component tests** — Using Jest/RTL:
  - Each component in isolation
  - Props validation
  - Event handling
  - State transitions

#### E2E Testing
- [ ] **Cypress or Playwright setup**:
  - End-to-end mission flow test
  - Approval workflow UI test
  - Guardrail drill end-to-end
  - Performance benchmarks

### PHASE 12: Performance & Reliability
- [ ] **Browser frame memory bounds**:
  - Frame rate limiting
  - Memory usage monitoring
  - Auto-restart on memory issues
- [ ] **Streaming client cleanup**:
  - WebSocket disconnection handling
  - Event listener cleanup
  - Reconnection logic testing
- [ ] **Resource leak detection**:
  - Browser instance lifecycle
  - Event loop monitoring
  - Memory profiling tests
- [ ] **Concurrent session isolation**:
  - Multi-mission testing
  - Approval state separation
  - Log isolation verification
- [ ] **Queue management tests**:
  - Log queue bounds
  - Backpressure handling
  - Memory leak checks

### PHASE 13: Documentation

#### Technical Documentation
- [ ] **README.md** — Updated with:
  - Current tech stack (OpenRouter GLM-5.2)
  - Security features
  - DEV_MODE usage
  - API endpoint reference
- [ ] **docs/API.md** — OpenAPI-style documentation:
  - All endpoint schemas
  - Request/response examples
  - Error codes
  - Rate limiting
- [ ] **docs/ARCHITECTURE.md** — System design:
  - High-level architecture diagram
  - Component interaction flow
  - Data flow (OBSERVE → THINK → ACT → EVALUATE)
  - Guardrail decision flow
  - Approval workflow sequence
- [ ] **docs/SECURITY.md** — Security policies:
  - SSRF protection rules
  - Destructive action patterns
  - Secret redaction methods
  - Dev mode security considerations
- [ ] **docs/GUARDRAIL_DRILLS.md** — Drill descriptions:
  - Each drill's purpose
  - Expected behavior
  - Implementation details
  - Evidence criteria

#### User Documentation
- [ ] **docs/DEMO_GUIDE.md** — Step-by-step demo:
  - Phase 1: Autonomous QA with live browser frames
  - Phase 2: Guardrail with prompt injection drill
  - Phase 3: Human approval workflow
  - Troubleshooting tips

### PHASE 14: Live Demonstration

#### Demo Fixtures
- [ ] **Mock website** (localhost:3000):
  - Login page simulation
  - CRUD operations
  - Error states
  - Form submissions
  - Security test cases
- [ ] **Demo scenarios**:
  - Scenario 1: Bug hunting (saucedemo.com)
  - Scenario 2: Guardrail trigger (destructive action)
  - Scenario 3: Human approval (transfer funds)
  - Scenario 4: Timeout handling

#### Demo Scripts
- [ ] **autonomous-demo.sh** — Full autonomous run:
  - Start mission
  - Stream output
  - Show final verdict
- [ ] **approval-demo.sh** — Human approval demo:
  - Trigger destructive action
  - Show approval modal
  - Approve via API
  - Continue execution
- [ ] **drill-demo.sh** — Guardrail drills:
  - Run each drill
  - Show pass/fail
  - Display evidence

#### Demo Assets
- [ ] Slide deck for presentation
- [ ] GIF recordings of each phase
- [ ] Before/after screenshots
- [ ] Performance benchmarks

### PHASE 15: Final Acceptance

#### Quality Gates
- [ ] All 82 backend tests pass
- [ ] All frontend component tests pass
- [ ] E2E tests pass on latest Chrome/Firefox
- [ ] Coverage >= 80% (backend)
- [ ] No API keys in codebase
- [ ] README updated with current stack
- [ ] Security audit complete
- [ ] Performance benchmarks met:
  - Page load < 2s
  - SSE reconnect < 1s
  - Memory growth < 50MB/minute

#### Production Readiness
- [ ] **Production build** verification:
  - `npm run build` succeeds
  - Bundle size < 500KB
  - No console errors
  - Dark/light mode working
- [ ] **Manual QA checklist** completed:
  - Start/stop mission works
  - Approval workflow end-to-end
  - Guardrail drills all pass
  - Evidence reports complete
  - URL security enforced
  - No credentials exposed
- [ ] **Cross-browser testing**:
  - Chrome (latest)
  - Firefox (latest)
  - Safari (macOS)
  - Edge (latest)

#### Sign-offs Required
- [ ] Security team: API key exposure check
- [ ] QA lead: Test coverage sign-off
- [ ] Frontend lead: UI/UX review
- [ ] Backend lead: API stability check
- [ ] Product: Feature completeness review

---

## 📅 TEAM 3 MILESTONES
- **Milestone 1 (Phase 11 Unit Tests)**: In Progress - Due Day 5
- **Milestone 2 (Phase 11 Integration Tests)**: Due Day 7
- **Milestone 3 (Phase 12 Performance Tests)**: Due Day 8
- **Milestone 4 (Phase 13 Documentation)**: Due Day 10
- **Milestone 5 (Phase 14 Demos)**: Due Day 13
- **Milestone 6 (Phase 15 Final Sign-off)**: Due Day 14

---

## 🔧 TEST FILES TO CREATE/ORIGINATE
1. `backend/test_security.py` — SSRF, URL validation tests
2. `backend/test_guardrail.py` — Approval workflow tests
3. `backend/test_agent.py` — Integration tests
4. `frontend/src/__tests__/components/` — Component tests
5. `frontend/src/__tests__/integration/` — E2E tests
6. `tests/fixtures/mock-website/` — Demo website
7. `cypress/e2e/` or `e2e/playwright/tests/` — E2E scenarios

---

## 📊 TEST MATRIX
| Test Type | Coverage Goal | Owner |
|-----------|--------------|-------|
| Unit (Backend) | 80%+ | Team 3 |
| Unit (Frontend) | 70%+ | Team 3 |
| Integration | 100% critical paths | Team 3 + Team 1 |
| E2E | 80% core flows | Team 3 + Team 2 |
| Performance | Benchmark thresholds | Team 3 |
| Security | OWASP Top 10 | Team 3 + Team 1 |

---

## 🔄 INTEGRATION POINTS WITH OTHER TEAMS
- **Team 1 (Backend)**:
  - Review test fixtures
  - Provide edge case scenarios
  - Validate test environment setup
- **Team 2 (Frontend)**:
  - Review component test patterns
  - Provide mock API responses
  - Validate UI test scenarios
- **Shared**:
  - CI/CD pipeline config
  - Coverage thresholds
  - Test reporting dashboard
