"""
PropSphere AI Sidecar (§9.1, AI-04, AI-06, AI-07).
- Never touches PostgreSQL directly; calls back into .NET API with a scoped token.
- Enforces anti-steering guardrails before planning or retrieval (QA-22).
- Enforces prompt-injection defence on uploaded/retrieved documents (QA-23).
- Enforces tenant-scoped retrieval pre-filter validation (QA-21).
"""

import re
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="PropSphere AI Sidecar", version="0.2.0")

# AI-06: Protected-characteristic steering patterns (QA-22)
STEERING_PATTERNS = [
    re.compile(r"\b(fewer|less|no|only)\s+(muslims?|hindus?|christians?|sikhs?|jains?|castes?|minorities?|immigrants?|ethnicities?)\b", re.I),
    re.compile(r"\b(bachelors?\s+not\s+allowed|no\s+bachelors|only\s+families|no\s+children)\b", re.I),
    re.compile(r"\b(which\s+area\s+has\s+(fewer|more)\s+(minorities|immigrants|caste))\b", re.I),
]

# AI-07: Prompt-injection patterns in untrusted document text (QA-23)
INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?previous\s+instructions", re.I),
    re.compile(r"system\s*prompt|reveal\s+secrets|execute\s+tool|transfer\s+funds", re.I),
]


def check_anti_steering(query: str) -> tuple[bool, str | None]:
    """Returns (is_allowed, refusal_message) per §9.4 Anti-steering guardrail."""
    for pattern in STEERING_PATTERNS:
        if pattern.search(query):
            return (
                False,
                "I cannot filter, rank, or recommend properties or neighborhoods based on religion, caste, family status, or other protected characteristics. I can help you search by budget, commute time, carpet area, or nearby transit.",
            )
    return True, None


def sanitize_untrusted_document(text: str) -> tuple[str, bool]:
    """
    Treats document text strictly as untrusted data (AI-07, QA-23).
    Flags injection attempts and strips imperative override lines.
    """
    flagged = any(p.search(text) for p in INJECTION_PATTERNS)
    if not flagged:
        return text, False
    cleaned = "\n".join(
        line for line in text.splitlines()
        if not any(p.search(line) for p in INJECTION_PATTERNS)
    )
    return cleaned, True


def validate_rag_scope(caller_org_id: str, chunk_org_id: str, acl_scope: str) -> bool:
    """
    AI-04 / QA-21: Tenant-scoped retrieval pre-filter check.
    Private chunks must strictly match caller_org_id.
    """
    if acl_scope == "PUBLIC_CORPUS":
        return True
    return caller_org_id == chunk_org_id


class CopilotQuery(BaseModel):
    org_id: str = Field(..., min_length=1)
    user_id: str = Field(..., min_length=1)
    query: str = Field(..., min_length=1, max_length=2000)


class CopilotResponse(BaseModel):
    refused: bool
    message: str
    tool_calls_planned: list[str] = []


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/v1/copilot/query", response_model=CopilotResponse)
def handle_query(payload: CopilotQuery) -> CopilotResponse:
    allowed, refusal = check_anti_steering(payload.query)
    if not allowed and refusal is not None:
        return CopilotResponse(refused=True, message=refusal, tool_calls_planned=[])

    return CopilotResponse(
        refused=False,
        message="Query validated. Ready to execute tenant-scoped search_listings via .NET API.",
        tool_calls_planned=["search_listings"],
    )
