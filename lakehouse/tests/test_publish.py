from concurrent.futures import ThreadPoolExecutor

import pytest

from tlws_lake.config import SPEC, contents, digest
from tlws_lake.publish import Conflict, Local, immutable, promote, read_pointer, rollback, stage, verify


@pytest.fixture
def source(monkeypatch):
    payload = b'{"data":"synthetic"}'
    manifest = contents({"id": SPEC["reader"]["id"], "sha256": {"test.json": digest(payload)}})
    files = {"test.json": payload, "manifest.json": manifest}
    monkeypatch.setitem(SPEC["expected"], "hashes", {k: digest(v) for k, v in files.items()})
    return files


def test_interruption_conflict_rollback_and_corruption(tmp_path, source):
    store = Local(tmp_path)
    stage(store, "a", source, "synthetic", {})
    first = promote(store, "a", None)
    assert first["generation"] == 1
    immutable(store, "releases/b/test.json", source["test.json"])
    with pytest.raises(ValueError, match="Missing manifest"):
        promote(store, "b", read_pointer(store)[1])
    assert read_pointer(store)[0] == first
    with pytest.raises(ValueError):
        stage(store, "b", {**source, "test.json": b"corrupt"}, "synthetic", {})
    for prefix in ["b", "c"]:
        stage(store, prefix, source, "synthetic", {})
    _, version = read_pointer(store)

    def publish(prefix):
        try:
            return promote(store, prefix, version)
        except Conflict:
            return None

    with ThreadPoolExecutor(2) as writers:
        results = list(writers.map(publish, ["b", "c"]))
    assert results.count(None) == 1
    second, _ = read_pointer(store)
    assert second["previous"] == "a"
    assert rollback(store, 2)["release"] == "a"
    with pytest.raises(Conflict):
        rollback(store, 2)
    with pytest.raises(Conflict):
        promote(store, second["release"], version)
    (tmp_path / "releases" / second["release"] / "test.json").write_bytes(b"damaged")
    with pytest.raises(ValueError, match="Broken asset"):
        rollback(store, 3)
    assert read_pointer(store)[0]["release"] == "a"
    verify(store, "a")
    with pytest.raises(Conflict):
        immutable(store, "releases/a/test.json", b"no")
    with pytest.raises(ValueError):
        verify(store, "../a")
