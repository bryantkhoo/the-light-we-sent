"""Real clock and evidence, both windows, two API processes, one PostgreSQL database."""

from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import psycopg
import pytest
from fastapi.testclient import TestClient
from test_api import new, post

from journeys.api import create_app


def compose(api, wait):
    client = api.client
    path = new(client)
    revision = 0

    def choose(kind, **inputs):
        nonlocal revision
        response = post(client, path, revision, {"type": kind, **inputs})
        assert response.status_code == 200, (kind, response.text)
        revision += 1
        assert response.json()["revision"] == revision

    for step in ["moveOn", "look", "moveOn", "look"]:
        choose(step)
    choose("reference", band=1)
    choose("moveOn")
    choose("select", id="ross-128-b")
    choose("inspect")
    choose("launch")
    choose("land")
    if "drawing" not in client.get(path).json()["keepsakes"]:
        choose("receive")
    choose("open")
    choose("remember", memory="sound")
    choose("adjust", dial={"period": 4, "marked": [1, 5, 9]})
    choose("calibrate", result="candidate")
    choose("tune", dial={"period": 2.47, "index": 118, "anchors": [0, 1]})
    choose("kepler", candidate=True)
    choose("look")
    marks = {"0": "match", "1": "mismatch", "2": "match"}
    choose("compare", comparison={"selected": 2, "ref": "water", "marks": marks})
    # The unsupported water reading fails without taking a turn.
    assert post(client, path, revision, {"type": "record", "finding": "pair"}).status_code == 422
    choose("record", finding="shared")
    choose("moveOn")
    choose("decide", wait=wait)
    if wait:
        marks["0"] = "mismatch"
        choose("compare", comparison={"marks": marks})
        choose("record", finding="uncertain")
        choose("moveOn")
        choose("back")
        choose("record", finding="faded")
        choose("moveOn")
    choose("edit", draft={"picture": True})
    assert post(client, path, revision, {"type": "edit", "draft": {"picture": "yes"}}).status_code == 422
    state = client.get(path).json()
    assert state["stage"] == "compose" and state["revision"] == revision
    assert "reply" not in state and "report" not in state
    return path, state


@pytest.mark.parametrize("wait", [False, True])
def test_full_route_and_revision_race(api, wait):
    path, draft = compose(api, wait)
    rev = draft["revision"]
    client = api.client
    with TestClient(create_app(api.postgres.player, api.tokens.get)) as other_device:
        other_device.headers["Authorization"] = client.headers["Authorization"]
        assert other_device.get(path).json() == draft
        keys = [str(uuid4()), str(uuid4())]

        def send(pair):
            device, key = pair
            return post(device, path, rev, {"type": "send"}, key)

        with ThreadPoolExecutor(2) as workers:
            responses = list(workers.map(send, zip([client, other_device], keys, strict=True)))
        assert sorted(r.status_code for r in responses) == [200, 409]
        winner = next(r.json() for r in responses if r.status_code == 200)
        assert winner["revision"] == rev + 1 and winner["stage"] == "transit"
        state = other_device.get(path).json()
        assert "reply" not in state
        sent = state["report"]
        assert sent["recorded"] == draft["observations"][0]["year"] + (8 if wait else 0)
        assert sent["reaches"] == pytest.approx(sent["recorded"] + state["target"]["ly"])
        assert sent["finding"] == ("faded" if wait else "shared")
        assert sent["image"]["kind"] == "reconstruction"
        assert sent["attachments"] == [item["id"] for item in state["observations"]]
        assert post(other_device, path, rev + 1, {"type": "advance"}).status_code == 200
        # A device with a lost response retries the same send after Earth has already answered.
        assert send((client, winner["action_id"])).json() == winner
        after = client.get(path).json()
        assert after["reply"]["recorded"] == sent["reaches"]
        assert after["reply"]["reaches"] == pytest.approx(sent["reaches"] + state["target"]["ly"])
        assert after["reply"]["attachment"] == "sound"
        assert post(client, path, rev + 2, {"type": "close"}).json()["stage"] == "atlas"
        assert other_device.get(path).json()["keepsakes"] == ["drawing", "reply-sound"]
        with psycopg.connect(api.postgres.admin) as db:
            received = db.execute(
                "SELECT count(*) FROM tlws.letters WHERE campaign_id=%s AND signal='bulletin'",
                (draft["id"],),
            ).fetchone()[0]
        # At Ross 128 b, a fast reply reaches Lumen before the bulletin does.
        assert received == int(wait)
        if not wait:
            arrived = post(client, path, rev + 3, {"type": "nextSignal"})
            assert arrived.json()["year"] == pytest.approx(2276 + draft["target"]["ly"])
        latest = other_device.get(path).json()
        assert post(client, path, latest["revision"], {"type": "nextSignal"}).status_code == 422
    with psycopg.connect(api.postgres.admin) as db:
        findings = db.execute(
            "SELECT observation->>'finding' FROM tlws.evidence WHERE campaign_id=%s ORDER BY revision",
            (draft["id"],),
        ).fetchall()
        assert [f[0] for f in findings] == (["shared", "uncertain", "faded"] if wait else ["shared"])
        letters = db.execute(
            "SELECT signal FROM tlws.letters WHERE campaign_id=%s ORDER BY signal", (draft["id"],)
        ).fetchall()
        assert [r[0] for r in letters] == ["bulletin", "drawing", "reply", "report"]
        assert db.execute(
            "SELECT count(*) FROM tlws.actions WHERE campaign_id=%s AND command->>'type'='send'",
            (draft["id"],),
        ).fetchone() == (1,)


def test_interrupted_mail_transaction(api):
    path, draft = compose(api, False)
    # Abort after the campaign and receipt writes, just as the letter itself would be inserted.
    with psycopg.connect(api.postgres.admin) as db:
        db.execute("""
            CREATE FUNCTION tlws.test_interruption() RETURNS trigger
            LANGUAGE plpgsql AS $$ BEGIN
                RAISE EXCEPTION 'Local fixture stopped the insert';
            END $$""")
        db.execute("""
            CREATE TRIGGER interrupted BEFORE INSERT ON tlws.letters
            FOR EACH ROW WHEN (NEW.signal = 'report') EXECUTE FUNCTION tlws.test_interruption()""")
    key = str(uuid4())

    def send():
        return post(api.client, path, draft["revision"], {"type": "send"}, key)

    assert send().status_code == 503
    assert api.client.get(path).json() == draft
    with psycopg.connect(api.postgres.admin) as db:
        assert db.execute("SELECT count(*) FROM tlws.actions WHERE action_id=%s", (key,)).fetchone() == (
            0,
        )
        assert db.execute(
            "SELECT count(*) FROM tlws.letters WHERE campaign_id=%s AND signal='report'", (draft["id"],)
        ).fetchone() == (0,)
        db.execute("DROP TRIGGER interrupted ON tlws.letters")
    response = send()
    assert response.status_code == 200
    assert send().json() == response.json()
