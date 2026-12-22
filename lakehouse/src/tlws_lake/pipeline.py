"""One writer per catalog. A completed build pins Delta versions, not mutable table heads."""

import json
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

from pyspark.sql import functions as F

from .assets import VERSIONS
from .bronze import ingest
from .config import GAIA, NASA, RECIPE, SPEC, contents, digest, utc
from .gold import map_worlds, prepare_missions
from .silver import refine
from .store import encoded

BUILD_TABLE = "operations.snapshots"
RULES = digest(contents([RECIPE, SPEC]))


@contextmanager
def writer(root: Path):
    import fcntl

    root.mkdir(parents=True, exist_ok=True)
    with (root / ".build.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def existing(db, snap):
    if not db.exists(BUILD_TABLE):
        return None
    row = db.read(BUILD_TABLE, snap.id).first()
    if row:
        if row.rules != RULES:
            raise ValueError(
                "A different reader or recipe owns this snapshot. Use a separate catalog for migration."
            )
        return {"versions": json.loads(row.versions), "counts": json.loads(row.counts)}
    return None


def gate(db, snap):
    def rows(name):
        return db.read(name, snap.id)

    bad = rows("silver.rejected_observations")
    counts = {
        "rejected": bad.count(),
        "planets": rows("gold.planet_profiles").count(),
        "stars": rows("silver.stars").count(),
        "positions": rows("gold.star_map").where("level=1").count(),
        "missions": rows("gold.discovery_missions").count(),
    }
    telescopes = rows("silver.light_curves").select("source", "samples", "accepted").collect()
    counts["curves"] = len(telescopes)
    counts["samples"] = sum(r.samples for r in telescopes)
    counts["accepted"] = sum(r.accepted for r in telescopes)
    if counts["missions"] != len(SPEC["targets"]) or {r.source for r in telescopes} != set(
        snap.files
    ) - {GAIA, NASA}:
        raise ValueError("Missing missions or photometry")
    for key, metric in [(NASA, "planets"), (GAIA, "stars")]:
        rejected = bad.where(F.col("source") == key).select("source_row").distinct().count()
        if counts[metric] + rejected != snap.files[key]["rows"]:
            raise ValueError("Rows lost or multiplied in " + key)
    if snap.program == "flight" and (counts["rejected"] or counts["stars"] != counts["positions"]):
        raise ValueError("The pinned release may not drop or quarantine data")
    return counts


def finish(db, snap):
    if prior := existing(db, snap):
        return prior
    counts = gate(db, snap)
    versions = {k: db.version(k) for k in VERSIONS}
    db.event(
        "snapshots",
        dict(
            snapshot=snap.id,
            program=snap.program,
            checked=snap.checked,
            finished=utc(),
            rules=RULES,
            recipe=RECIPE,
            versions=encoded(versions),
            counts=encoded(counts),
            inputs=encoded({k: r["sha256"] for k, r in snap.files.items()}),
        ),
    )
    return {"versions": versions, "counts": counts}


def build(db, snap):
    snap.verify()
    return transform(db, snap, include_intake=True)


def transform(db, snap, *, include_intake=False):
    if prior := existing(db, snap):
        return {**prior, "reused": True}
    step = "bronze"
    try:
        if include_intake:
            ingest(db, snap)
        step = "silver"
        refine(db, snap)
        step = "geometry"
        map_worlds(db, snap)
        step = "missions"
        prepare_missions(db, snap)
        step = "checks"
        return {**finish(db, snap), "reused": False}
    except Exception as exc:
        # Never log secrets or raw source rows. The stage and attempt identify the job to repair.
        db.event(
            "failures",
            dict(
                attempt=uuid4().hex,
                snapshot=snap.id,
                stage=step,
                failed=utc(),
                error=type(exc).__name__,
            ),
        )
        raise
