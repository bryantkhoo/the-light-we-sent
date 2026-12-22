"""Small, reviewed data contracts shared by the command line and job tasks."""

import hashlib
import json
import re
from datetime import UTC, datetime
from pathlib import Path

SPEC = json.loads(Path(__file__).with_name("flight.json").read_bytes())
RECIPE = "first-light/1"
NASA = "pscomppars"
GAIA = "gaia-dr3"
KEPLER = "kepler-q0"
FLIGHT = {s["id"]: s for s in SPEC["sources"]}
TARGETS = {p["nasaId"]: p for p in SPEC["targets"]}
FIELDS = SPEC["units"]
NASA_KEYS = [
    "objectid",
    "pl_name",
    "hostname",
    "hostid",
    "gaia_dr3_id",
    "pl_bmassprov",
    "discoverymethod",
]
NASA_FIELDS = NASA_KEYS + [
    field + suffix for field in FIELDS for suffix in ("", "err1", "err2", "lim", "_reflink")
]
GAIA_FIELDS = SPEC["reader"]["starColumns"]
# More than one named program may use identical underlying products.
TESS = {"tess-lhs3844": 25155310, "tess-pi-men": 261136679}
MAX_BYTES = 160 * 1024 * 1024


def utc():
    return datetime.now(UTC).isoformat(timespec="microseconds")


def contents(value) -> bytes:
    return json.dumps(
        value, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(",", ":")
    ).encode()


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def checksum(file: Path) -> str:
    with file.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def slug(value: str) -> str:
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,79}", value):
        raise ValueError("Invalid identifier")
    return value


def products(program):
    if program not in ("flight", "survey"):
        raise ValueError("Expected flight or survey")
    plans = {
        k: {a: b for a, b in v.items() if a not in {"retrievedUTC", "sourceSha256"}}
        for k, v in FLIGHT.items()
    }
    if program == "survey":
        plans[NASA]["query"] = "select * from pscomppars order by pl_name"
        for source, tic in TESS.items():
            code = f"{tic:016d}"
            product = f"tess2018206045859-s0001-{code}-0120-s_lc.fits"
            folders = "/".join(code[i : i + 4] for i in range(0, 16, 4))
            plans[source] = {
                "id": source,
                "query": product,
                "table": f"TIC {tic} · TESS S1 · DR42",
                "endpoint": f"https://archive.stsci.edu/missions/tess/tid/s0001/{folders}/{product}",
                "credit": "NASA TESS · MAST/STScI · PDCSAP two-minute light curve",
                "terms": plans[KEPLER]["terms"],
            }
    return plans


def filename(plan):
    return plan["id"] + ".csv" if plan["id"] in (NASA, GAIA) else plan["query"]
