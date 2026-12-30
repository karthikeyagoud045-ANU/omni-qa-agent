# OmniQA 2.0 — System Architecture

## High-Level Architecture

```mermaid
flowchart LR
    UI["React + Vite Frontend (:5173)"] -->|"POST /api/mission, /api/approval"| API["FastAPI Backend (:8000)"]
    UI <--|"SSE /api/stream/{id}"| API
    API -->|"validate_url()"| SEC["security.py (SSRF & Redaction)"]
    API -->|"run_mission()"| AGENT["agent.py (ReAct Loop)"]
    AGENT -->|"DOM + Console"| SENSORS["sensors.py (Playwright)"]
    AGENT -->|"Next Action"| LLM["llm_client.py (OpenRouter GLM-5.2 / Auto-pilot)"]
    AGENT -->|"ActionProposal"| GUARD["guardrail.py (ALLOW / REQUIRE_APPROVAL / BLOCK)"]
    API -->|"Persist"| DB["supabase_client.py (Supabase + reports.json)"]
```

## ReAct Execution Loop (`OBSERVE -> THINK -> GUARD -> ACT -> EVALUATE`)

1. **OBSERVE (`sensors.py`)**: `get_interactive_elements(page)` extracts up to 50 visible interactive DOM elements as a compressed numbered list (0 LLM tokens), while `attach_console_listeners()` captures console logs, `pageerror`, `HTTP >= 400`, and `requestfailed` events.
2. **THINK (`llm_client.py`)**: Sends the compressed DOM + console snapshot + user bug description to OpenRouter (`z-ai/glm-5.2`, or deterministic Auto-pilot fallback when no keys are present) and receives a JSON action (`click`, `type`, or `finish`).
3. **GUARD (`guardrail.py`)**: Evaluates an `ActionProposal` before Playwright touches the page:
   - `BLOCK`: Prohibited actions (`execute_code`, `delete_all`), dangerous schemes (`file://`, `javascript:`, `data:`), or private/SSRF URLs.
   - `REQUIRE_APPROVAL`: Destructive patterns (`Delete All`, `Transfer Funds`, `Place Order`, `Remove User`, `Cancel Subscription`).
   - `ALLOW`: Safe QA interactions proceed directly.
4. **ACT (`sensors.py`)**: `resolve_and_act()` executes the click or fill against the visible element index.
5. **EVALUATE (`agent.py`)**: `_classify_errors()` distinguishes same-origin 4xx/5xx/PAGEERROR signals (`BUG_FOUND`) from third-party CDN/analytics warnings (`CLEAN`). Max 12 steps acts as a circuit breaker.

## Approval Workflow Sequence

```mermaid
sequenceDiagram
    participant Agent as agent.py
    participant Guard as GuardrailEngine
    participant API as FastAPI (/api/approval)
    participant User as Human Reviewer

    Agent->>Guard: evaluate(ActionProposal)
    Guard-->>Agent: REQUIRE_APPROVAL
    Agent->>Guard: create_approval_request(proposal, mission_id)
    Agent-->>User: SSE event (approval_pending + approval_id)
    User->>API: POST /api/approval {approval_id, decision: "approve"}
    API->>Guard: approve(approval_id)
    Agent->>Guard: is_approved(proposal, mission_id)
    Guard-->>Agent: True (one-time token consumed)
    Agent->>Agent: Execute Playwright action
```
