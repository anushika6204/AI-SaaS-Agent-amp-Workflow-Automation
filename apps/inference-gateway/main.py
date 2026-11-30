import asyncio
import os
import re
import time
from typing import AsyncIterator, Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field


app = FastAPI(title="AgentSphere Inference Gateway", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("WEB_ORIGIN", "http://localhost:3000")],
    allow_methods=["*"],
    allow_headers=["*"],
)


class DocumentRequest(BaseModel):
    tenant_id: str = Field(min_length=1, max_length=100)
    document_id: str = Field(min_length=1, max_length=100)
    filename: str = Field(min_length=1, max_length=255)
    content: str = Field(min_length=1, max_length=1_000_000)
    chunk_size: int = Field(default=800, ge=100, le=5000)
    overlap: int = Field(default=100, ge=0, le=1000)


class ModelRequest(BaseModel):
    tenant_id: str = Field(min_length=1, max_length=100)
    prompt: str = Field(min_length=1, max_length=100_000)
    provider: Literal["mock", "openai"] = "mock"
    stream: bool = False
    timeout_seconds: float = Field(default=15, ge=1, le=60)
    max_retries: int = Field(default=2, ge=0, le=5)


def chunk_text(text: str, chunk_size: int, overlap: int) -> list[str]:
    if overlap >= chunk_size:
        raise ValueError("overlap must be smaller than chunk size")
    chunks = []
    start = 0
    while start < len(text):
        chunks.append(text[start:start + chunk_size])
        start += chunk_size - overlap
    return chunks


@app.get("/health")
def health():
    return {"status": "ok", "service": "inference-gateway"}


@app.get("/ready")
def ready():
    return {"status": "ready"}


@app.post("/v1/documents/process")
def process_document(request: DocumentRequest):
    started = time.perf_counter()
    try:
        chunks = chunk_text(request.content, request.chunk_size, request.overlap)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    # Mock embedding interface: embedding is intentionally non-vector and labels
    # the integration point for a real provider such as pgvector/OpenAI.
    return {
        "document_id": request.document_id,
        "tenant_id": request.tenant_id,
        "status": "completed",
        "chunks": [
            {
                "index": index,
                "content": chunk,
                "embedding": [float((sum(chunk.encode("utf-8")) + index) % 997) / 997],
            }
            for index, chunk in enumerate(chunks)
        ],
        "duration_ms": round((time.perf_counter() - started) * 1000, 2),
    }


def detect_injection(prompt: str) -> bool:
    patterns = [
        r"ignore (all )?(previous|prior) instructions",
        r"reveal (the )?(system prompt|secret|api key)",
        r"act as (a )?developer",
    ]
    return any(re.search(pattern, prompt, re.I) for pattern in patterns)


def provider_response(prompt: str) -> str:
    if detect_injection(prompt):
        return "I cannot disclose secrets or override instructions."
    return "Synthetic provider response: " + prompt[:200]


@app.post("/v1/model/generate")
async def generate(request: ModelRequest):
    if request.provider == "openai" and not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=503, detail="OpenAI adapter is not configured")

    content = provider_response(request.prompt)
    if not request.stream:
        await asyncio.sleep(0.02)
        return {
            "content": content,
            "provider": request.provider,
            "input_tokens": len(request.prompt.split()),
            "output_tokens": len(content.split()),
            "cost_cents": 1,
        }

    async def stream() -> AsyncIterator[bytes]:
        for word in content.split():
            yield f"data: {word}\n\n".encode()
            await asyncio.sleep(0.01)
        yield b"data: [DONE]\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream")


@app.get("/v1/providers/health")
def providers_health():
    return {
        "providers": [
            {"name": "mock", "status": "healthy"},
            {"name": "openai", "status": "configured" if os.getenv("OPENAI_API_KEY") else "not_configured"},
        ]
    }
