"""Pass a prepared test journey through a disposable local save service."""

import json
from pathlib import Path
from sys import argv
from uuid import uuid4

from fastapi.testclient import TestClient

from demo import isolated_database
from journeys.api import create_app


def transfer(source: Path, destination: Path):
    state = json.loads(source.read_bytes())
    if "journal" in state or state.get("stage") != "transit":
        raise ValueError("Use a prepared journey with a letter in flight")
    player = uuid4()
    token = str(uuid4())
    with isolated_database() as (_, dsn):
        app = create_app(dsn, lambda value: player if value == token else None)
        with TestClient(app, headers={"Authorization": f"Bearer {token}"}) as client:
            base = "/v1/campaigns"
            identity = {"request_id": str(uuid4()), "state": state}
            copied = client.post(base + "/import", json=identity)
            copied.raise_for_status()
            receipt = copied.json()
            path = base + "/" + receipt["campaign_id"]
            if client.post(base + "/import", json=identity).json() != receipt:
                raise RuntimeError("The same import produced a second receipt")
            body = {
                "expected_revision": receipt["revision"],
                "action_id": str(uuid4()),
                "action": {"type": "advance"},
            }
            first = client.post(path + "/actions", json=body)
            first.raise_for_status()
            if first.json() != client.post(path + "/actions", json=body).json():
                raise RuntimeError("An identical advance produced a different receipt")
            result = client.get(path)
            result.raise_for_status()
            if len(client.get(base).json()) != 1:
                raise RuntimeError("The import retry duplicated the journey")
    with destination.open("xb") as export:
        export.write(result.content)


if __name__ == "__main__":
    transfer(Path(argv[1]), Path(argv[2]))
