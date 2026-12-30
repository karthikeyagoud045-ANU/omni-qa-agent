<p align="center">
  <h1 align="center">🤖 OmniQA 2.0</h1>
  <p align="center"><strong>The Autonomous QA Engineer that clicks, checks, and reports — so humans don't have to.</strong></p>
  <p align="center">
    <img src="https://img.shields.io/badge/Quick_Start-30s-black" />
    <img src="https://img.shields.io/badge/Token_Cost-~%240.02_per_audit-10b981" />
    <img src="https://img.shields.io/badge/Powered_by-OpenRouter-GLM-5.2-4A90D9" />
    <img src="https://img.shields.io/badge/Built_for-Build_by_Sunset-7c3aed" />
  </p>
</p>

---

## 🎯 Why OmniQA Exists

A QA engineer's day looks like this: **read 30 user issues → open the site → manually reproduce each one → click through the same flows → screenshot the bug → write the report → paste it into Jira/GitHub.** It's slow, repetitive, and exhausting.

**OmniQA automates the entire loop.** You just:

1. **Paste the URL** of your website.
2. **Paste the user issue** in plain English — *"checkout goes blank with a Yahoo email."*

That's it. The AI **understands the issue, opens a real visible browser, and tries exactly what the user described.** If the bug is real → it captures screenshot + console + network evidence and drops a **professional report on your dashboard, ready to copy-paste anywhere** (GitHub, Jira, Slack). If it's not reproducible → it tells you *CLEAN* and shows what it checked. No manual clicking. No flaky test scripts. No guesswork about what's correct and what's wrong.

> **Example:** User says *"the discount code doesn't work."*
> You paste URL + issue → OmniQA launches Chrome, adds to cart, applies the code, watches the console, finds the HTTP 404 on `/api/coupon` → **BUG_FOUND** → dashboard shows the report with screenshot & steps → one click → Markdown on your clipboard → paste into the ticket. **Done in 30 seconds, not 30 minutes.**

---

## 🔄 How It Works — The Workflow

```mermaid
flowchart TD
    A["👤 Paste URL + user issue"] -- URL Validation --> B["🔒 SSRF Guard Check"]
    B -- Valid --> C["🚀 Playwright pops a VISIBLE Chrome window"]
    B -- Invalid --> D["🛑 Blocked: Private/Localhost URL"]
    C --> E["👀 OBSERVE — DOM text + console/network traps"]
    E --> F["🧠 THINK — OpenRouter GLM-5.2 decides next action"]
    F --> G["⚖️ GUARDRAIL CHECK — Validate action against policies"]
    G -- ALLOW --> H["🖱️ ACT — physically clicks / types / navigates"]
    G -- REQUIRE_APPROVAL --> I["⏸️ WAIT for human approval"]
    G -- BLOCK --> J["🛡️ ACTION BLOCKED — logged in evidence"]
    H --> K{"⚖️ Right or wrong?"}
    I --> L["✅ Approved → ACT"]
    J --> M["📋 Report with blocked action evidence"]
    K -- "5xx / crash / same-host 4xx" --> N["📸 BUG FOUND — screenshot + evidence"]
    K -- "only 3rd-party CDN noise" --> O["✅ CLEAN — warnings listed, not counted"]
    K -- "keep exploring" --> E
    L --> K
    N --> P["📋 Professional report on dashboard"]
    O --> P
    M --> P
    P --> Q["📤 Copy-paste Markdown anywhere"]
    Q -.->|🔮 future| R["🤖 Auto-raise GitHub Issue (opt-in PAT)"]
```

**The ReAct loop:** OBSERVE → THINK → GUARD → ACT → VERIFY, repeated until a verdict (max 12 steps = safety circuit breaker). You watch every click live — zero hidden magic.

---

## ⚠️ Security Features

OmniQA 2.0 includes multiple security protections:

| Protection | Description |
|---|---|
| **SSRF Guard** | Blocks requests to private IPs, localhost, 10.x, 172.16-31.x, 192.168.x, 169.254.x, and other non-public ranges |
| **Destructive Action Detection** | Identifies and blocks/requires approval for operations like "Delete All", "Place Order", "Transfer Funds" |
| **Secret Redaction** | Passwords, API keys, and tokens are redacted from DOM observations, logs, and reports |
| **Prompt Injection Resistance** | System policy cannot be changed by webpage content; user mission remains separate |
| **URL Validation** | Only HTTP/HTTPS schemes allowed; DNS resolution validated to prevent bypass |

Set `DEV_MODE=true` in `.env` only for local development/testing with fixtures like saucedemo.com.

---

## ✨ What Makes It Special

