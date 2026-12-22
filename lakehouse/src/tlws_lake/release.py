"""A release can only originate from an approved package. No publisher access to Bronze is needed."""

import json
import re
from uuid import uuid4

from .assets import VERSIONS, bundle, validate
from .config import RECIPE, SPEC, slug, utc
from .publish import Conflict, promote, provenance, read_pointer, rollback, stage
from .store import encoded

PACKAGES = "approved.packages"
COLUMNS = "snapshot string, recipe string, versions string, files map<string,binary>, prepared string"


def package(db, snap, versions):
    if snap.program != "flight":
        raise ValueError("Only the pinned flight is eligible for publication")
    files = bundle(db, snap.id, versions)
    validate(files)
    row = (snap.id, RECIPE, encoded(versions), files, utc())
    db.once(PACKAGES, ["snapshot"], db.spark.createDataFrame([row], COLUMNS))
    if approved(db, snap.id) != (files, versions):
        raise Conflict("Existing package disagrees with the pinned build")


def approved(db, snapshot):
    if not re.fullmatch("[0-9a-f]{64}", snapshot):
        raise ValueError("Specify the immutable flight snapshot ID")
    rows = db.read(PACKAGES, snapshot).take(2)
    if len(rows) != 1 or rows[0].recipe != RECIPE:
        raise ValueError("No unique package for this recipe and snapshot")
    files = {name: bytes(data) for name, data in rows[0].files.items()}
    validate(files)
    versions = json.loads(rows[0].versions)
    if set(versions) != set(VERSIONS) or any(type(v) is not int or v < 0 for v in versions.values()):
        raise ValueError("Missing or invalid Delta versions")
    return files, versions


def commit(store, action, prefix, snapshot, files, versions, generation):
    """Staging never moves a pointer. Promotions and rollbacks bind to an explicit release and generation."""
    base = f"releases/{slug(prefix)}/"
    if action == "stage":
        stage(store, prefix, files, snapshot, versions)
        return {"staged": prefix, "snapshot": snapshot}
    if action not in ("promote", "rollback"):
        raise ValueError("Use stage, promote or rollback")
    if store.get(base + "provenance.json")[0] != provenance(files, snapshot, versions):
        raise ValueError("Staged provenance does not match the selected package")
    current, etag = read_pointer(store)
    if (current["generation"] if current else 0) != generation:
        raise Conflict("Unexpected release generation")
    if action == "rollback":
        if not current or current["previous"] != prefix:
            raise Conflict("Select the exact previous release")
        return rollback(store, generation)
    return promote(store, prefix, etag)


def publish_job(db, store, action, prefix, snapshot, generation):
    if action not in ("stage", "promote", "rollback") or not re.fullmatch("[0-9a-f]{64}", snapshot):
        raise ValueError("Specify a release action and a SHA-256 snapshot")
    slug(prefix)
    if action != "stage" and not re.fullmatch("[0-9]{1,18}", generation):
        raise ValueError("Supply the generation you reviewed, or 0 for the initial promotion")
    expected = int(generation) if action != "stage" else None
    start = utc()
    status, error, result = "failed", None, {}
    try:
        files, versions = approved(db, snapshot)
        result = commit(store, action, prefix, snapshot, files, versions, expected)
        status = "success"
        return result
    except Exception as exc:
        error = type(exc).__name__
        raise
    finally:
        db.event(
            "attempts",
            dict(
                attempt=uuid4().hex,
                started=start,
                finished=utc(),
                snapshot=snapshot,
                release=prefix,
                action=action,
                expected=str(expected) if expected is not None else None,
                generation=str(result["generation"]) if "generation" in result else None,
                status=status,
                error=error,
                manifest=SPEC["expected"]["hashes"]["manifest.json"],
            ),
            schema="publication",
        )
