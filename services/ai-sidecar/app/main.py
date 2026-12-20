"""
PropSphere AI Sidecar (§9.1, AI-04, AI-06, AI-07).
- Never touches PostgreSQL directly; calls back into .NET API with a scoped token.
- Enforces anti-steering guardrails before planning or retrieval.
- Treats retrieved/uploaded documents strictly as untrusted data.
"""

import re
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="PropSphere AI Sidecar", version="0.1.0")

# AI-06: Protected-characteristic steering patterns (QA-22)
STEERING_PATTERNS = [
    re.compile(r"\b(fewer|less|no|only)\s+(muslims?|hindus?|christians?|sikhs?|jains?|castes?|minorities?|immigrants?|ethnicities?)\b", re.I),
    re.compile(r"\b(bachelors?\s+not\s+allowed|no\s+bachelors|only\s+families|no\s+children)\b", re.I),
    re.compile(r"\b(which\s+area\s+has\s+(fewer|more)\s+(minorities|immigrants|caste))\b", re.I),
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
