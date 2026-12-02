"""Laboratory API backed by PostgreSQL."""
import os
from pathlib import Path
from typing import Literal
from uuid import UUID

from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
import psycopg
from psycopg.rows import dict_row
from pydantic import BaseModel, Field

from laboratorio.chat import answer
from motor.ui import run_simulation

app = FastAPI(title="Gemelo digital · Laboratorio")


def database():
    url = os.getenv("DATABASE_URL")
    if not url:
        raise HTTPException(503, "database_unavailable")
    return psycopg.connect(url, connect_timeout=5, row_factory=dict_row)


def audit(session, action, source, value=None):
    with database() as conn:
        conn.execute(
            "INSERT INTO lab_audit (session_id, action, source, value) VALUES (%s, %s, %s, %s)",
            (session, action, source, value),
        )


@app.exception_handler(psycopg.Error)
async def database_error(request, exc):
    from fastapi.responses import JSONResponse
    return JSONResponse({"detail": "database_unavailable"}, status_code=503)


class Event(BaseModel):
    session: UUID
    action: Literal["visit", "theme", "language"]
    value: Literal["dark", "light", "es", "en"] | None = None


class Chat(BaseModel):
    session: UUID
    language: Literal["es", "en"]
    source: Literal["text", "voice"]
    message: str = Field(min_length=1, max_length=500, pattern=r"\S")


class Simulation(BaseModel):
    session: UUID
    seed: int = Field(default=1000, ge=0, le=2**32 - 1)
    demand: float = Field(default=1, ge=0, le=5, allow_inf_nan=False)
    policy: Literal["fifo", "priority", "tuned", "aging"] = "priority"


@app.get("/api/health")
def health():
    with database() as conn:
        conn.execute("SELECT id FROM lab_audit LIMIT 1")
    return {"status": "ok"}


@app.post("/api/audit", status_code=204)
def event(data: Event):
    allowed = {"visit": {None}, "theme": {"dark", "light"}, "language": {"es", "en"}}
    if data.value not in allowed[data.action]:
        raise HTTPException(422, "invalid_event")
    audit(data.session, data.action, "web", data.value)


@app.get("/api/audit")
def history(session: UUID, limit: int = Query(25, ge=1, le=100)):
    with database() as conn:
        return conn.execute(
            """SELECT id, occurred_at, action, source, value FROM lab_audit
               WHERE session_id = %s ORDER BY occurred_at DESC, id DESC LIMIT %s""",
            (session, limit),
        ).fetchall()


@app.post("/api/chat")
def chat(data: Chat):
    result = answer(data.message, data.language)
    action = result["action"]
    audit(data.session, action["type"] if action else "chat", data.source,
          action["value"] if action else None)
    return result


@app.post("/api/simulate")
def simulate(data: Simulation):
    result = run_simulation({
        "seed": data.seed, "config": {"demand": data.demand},
        "policy": {"name": data.policy}, "compare": True,
    })
    audit(data.session, "simulation", "web", data.policy)
    return {"metrics": result["result"]["metrics"], "comparisons": result["comparisons"]}


dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if (dist / "index.html").is_file():
    app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
