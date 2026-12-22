# First Light · optional save service

The browser keeps using IndexedDB. This separate FastAPI service lets a developer rehearse the future Lakebase save path with real PostgreSQL. The game has no sign-in screen, background sync or analytics client. Running the API leaves existing browser journeys alone.

## Quick test

Use a current Node.js 24, [uv](https://docs.astral.sh/uv/) and Python 3.12. Install the game tools once from the repository root. On Linux or macOS use an unprivileged account.

```sh
npm ci
cd service
uv sync --locked --extra test
uv run --locked --extra test pytest -q
```

Tests start a disposable PostgreSQL instance with `pgserver`. It accepts connections through a Unix socket in a private temporary directory. The suite runs the migration, two player identities, two independent instances of the API and the [same clock and campaign code as the game](../scripts/save-worker.ts). The database is discarded on exit. This local package is for isolated tests. Do not expose it as a database service.

### Try a letter in flight

Start `uv run --locked --extra test python demo.py` from `service/`. The demo listens only on `127.0.0.1:8048` and displays a temporary token in that terminal. Never use a real token here. In another Bash terminal in `service/`, run the following. It reads the synthetic Meridian save, asks the engine to advance to the reply and replays the same request. Both responses should have the same revision.

```bash
read -rs -p 'Paste the temporary token: ' LOCAL_TOKEN
export LOCAL_TOKEN
python3 - <<'PY'
import json, os, urllib.request, uuid
from pathlib import Path

def call(path, data=None):
    body = json.dumps(data).encode() if data else None
    headers = {"Authorization": "Bearer " + os.environ["LOCAL_TOKEN"], "Content-Type": "application/json"}
    request = urllib.request.Request("http://127.0.0.1:8048/v1/campaigns" + path, body, headers)
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.load(response)

journey = json.loads(Path("../docs/examples/meridian.json").read_text())
saved = call("/import", {"request_id": str(uuid.uuid4()), "state": journey})
path = "/" + saved["campaign_id"]
print(call(path)["report"]["reaches"])  # 2280
choice = {"action_id": str(uuid.uuid4()), "expected_revision": saved["revision"], "action": {"type": "advance"}}
receipt = call(path + "/actions", choice)
assert receipt == call(path + "/actions", choice)
print(call(path)["reply"]["reaches"])   # 2292
PY
unset LOCAL_TOKEN
```

Stop the demo with Ctrl+C. To test a personal backup, first make a separate copy on your own machine. From the repository root run `node --import tsx scripts/prepare-save.ts original.json separate-copy.json`. It checks the backup, omits the journal and its bookmarks, and refuses to overwrite an existing file. It never sends a request. An import creates a fresh journey ID, preserves the story edition, and reassigns the IDs on the sent report and reply. The API rejects a save with a journal, even an empty one.

### Optional Docker Compose database

For PostgreSQL 17, start the [disposable container](compose.yaml) instead of the embedded instance. The database listens on loopback port 55432 and uses temporary memory-backed storage. Run one suite **or** one demo per fresh database. Both set up restricted roles and will stop if those roles already exist.

```sh
export TLWS_COMPOSE_PASSWORD="$(python3 -c 'import secrets; print(secrets.token_urlsafe(40))')"
docker compose up --wait
uv run --locked --extra test pytest -q
docker compose down
unset TLWS_COMPOSE_PASSWORD
```

## API

Send a bearer token and JSON bodies no larger than 64 KiB. Use a UUID for each new request. A retry must keep the ID and the original content.

| Method and route | Body | Result |
| --- | --- | --- |
| `POST /v1/campaigns` | `request_id` | New game at launch in 2200. The server chooses a seed. |
| `POST /v1/campaigns/import` | `request_id` and a verified `state` without a journal | A separate copy, with the release and dates preserved |
| `GET /v1/campaigns` | None | Only this player’s journeys |
| `GET /v1/campaigns/{id}` | None | A replay-verified snapshot |
| `POST /v1/campaigns/{id}/actions` | `action_id`, `expected_revision`, `action` | Receipt with the committed revision, scene, year and visible report or reply IDs |

The [game’s action types](../src/engine/campaign.ts) define the controls. Clients submit choices. Only the engine can generate a letter, advance dates or attach evidence. The [worker](../scripts/save-worker.ts) checks the shape of a command and replays the resulting save before it can be committed. It does not inherit database credentials. The service rejects guide bookmarks and private notes. The server clock never advances play.

The [transaction](journeys/store.py) locks the owner’s row, looks for an earlier receipt and checks the revision. A matching retry returns its original result even if the journey has since moved on. Reusing an ID with different inputs or submitting a stale revision returns 409. Reload before deciding again. The updated snapshot, request receipt, new interpretations and newly visible signals commit together. A database interruption returns 503. Retry the **same** request ID if the outcome is uncertain.

Missing identity returns 401. An absent journey and a journey owned by someone else both return 404. An invalid action, tampered letter or impossible observation returns 422. Reads and replays never insert mail. Responses disallow caching.

## Future Lakebase review

The [migration](migrations/001_campaigns.sql) expects an existing `tlws_api` NOLOGIN group. Use a separate migration owner and runtime login with membership in that group. The migration helper reads `MIGRATION_DSN`, runs under a transaction lock and refuses a changed migration history. Runtime settings do not need this variable. Forced row-level security uses a principal set inside each transaction, derived only from the verified access token. Direct database access is trusted. Never give a player or a notebook the application role or its connection details.

The [configured app factory](journeys/api.py) requires a TLS-verified `CAMPAIGN_DSN`, a single `ENTRA_TENANT` UUID and the `API_AUDIENCE` UUID. It checks the tenant's public signing keys, issuer, audience, token dates, delegated `campaigns.play` scope and object ID. No production test bypass is present. The fixture supplies its own identity function to a different local entry point.

Before enabling remote play, test Lakebase authentication, pooling and short-lived token renewal, migration privileges, account lifecycle, database backups, deletion, throttling, client consent and recovery under service failover. Measure cold starts and request latency. The current implementation serialises commands per worker and opens a connection per request. It prioritises correctness in a small rehearsal. No cloud identities, Lakebase project, hosting or analytics export have been set up.
