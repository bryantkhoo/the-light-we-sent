"""Bounded, immutable input snapshots. Nothing in this module writes a release."""

import csv
import json
import shutil
import tempfile
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from .config import (
    FLIGHT,
    GAIA,
    GAIA_FIELDS,
    MAX_BYTES,
    NASA,
    NASA_FIELDS,
    SPEC,
    checksum,
    contents,
    digest,
    filename,
    products,
    slug,
    utc,
)
from .order import restore


@dataclass(frozen=True)
class Snapshot:
    root: Path
    program: str
    files: dict[str, dict]
    checked: str

    @property
    def id(self):
        return digest(contents([self.program, {k: v["sha256"] for k, v in self.files.items()}]))

    def path(self, source):
        f = self.files[source]
        return (
            self.root
            / "landing"
            / slug(source)
            / slug(f["sha256"])
            / filename(products(self.program)[source])
        )

    def check_receipts(self):
        """Check the handoff contract without granting the transformation job access to raw files."""
        plans = products(self.program)
        if set(self.files) != set(plans):
            raise ValueError("Incomplete set of products")
        for key, file in self.files.items():
            if file["plan"] != plans[key] or not 0 < file["bytes"] <= MAX_BYTES:
                raise ValueError(f"Receipt does not match {key}")
            if self.program == "flight" and file["sha256"] != FLIGHT[key]["sourceSha256"]:
                raise ValueError(f"Cannot reconstruct r001 from changed {key}")
        return self

    def verify(self):
        self.check_receipts()
        for key, file in self.files.items():
            path = self.path(key)
            if path.stat().st_size != file["bytes"] or checksum(path) != file["sha256"]:
                raise ValueError(f"Receipt does not match {key}")
        return self

    @classmethod
    def read(cls, root, identifier):
        meta = json.loads((root / "snapshots" / f"{slug(identifier)}.json").read_bytes())
        instance = cls(root, **meta)
        if instance.id != identifier:
            raise ValueError("Snapshot identity mismatch")
        return instance.verify()


def client():
    session = requests.Session()
    retry = Retry(
        total=3,
        backoff_factor=1.0,
        status_forcelist=(429, 500, 502, 503, 504),
        allowed_methods=["GET"],
        backoff_max=24,
        retry_after_max=45,
    )
    session.mount("https://", HTTPAdapter(max_retries=retry))
    return session


def fetch(plan, path, max_bytes=MAX_BYTES):
    params = {}
    if plan["id"] in (NASA, GAIA):
        params = {"query": plan["query"], "format": "csv"}
        if plan["id"] == GAIA:
            params.update({"request": "doQuery", "lang": "ADQL", "maxrec": 50000})
    with (
        client() as session,
        session.get(
            plan["endpoint"], params=params, stream=True, timeout=(15, 160), allow_redirects=False
        ) as res,
    ):
        res.raise_for_status()
        if res.status_code != 200:
            raise ValueError(f"Expected a complete response for {plan['id']}")
        with path.open("xb") as f:
            for chunk in res.iter_content(256 * 1024):
                if f.tell() + len(chunk) > max_bytes:
                    raise ValueError("Product exceeds its download budget")
                f.write(chunk)


def census(plan, scratch):
    key = plan["id"]
    tail = "pscomppars" if key == NASA else plan["query"].split(" FROM ", 1)[1]
    query = "SELECT count(*) AS n FROM " + tail
    out = scratch / (key + ".count")
    fetch({**plan, "query": query}, out, 4096)
    with out.open(encoding="utf-8-sig", newline="") as stream:
        header, row = csv.reader(stream)
        if [s.lower() for s in header] != ["n"] or len(row) != 1 or int(row[0]) <= 0:
            raise ValueError(f"Count query failed for {key}")
        return int(row[0])


def check_csv(path, source, expected):
    required = NASA_FIELDS if source == NASA else GAIA_FIELDS
    with path.open(encoding="utf-8-sig", newline="") as stream:
        # NEA's *str presentation fields contain unescaped quotes inside HTML.
        # Match the archive converter, preserve the bytes, enforce the width on every row.
        rows = csv.reader(stream, strict=source != NASA)
        header = next(rows, [])
        missing = set(required) - set(header)
        if missing or len(header) != len(set(header)):
            raise ValueError(f"{source} schema drift or duplicate fields. Missing {sorted(missing)}")
        count = 0
        for row in rows:
            if len(row) != len(header):
                raise ValueError(f"{source} truncated at record {count + 1}")
            count += 1
        if count != expected or not count:
            raise ValueError(f"{source} incomplete. Expected {expected}, received {count}")
        return {"rows": count, "columns": len(header), "schema": digest(contents(header))}


def collect(
    root: Path, program: str, inputs: Path | None = None, counts: dict | None = None
) -> Snapshot:
    """For survey replays counts must come from an independent census, never from the file length."""
    root = root.resolve()
    plans = products(program)
    pinned = program == "flight"
    if pinned:
        counts = {NASA: len(SPEC["targets"]), GAIA: SPEC["expected"]["starCount"]}
    elif inputs and (not counts or not all(counts.get(key) for key in (NASA, GAIA))):
        raise ValueError("A survey replay requires both original survey counts")
    snapshots = root / "snapshots"
    snapshots.mkdir(parents=True, exist_ok=True)

    def obtain(plan):
        key = plan["id"]
        name = filename(plan)
        with tempfile.TemporaryDirectory() as folder:
            work = Path(folder)
            expected = None
            if key in (NASA, GAIA):
                expected = counts[key] if counts else census(plan, work)
            if inputs:
                path = inputs / name
            else:
                path = work / name
                fetch(plan, path)
            size = path.stat().st_size
            if not 0 < size <= MAX_BYTES:
                raise ValueError(f"Invalid size for {key}")
            received = sha = checksum(path)
            if pinned and sha != FLIGHT[key]["sourceSha256"]:
                path = restore(path, key, work)
                sha = checksum(path)
                size = path.stat().st_size
            validation = check_csv(path, key, expected) if expected else {}
            output = root / "landing" / key / sha / name
            output.parent.mkdir(parents=True, exist_ok=True)
            if not output.exists():
                # A partial file has no snapshot. A corrupt existing object is never silently reused.
                try:
                    with output.open("xb") as out, path.open("rb") as src:
                        shutil.copyfileobj(src, out)
                except FileExistsError:
                    pass
            return key, {
                "plan": plan,
                "sha256": sha,
                "bytes": size,
                **validation,
                "retrieved": FLIGHT[key]["retrievedUTC"] if pinned else utc(),
                "acquisition": "provided" if inputs else "archive",
                "received_sha256": received,
            }

    with ThreadPoolExecutor(max_workers=3) as workers:
        files = dict(workers.map(obtain, plans.values()))
    snap = Snapshot(root, program, files, utc()).verify()
    dest = snapshots / f"{snap.id}.json"
    try:
        with dest.open("xb") as stream:
            stream.write(contents({"program": program, "files": files, "checked": snap.checked}))
    except FileExistsError:
        pass
    return Snapshot.read(root, snap.id)
