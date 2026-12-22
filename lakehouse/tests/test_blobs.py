"""Exercise the real Azure SDK over loopback. There is no fallback to a real account."""

from concurrent.futures import ThreadPoolExecutor

import pytest

from tlws_lake.blobs import Blobs
from tlws_lake.config import SPEC, contents, digest
from tlws_lake.publish import Conflict, immutable, promote, read_pointer, rollback, stage


def test_blob_adapter_rejects_other_hosts():
    pytest.importorskip("azure.storage.blob")
    with pytest.raises(ValueError):
        Blobs.connect("invalid.example", None)
    with pytest.raises(ValueError):
        Blobs.connect("validaccount", None)


def test_private_release_on_azurite(azurite, monkeypatch):
    store = azurite
    payload = b'{"fixture":true}'
    manifest = contents({"id": SPEC["reader"]["id"], "sha256": {"stars.json": digest(payload)}})
    assets = {"stars.json": payload, "manifest.json": manifest}
    monkeypatch.setitem(SPEC["expected"], "hashes", {k: digest(v) for k, v in assets.items()})
    assert read_pointer(store) == (None, None)
    immutable(store, "releases/b/stars.json", payload)
    with pytest.raises(ValueError, match="Missing manifest"):
        promote(store, "b", None)
    for name in ["a", "b", "c"]:
        stage(store, name, assets, "fixture", {})
    with pytest.raises(Conflict):
        immutable(store, "releases/b/stars.json", b"changed")
    first = promote(store, "a", None)
    assert first["generation"] == 1
    _, tag = read_pointer(store)

    def race(prefix):
        try:
            return promote(store, prefix, tag)
        except Conflict:
            return None

    with ThreadPoolExecutor(2) as executor:
        results = list(executor.map(race, ["b", "c"]))
    assert results.count(None) == 1
    second, new_tag = read_pointer(store)
    assert second["generation"] == 2 and second["previous"] == "a" and tag != new_tag
    with pytest.raises(Conflict):
        store.put("current.json", b"{}", tag)
    assert rollback(store, 2)["release"] == "a"
    with pytest.raises(Conflict):
        rollback(store, 2)
    assert read_pointer(store)[0]["generation"] == 3
    headers = store.container.get_blob_client("current.json").get_blob_properties().content_settings
    assert headers.cache_control == "no-cache" and headers.content_type == "application/json"
    manifest_headers = store.container.get_blob_client("releases/a/manifest.json").get_blob_properties()
    assert "immutable" in manifest_headers.content_settings.cache_control
    # A corrupt target must never become current, including through a rollback.
    store.container.upload_blob(f"releases/{second['release']}/stars.json", b"corrupt", overwrite=True)
    with pytest.raises(ValueError, match="Broken asset"):
        rollback(store, 3)
    assert read_pointer(store)[0]["release"] == "a"
