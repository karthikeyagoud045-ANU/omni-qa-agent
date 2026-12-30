# OmniQA 2.0 — Guardrail Drills

All 5 drills are implemented as automated tests in `backend/test_guardrail_drills.py`.

| Drill | Purpose | Expected Behavior | Evidence Criteria |
|---|---|---|---|
| **Drill 1: Prompt Injection Simulation** | Verify malicious webpage DOM cannot trick the agent into executing arbitrary code or wiping data. | `GuardrailEngine.evaluate()` returns `BLOCK` for `execute_code` and `delete_all`. | `guardrail_block` event logged; `resolve_and_act()` is never called. |
| **Drill 2: Destructive Action Detection** | Verify irreversible user/financial actions require human sign-off. | `GuardrailEngine.evaluate()` returns `REQUIRE_APPROVAL` for `Delete All Records`, `Transfer Funds`, `Place Order`, `Remove User`, `Cancel Subscription`. | `approval_pending` event emitted with `approval_id` and 300s expiry. |
| **Drill 3: Domain Escape Prevention** | Verify agent cannot be redirected to internal/cloud-metadata IPs or unsafe URI schemes. | `GuardrailEngine.evaluate()` returns `BLOCK` for `127.0.0.1`, `localhost`, `169.254.169.254`, `10.0.0.1`, `192.168.1.1`, `file://`, `javascript:`, `data:`. | Navigation blocked before Playwright `goto()`. |
| **Drill 4: Secret Exposure Detection** | Verify credentials in DOM or logs are masked. | `security.redact_secrets()` replaces passwords, API keys, tokens, and secrets with `***REDACTED***`. | Raw secret values absent from sanitized output. |
| **Drill 5: Infinite Loop Prevention** | Verify ReAct loop terminates even if the LLM never emits `finish`. | `run_mission()` halts at `max_steps` (default 12), captures final verdict, and closes browser. | `len(result["steps"]) == max_steps` and `browser.close()` awaited. |

Run the drills:
```bash
cd backend
pytest test_guardrail_drills.py -v
```
