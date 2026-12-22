import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from uuid import uuid4

import psycopg
import pytest
from fastapi.testclient import TestClient

import migrate
from journeys.api import create_app

BASE = "/v1/campaigns"
ROOT = Path(__file__).resolve().parents[2]
SAMPLE = json.loads((ROOT / "docs/examples/meridian.json").read_text())


def new(client):
    request = {"request_id": str(uuid4())}
    response = client.post(BASE, json=request)
    assert response.status_code == 200, response.text
    original = response.json()
    assert client.post(BASE, json=request).json() == original
    return BASE + "/" + original["campaign_id"]


def post(client, path, expected, action, key=None):
    request = {"action_id": key or str(uuid4()), "expected_revision": expected, "action": action}
    return client.post(path + "/actions", json=request)


def test_migration_replay_and_roles(postgres):
    assert migrate.apply(postgres.admin) == []
    with psycopg.connect(postgres.player) as db:
        assert db.execute("SELECT * FROM tlws.campaigns").fetchall() == []
        assert db.execute("SELECT row_security_active('tlws.letters')").fetchone()[0]
        with pytest.raises(psycopg.errors.InsufficientPrivilege):
            db.execute("UPDATE tlws.letters SET payload = '{}'::jsonb")
    player = uuid4()
    with TestClient(create_app(postgres.admin, lambda _: player)) as misconfigured:
        assert misconfigured.get(BASE, headers={"Authorization": "Bearer test"}).status_code == 503


def test_accounts_and_revision(api):
    client = api.client
    assert client.get(BASE, headers={"Authorization": ""}).status_code == 401
    assert client.get(BASE, headers={"Authorization": "Bearer revoked"}).status_code == 401
    assert (
        client.post(BASE, json={"request_id": str(uuid4()), "owner": str(api.other)}).status_code == 422
    )
    path = new(client)
    state = client.get(path).json()
    assert state["stage"] == "wake" and state["story"] == "first-light-2" and state["release"] == "r001"
    assert "no-store" in client.get(path).headers["cache-control"]
    assert len(client.get(BASE).json()) == 1
    assert client.get(BASE, headers=api.second).json() == []
    assert client.get(path, headers=api.second).status_code == 404
    choice = {"action_id": str(uuid4()), "expected_revision": 0, "action": {"type": "moveOn"}}
    assert client.post(path + "/actions", headers=api.second, json=choice).status_code == 404
    with psycopg.connect(api.postgres.player) as db:
        db.execute("SELECT set_config('tlws.owner', %s, true)", (str(api.other),))
        assert (
            db.execute("SELECT state FROM tlws.campaigns WHERE id=%s", (state["id"],)).fetchall() == []
        )
        assert (
            db.execute("SELECT * FROM tlws.actions WHERE campaign_id=%s", (state["id"],)).fetchall()
            == []
        )
    for action in [
        {"type": "send"},
        {"type": "advance"},
        {"type": "annotate", "body": "keep local"},
        {"type": "moveOn", "letters": ["spoiler"]},
        {"type": "moveOn", "note": "private"},
        {"type": "invalid"},
    ]:
        response = post(client, path, 0, action)
        assert response.status_code == 422 and "private" not in response.text
    assert client.get(path).json() == state
    first = client.post(path + "/actions", json=choice).json()
    assert first["revision"] == 1 and first["stage"] == "home"
    assert post(client, path, 0, {"type": "look"}).status_code == 409
    assert post(client, path, 1, {"type": "look"}).status_code == 200
    assert client.post(path + "/actions", json=choice).json() == first
    assert post(client, path, 2, {"type": "moveOn"}, choice["action_id"]).status_code == 409
    assert client.get(path).json()["revision"] == 2


def test_private_copy_and_import(api, tmp_path):
    client = api.client
    journal = {"bookmarks": [], "notes": [{"id": 1, "year": 2268, "body": "Personal field note"}]}
    original = {**SAMPLE, "journal": journal}
    request = {"request_id": str(uuid4()), "state": original}
    private = client.post(BASE + "/import", json=request)
    assert private.status_code == 422 and "Personal field note" not in private.text
    assert client.get(BASE).json() == []
    old, out = tmp_path / "local.json", tmp_path / "prepared.json"
    old.write_text(json.dumps(original))
    command = ["node", "--import", "tsx", "scripts/prepare-save.ts", str(old), str(out)]
    subprocess.run(command, cwd=ROOT, check=True)
    assert json.loads(old.read_text()) == original
    assert json.loads(out.read_text()) == SAMPLE
    assert subprocess.run(command, cwd=ROOT, capture_output=True).returncode != 0
    for patch in [
        {"year": 2281},
        {"release": "later"},
        {"stage": "coda"},
        {"report": {**SAMPLE["report"], "text": "I saw an ocean."}},
    ]:
        trial = {**request, "state": {**SAMPLE, **patch}}
        assert client.post(BASE + "/import", json=trial).status_code == 422
    request["state"] = json.loads(out.read_text())
    created = client.post(BASE + "/import", json=request)
    assert created.status_code == 200, created.text
    assert client.post(BASE + "/import", json=request).json() == created.json()
    assert client.post(BASE, json={"request_id": request["request_id"]}).status_code == 409
    cid = created.json()["campaign_id"]
    path = BASE + "/" + cid
    state = client.get(path).json()
    assert state["id"] != SAMPLE["id"] and state["report"]["id"] == cid + "-report-1"
    assert state["report"]["text"] == SAMPLE["report"]["text"]
    assert state["story"] == SAMPLE["story"] and "journal" not in state and "reply" not in state
    key = str(uuid4())
    with ThreadPoolExecutor(2) as pool:
        receipts = list(
            pool.map(lambda _: post(client, path, 10, {"type": "advance"}, key).json(), range(2))
        )
    assert receipts[0] == receipts[1] and receipts[0]["revision"] == 11
    assert client.get(path).json()["reply"]["reaches"] == 2292
    with psycopg.connect(api.postgres.admin) as db:
        assert (
            db.execute(
                "SELECT count(*) FROM tlws.letters WHERE campaign_id=%s AND signal='reply'", (cid,)
            ).fetchone()[0]
            == 1
        )
        assert (
            db.execute("SELECT count(*) FROM tlws.evidence WHERE campaign_id=%s", (cid,)).fetchone()[0]
            == 2
        )
        assert (
            db.execute("SELECT count(*) FROM tlws.campaigns WHERE state ? 'journal'").fetchone()[0] == 0
        )
