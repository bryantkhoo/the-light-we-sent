"""A separate, opt-in API. No endpoint ingests a journal or pushes state into the browser."""

import json
import os
from collections.abc import Callable
from contextlib import asynccontextmanager
from typing import Annotated
from uuid import UUID

import psycopg
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field

from . import store
from .auth import Entra
from .engine import Engine, Rejected, Unavailable


class Start(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request_id: UUID


class Import(Start):
    state: dict


class Choice(BaseModel):
    model_config = ConfigDict(extra="forbid")
    action_id: UUID
    expected_revision: int = Field(ge=0, le=9007199254740990, strict=True)
    action: dict


class BoundInput:
    """Count actual bytes, including chunked input. Never echo rejected payloads."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST":
            return await self.app(scope, receive, send)
        content_type = dict(scope["headers"]).get(b"content-type", b"").split(b";")[0].strip().lower()
        if content_type != b"application/json":
            return await JSONResponse({"detail": "Send JSON."}, 415)(scope, receive, send)
        body = bytearray()
        while True:
            part = await receive()
            if part["type"] == "http.disconnect":
                return
            chunk = part.get("body", b"")
            if len(body) + len(chunk) > 64 * 1024:
                return await JSONResponse({"detail": "Journey too large."}, 413)(scope, receive, send)
            body.extend(chunk)
            if not part.get("more_body"):
                break
        try:
            # Disallow malformed UTF-8, infinite numbers and structures too deep for the worker.
            parsed = json.loads(body.decode())
            json.dumps(parsed, allow_nan=False, ensure_ascii=False).encode()
        except (ValueError, UnicodeError, RecursionError):
            return await JSONResponse({"detail": "Check the JSON."}, 400)(scope, receive, send)
        delivered = False

        async def buffered():
            nonlocal delivered
            if delivered:
                return await receive()
            delivered = True
            return {"type": "http.request", "body": bytes(body), "more_body": False}

        return await self.app(scope, buffered, send)


def create_app(dsn: str, authenticate: Callable[[str], UUID | None]):
    engine = Engine()
    bearer = HTTPBearer(auto_error=False)

    @asynccontextmanager
    async def lifespan(_):
        try:
            yield
        finally:
            await engine.close()

    app = FastAPI(title="First Light · Journey saves", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.add_middleware(BoundInput)

    @app.middleware("http")
    async def private_responses(request: Request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "private, no-store"
        return response

    @app.exception_handler(Rejected)
    @app.exception_handler(RequestValidationError)
    async def invalid(_, exc):
        return JSONResponse({"detail": "This journey or choice could not be verified."}, 422)

    @app.exception_handler(psycopg.Error)
    @app.exception_handler(Unavailable)
    async def unavailable(_, exc):
        return JSONResponse({"detail": "Save unavailable. Retry with the same request ID."}, 503)

    def owner(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
        identity = None
        if credentials and len(credentials.credentials) <= 8192:
            identity = authenticate(credentials.credentials)
        if not isinstance(identity, UUID):
            raise HTTPException(
                401, "A player session is required.", headers={"WWW-Authenticate": "Bearer"}
            )
        return identity

    Player = Annotated[UUID, Depends(owner)]

    @app.post("/v1/campaigns")
    async def new_journey(command: Start, player: Player):
        async with store.transaction(dsn, player) as db:
            return await store.create(db, engine, player, command.request_id)

    @app.post("/v1/campaigns/import")
    async def import_copy(command: Import, player: Player):
        if "journal" in command.state:
            raise HTTPException(422, "Remove the notebook locally before importing this journey.")
        async with store.transaction(dsn, player) as db:
            return await store.create(db, engine, player, command.request_id, command.state)

    @app.get("/v1/campaigns")
    async def journeys(player: Player):
        async with store.transaction(dsn, player) as db:
            rows = await db.execute(
                """SELECT id, revision, release, story, state->>'stage' AS stage
                   FROM tlws.campaigns WHERE owner_id=%s ORDER BY id""",
                (player,),
            )
            return await rows.fetchall()

    @app.get("/v1/campaigns/{campaign_id}")
    async def resume(campaign_id: UUID, player: Player):
        async with store.transaction(dsn, player) as db:
            state = await store.load(db, player, campaign_id)
            try:
                return (await engine.execute("read", campaign_id, state=state))["state"]
            except Rejected as exc:
                raise Unavailable from exc

    @app.post("/v1/campaigns/{campaign_id}/actions")
    async def choose(campaign_id: UUID, command: Choice, player: Player):
        async with store.transaction(dsn, player) as db:
            return await store.change(
                db,
                engine,
                player,
                campaign_id,
                command.action_id,
                command.expected_revision,
                command.action,
            )

    return app


def configured():
    """Production-style configuration requires an explicit audience, tenant and TLS-verified database."""
    dsn = os.environ["CAMPAIGN_DSN"]
    if psycopg.conninfo.conninfo_to_dict(dsn).get("sslmode") != "verify-full":
        raise ValueError("Use a TLS-verified database connection")
    return create_app(dsn, Entra(UUID(os.environ["ENTRA_TENANT"]), UUID(os.environ["API_AUDIENCE"])))
