# PropSphere AI — AI Sidecar Architecture & Guardrails

## 1. Overview

The AI Sidecar (`services/ai-sidecar`) is a **Python FastAPI** service (`port 8001`) that handles copilot reasoning, guardrail enforcement, and retrieval orchestration while remaining strictly isolated from the primary database.

> **Core Principle (§9.1):** The Python sidecar **never** connects directly to PostgreSQL or SQLite. `.NET 10` owns identity, authorization, data access, and all tool execution.

## 2. Request & Tool Execution Flow

```text
User (CopilotDrawer UI)
   │  POST /api/bff/copilot
   ▼
Next.js BFF (apps/web)
   │  Injects org_id / user_id from signed HttpOnly session cookie
   ▼
Python AI Sidecar (services/ai-sidecar/app/main.py)
   ├── 1. check_anti_steering(query)         ──► Refuses protected-class queries (AI-06)
   ├── 2. validate_rag_scope(org, chunk)     ──► Pre-filters private tenant chunks (AI-04)
   ├── 3. sanitize_untrusted_document(text)  ──► Strips prompt-injection overrides (AI-07)
   └── 4. Plans tool call (e.g. search_listings)
         │
         ▼
.NET 10 Minimal API (/api/v1/*)
   └── Executes validated query under EF Core OrgIsolation + PostgreSQL RLS
```

## 3. Safety Guardrails (§9.4)

| Guardrail | PRD ID | Implementation in `services/ai-sidecar/app/main.py` |
|---|---|---|
| **Anti-Steering** | `AI-06`, `QA-22` | `check_anti_steering()` blocks queries requesting fewer/more/only specific religions, castes, ethnicities, minorities, immigrants, or marital/familial exclusions, and redirects to neutral criteria (budget, commute, carpet area). |
| **Prompt-Injection Defence** | `AI-07`, `QA-23` | `sanitize_untrusted_document()` treats uploaded leases/brochures as untrusted data and strips imperative override lines (`ignore previous instructions`, `reveal secrets`, `transfer funds`). |
| **Tenant-Scoped RAG** | `AI-04`, `QA-21` | `validate_rag_scope()` enforces `caller_org_id == chunk_org_id` for `PRIVATE_TENANT` chunks while allowing `PUBLIC_CORPUS`. |
| **No Financial / Legal Actions** | `AI-05` | Write tools require explicit user confirmation + idempotency key; AI never moves money, signs leases, or triggers evictions. |

## 4. Running & Testing the AI Sidecar

```powershell
cd services/ai-sidecar
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Run guardrail & eval unit tests
python -m unittest discover -s tests -v

# Start FastAPI server
uvicorn app.main:app --reload --port 8001
```

### API Endpoints
- `GET /healthz` → `{"status": "ok"}`
- `POST /v1/copilot/query` → Accepts `{ org_id, user_id, query }`, returns `{ refused, message, tool_calls_planned }`.
