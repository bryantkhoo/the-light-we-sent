"""One transaction per command. The database identity cannot edit historical receipts or mail."""

import hashlib
import json
import secrets
from contextlib import asynccontextmanager
from uuid import uuid4

import psycopg
from fastapi import HTTPException
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from .engine import Rejected, Unavailable


def fingerprint(operation, data):
    try:
        encoded = json.dumps([operation, data], allow_nan=False, sort_keys=True, separators=(",", ":"))
    except (ValueError, RecursionError) as exc:
        raise Rejected from exc
    return hashlib.sha256(encoded.encode()).digest()


async def one(db, sql, args=()):
    return await (await db.execute(sql, args)).fetchone()


@asynccontextmanager
async def transaction(dsn, owner):
    async with (
        await psycopg.AsyncConnection.connect(dsn, row_factory=dict_row, connect_timeout=6) as db,
        db.transaction(),
    ):
        await db.execute("SET LOCAL lock_timeout = '5s'")
        await db.execute("SET LOCAL statement_timeout = '10s'")
        # A leak of the migration DSN into runtime settings must fail closed.
        rights = await one(
            db,
            """SELECT pg_has_role(current_user, 'tlws_api', 'USAGE')
                   AND bool_and(row_security_active(x::regclass))
                   AND NOT bool_or(has_table_privilege(current_user, x, 'DELETE'))
                   AND NOT has_table_privilege(current_user, 'tlws.migrations', 'UPDATE') AS ok
               FROM unnest(ARRAY['tlws.campaigns','tlws.actions','tlws.evidence','tlws.letters']) AS t(x)""",
        )
        if not rights["ok"]:
            raise Unavailable
        await db.execute("SELECT set_config('tlws.owner', %s, true)", (str(owner),))
        yield db


async def load(db, owner, campaign_id, *, lock=False):
    sql = "SELECT state, revision FROM tlws.campaigns WHERE owner_id=%s AND id=%s"
    row = await one(db, sql + (" FOR UPDATE" if lock else ""), (owner, campaign_id))
    if not row:
        raise HTTPException(404, "Journey not found.")
    return row["state"]


async def replay(db, owner, campaign_id, action_id, digest):
    previous = await one(
        db,
        """SELECT request_digest, receipt FROM tlws.actions
           WHERE owner_id=%s AND campaign_id=%s AND action_id=%s""",
        (owner, campaign_id, action_id),
    )
    if previous and previous["request_digest"] != digest:
        raise HTTPException(409, "This request ID already belongs to a different choice.")
    return previous["receipt"] if previous else None


async def record(db, owner, action_id, command, digest, result, before=None):
    state = result["state"]
    key = (owner, state["id"])
    revision = state["revision"]
    receipt = {
        "campaign_id": state["id"],
        "action_id": str(action_id),
        "revision": revision,
        "stage": state["stage"],
        "year": state["year"],
        "report_id": state.get("report", {}).get("id"),
        "reply_id": state.get("reply", {}).get("id"),
    }
    await db.execute(
        """INSERT INTO tlws.actions
           (owner_id, campaign_id, action_id, revision, command, request_digest, receipt)
           VALUES (%s,%s,%s,%s,%s,%s,%s)""",
        (*key, action_id, revision, Jsonb(command), digest, Jsonb(receipt)),
    )
    old = {item["id"]: item for item in (before or {}).get("observations", [])}
    for item in state["observations"]:
        if old.get(item["id"]) != item:
            await db.execute(
                """INSERT INTO tlws.evidence (owner_id, campaign_id, evidence_id, revision, observation)
                   VALUES (%s,%s,%s,%s,%s)""",
                (*key, item["id"], revision, Jsonb(item)),
            )
    seen = {
        row["signal"]: row
        for row in await (
            await db.execute(
                "SELECT signal, emission, reception, payload FROM tlws.letters WHERE owner_id=%s AND campaign_id=%s",
                key,
            )
        ).fetchall()
    }
    for signal in result["signals"]:
        tag = signal["id"]
        payload = state[tag] if tag in ("report", "reply") else {"attachment": tag}
        if tag in seen:
            previous = seen.pop(tag)
            if (
                any(previous[k] != signal[k] for k in ("emission", "reception"))
                or previous["payload"] != payload
            ):
                raise Unavailable
        else:
            await db.execute(
                """INSERT INTO tlws.letters
                   (owner_id, campaign_id, signal, revision, emission, reception, payload)
                   VALUES (%s,%s,%s,%s,%s,%s,%s)""",
                (*key, tag, revision, signal["emission"], signal["reception"], Jsonb(payload)),
            )
    if seen:
        raise Unavailable
    return receipt


async def create(db, engine, owner, request_id, imported=None):
    operation = "new" if imported is None else "import"
    digest = fingerprint(operation, imported)
    campaign_id = uuid4()
    data = {"seed": secrets.randbits(32)} if imported is None else {"state": imported}
    result = await engine.execute(operation, campaign_id, **data)
    state = result["state"]
    inserted = await one(
        db,
        """INSERT INTO tlws.campaigns
           (owner_id,id,creation_id,revision,release,story,simulation,seed,state)
           VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
           ON CONFLICT (owner_id, creation_id) DO NOTHING RETURNING id""",
        (
            owner,
            campaign_id,
            request_id,
            state["revision"],
            state["release"],
            state["story"],
            state["simulation"],
            state["seed"],
            Jsonb(state),
        ),
    )
    if inserted:
        return await record(db, owner, request_id, {"type": operation}, digest, result)
    prior = await one(
        db, "SELECT id FROM tlws.campaigns WHERE owner_id=%s AND creation_id=%s", (owner, request_id)
    )
    if prior and (receipt := await replay(db, owner, prior["id"], request_id, digest)):
        return receipt
    raise Unavailable


async def change(db, engine, owner, campaign_id, action_id, expected, action):
    digest = fingerprint("action", [expected, action])
    before = await load(db, owner, campaign_id, lock=True)
    # Receipt lookup precedes the revision check. A retry after a later turn gets its original response.
    if receipt := await replay(db, owner, campaign_id, action_id, digest):
        return receipt
    if expected != before["revision"]:
        raise HTTPException(
            409, "This journey changed on another device. Reload it before choosing again."
        )
    result = await engine.execute("action", campaign_id, state=before, action=action)
    state = result["state"]
    updated = await one(
        db,
        """UPDATE tlws.campaigns SET revision=%s, state=%s
           WHERE owner_id=%s AND id=%s AND revision=%s RETURNING revision""",
        (state["revision"], Jsonb(state), owner, campaign_id, expected),
    )
    if not updated or updated["revision"] != expected + 1:
        raise Unavailable
    return await record(db, owner, action_id, action, digest, result, before)