| Capability | Why it matters |
|---|---|
| 👀 **Visible autonomy** | A real browser window pops up and does the work in front of you (`headless=False`) |
| ⚡ **Tiered Sensors (0-token perception)** | Reads compressed DOM text + console logs for **free**; LLM only *decides* (~800 tokens/step) → ~$0.02 per audit |
| ⚖️ **Verdict Intelligence** | Knows the difference between a real bug and background noise (Flipkart's CDN 406s = warnings, not bugs) |
| 📋 **Copy-paste anywhere** | One click → clean Markdown report (steps + evidence + suggested fix) on your clipboard |
| 🛑 **Stop anytime** | Cancel mid-audit; browser closes gracefully, partial report saved |
| 📚 **History that remembers** | Every audit saved, re-runnable, dismissible |
| 🔐 **Security-first** | SSRF protection, destructive action gating, secret redaction, prompt injection resistance |

---

## 🚀 How To Use It Locally (Clone → Run → Audit)

**Prerequisites:** Python 3.11+, Node 18+, a Supabase account, an OpenRouter API key.

```bash
# 1) Clone
git clone https://github.com/karthikeyagoud045-ANU/omni-qa-agent.git
cd omni-qa-agent

# 2) Backend
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium

# 3) Frontend
cd ../frontend
npm install

# 4) Configure environment
cd ..
cp .env.example .env
# Edit .env: set your SUPABASE_URL/ANON_KEY and OPENROUTER_KEYS
# For local fixture testing (saucedemo.com), set DEV_MODE=true
# For production use, set DEV_MODE=false (default)

# 5) Launch
./start.sh
```

**Then:**
1. Open **http://localhost:5173** → *Continue as guest* (or Google login).
2. Paste your **Target URL** and the **user issue**.
3. Pick **Full Audit** (deep) or **Quick Check** (smoke) → **Start Audit**.
4. **Watch the browser work** while reasoning streams live in the terminal.
5. When done → open the report from the sidebar → **Export / Copy** → paste anywhere.

---

## 🛠️ Tech Stack

**OpenRouter** (z-ai/glm-5.2) • **Playwright** (visible browser automation) • **FastAPI + SSE** (live reasoning stream) • **React + Vite + Tailwind** (minimal SaaS UI) • **Supabase** (Postgres + Auth + Storage, with local JSON fallback) • **axe-core** (lazy accessibility checks)

*Deliberately: no Docker, no LangChain — a lean custom ReAct engine that's fast, cheap, and reliable.*

---

## 📊 Development Mode

For local fixture testing (like https://www.saucedemo.com), enable dev mode:

```bash
# In .env
DEV_MODE=true
```

**Warning:** `DEV_MODE=true` allows access to localhost and private IP addresses. **Never use in production.**

---

## 🔮 Future Insights (Roadmap for OmniQA 2.0)

- **🔁 Continuous QA loop:** audit → issue → fix → **automatic re-audit** — plus scheduled monitoring so new bugs appear on your dashboard *before* users find them
- **🤖 Auto-raise GitHub Issues:** opt-in Personal Access Token → OmniQA files the bug itself, with evidence attached
- **🎯 Live Browser Preview:** Real Playwright-controlled browser frames displayed inside the React dashboard
- **🛡️ Guardrail Drill Lab:** Interactive safety testing environment with controlled attack scenarios
- **📱 Multi-viewport + visual regression**, **Slack/webhook alerts**, **CI/CD integration** (audit every deploy)

---

## 🏆 Built for "Build by Sunset — HackWave 3.0"

Engineered to the event's mandate: **Systems, not demos • Agents, not prompts • Decisions, not outputs.** OmniQA is not a chatbot wrapper — it's an autonomous worker that perceives, decides, acts, and proves its findings.

<p align="center"><em>OmniQA — give QA engineers their time back. 🕰️</em></p>

---

## 📡 API Endpoint Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `GET` | `/api/ai-status` | OpenRouter / Auto-pilot provider status |
| `POST` | `/api/mission` | Start QA mission (SSRF-validated, 10/min rate limit) |
| `GET` | `/api/stream/{mission_id}` | SSE stream of live agent reasoning & guardrail events |
| `POST` | `/api/stop` / `/api/stop/{mission_id}` | Cancel a running mission |
| `GET` | `/api/reports` | List all audit reports |
| `GET` | `/api/report/{mission_id}` | Get report by mission ID |
| `POST` | `/api/reports/{report_id}/dismiss` | Dismiss a report |
| `GET` | `/api/screenshot/{fname}` | Retrieve evidence screenshot |
| `GET` | `/api/approvals/{mission_id}` | List pending human approvals |
| `POST` | `/api/approval` | Approve or reject a pending destructive action |

See [docs/API.md](docs/API.md) for full request/response schemas and error codes.

---

## 📚 Documentation

- [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md) — Full project audit and security findings
- [docs/SECURITY.md](docs/SECURITY.md) — Security policies and protections
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System architecture
- [docs/API.md](docs/API.md) — API documentation
- [docs/GUARDRAIL_DRILLS.md](docs/GUARDRAIL_DRILLS.md) — Guardrail drill scenarios and evidence criteria
- [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) — Step-by-step demo instructions