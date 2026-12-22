"""Publish immutable game objects, verify the whole prefix, then compare and swap the pointer."""

import json
import os
from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from .config import RECIPE, SPEC, contents, digest, slug, utc


class Conflict(Exception):
    """Another publisher updated this pointer or immutable object."""


@dataclass
class Local:
    root: Path

    def get(self, key):
        path = self.root / key
        try:
            data = path.read_bytes()
        except FileNotFoundError:
            return None, None
        return data, digest(data)

    def put(self, key, data, expected=None):
        # Local development is single-host. Open a fresh lock per transaction.
        import fcntl

        path = self.root / key
        path.parent.mkdir(parents=True, exist_ok=True)
        with (self.root / ".publish.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if expected != self.get(key)[1]:
                raise Conflict(key)
            tmp = path.parent / f".{uuid4().hex}.partial"
            try:
                with tmp.open("xb") as f:
                    f.write(data)
                    f.flush()
                    os.fsync(f.fileno())
                os.replace(tmp, path)
            finally:
                tmp.unlink(missing_ok=True)


def read_pointer(store):
    value, etag = store.get("current.json")
    return (json.loads(value) if value else None), etag


def immutable(store, key, value):
    try:
        store.put(key, value)
    except Conflict:
        if store.get(key)[0] != value:
            raise Conflict(f"Refusing to change {key}") from None


def verify(store, prefix):
    base = f"releases/{slug(prefix)}/"
    manifest = store.get(base + "manifest.json")[0]
    provenance = store.get(base + "provenance.json")[0]
    if not manifest or not provenance:
        raise ValueError("Missing manifest or provenance")
    meta = json.loads(manifest)
    release = json.loads(provenance)
    hashes = SPEC["expected"]["hashes"]
    if (
        digest(manifest) != hashes["manifest.json"]
        or release["assets"] != hashes
        or release["recipe"] != RECIPE
        or release["reader"] != meta["id"]
    ):
        raise ValueError("Unapproved release")
    for name, sha in meta["sha256"].items():
        file = store.get(base + name)[0]
        if file is None or digest(file) != sha or len(file) != release["bytes"][name]:
            raise ValueError("Broken asset " + name)
    return digest(manifest)


def promote(store, prefix, expected):
    # A monotonically increasing generation prevents an A → B → A stale update.
    current, etag = read_pointer(store)
    if expected != etag:
        raise Conflict("Stale publisher")
    checksum = verify(store, prefix)
    if current and current["release"] == prefix:
        return current
    pointer = {
        "release": prefix,
        "manifest": f"releases/{prefix}/manifest.json",
        "sha256": checksum,
        "generation": current["generation"] + 1 if current else 1,
        "previous": current["release"] if current else None,
        "updated": utc(),
    }
    store.put("current.json", contents(pointer), expected)
    return pointer


def rollback(store, expected_generation):
    current, etag = read_pointer(store)
    if not current or current["generation"] != expected_generation or not current["previous"]:
        raise Conflict("No previous release at this generation")
    return promote(store, current["previous"], etag)


def provenance(files, snapshot, versions):
    hashes = {name: digest(data) for name, data in files.items()}
    if hashes != SPEC["expected"]["hashes"]:
        raise ValueError("Unapproved assets")
    return contents(
        {
            "snapshot": snapshot,
            "versions": versions,
            "reader": SPEC["reader"]["id"],
            "recipe": RECIPE,
            "assets": hashes,
            "bytes": {k: len(v) for k, v in files.items()},
            "models": [],
        }
    )


def stage(store, prefix, files, snapshot, versions):
    base = f"releases/{slug(prefix)}/"
    metadata = provenance(files, snapshot, versions)
    for key in sorted(set(files) - {"manifest.json"}):
        immutable(store, base + key, files[key])
    immutable(store, base + "provenance.json", metadata)
    immutable(store, base + "manifest.json", files["manifest.json"])
    verify(store, prefix)


def publish(db, snap, versions, store, prefix="r001"):
    from .assets import bundle, validate
    from .store import encoded

    if snap.program != "flight":
        raise ValueError("Survey products are for research only")
    existing, etag = read_pointer(store)
    if existing and existing["release"] == prefix:
        verify(store, prefix)
        return existing
    started = utc()
    status = "failed"
    error = None
    try:
        files = bundle(db, snap.id, versions)
        validate(files)
        stage(store, prefix, files, snap.id, versions)
        result = promote(store, prefix, etag)
        status = "published"
        return result
    except Exception as exc:
        error = type(exc).__name__
        raise
    finally:
        db.event(
            "asset_releases",
            dict(
                attempt=uuid4().hex,
                started=started,
                finished=utc(),
                snapshot=snap.id,
                release=prefix,
                versions=encoded(versions),
                status=status,
                error=error,
                manifest=SPEC["expected"]["hashes"]["manifest.json"],
            ),
        )
