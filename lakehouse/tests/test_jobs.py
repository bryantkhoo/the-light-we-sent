"""Local Spark executes the actual inventory projection, pipeline SELECT and release logic."""

import re
from dataclasses import replace
from pathlib import Path

import pytest
from fixtures import fake_files, snapshot
from pyspark.sql import functions as F

from tlws_lake import bronze, jobs, release
from tlws_lake.config import RECIPE, SPEC, contents, digest
from tlws_lake.publish import Conflict, Local, read_pointer
from tlws_lake.store import encoded, session


def inventory_view(db):
    # Use temporary views for the UC tables. Keep every expectation and the SELECT unchanged.
    notebook = Path(__file__).parents[1] / "databricks" / "quality.sql"
    source = notebook.read_text()
    query = source.split("\nAS\n", 1)[1].replace("${tlws.catalog}.bronze.", "")
    for name in ["source_files", "arrivals"]:
        db.read("bronze." + name).createOrReplaceTempView(name)
    df = db.spark.sql(query)
    checks = re.findall(r"EXPECT \((.*?)\) ON VIOLATION FAIL UPDATE", source)
    assert len(checks) == 3
    passed = F.expr(" AND ".join(f"({check})" for check in checks))
    return df, df.where(~F.coalesce(passed, F.lit(False)))


def test_target_binding_and_release_inputs():
    db = jobs.workspace("ark_dev", "dev", None)
    assert db.address("approved.packages") == "ark_dev.approved.packages"
    with pytest.raises(ValueError, match="target"):
        jobs.workspace("ark_dev", "demo", None)
    with pytest.raises(ValueError):
        db.address("bronze.unsafe; DROP TABLE x")
    with pytest.raises(ValueError):
        jobs.lookup(db, "not-a-run", "survey")
    with pytest.raises(ValueError):
        release.publish_job(db, None, "promote", "r001", "0" * 64, "")


@pytest.mark.spark
def test_intake_quality_gate_and_retry(tmp_path):
    folder = tmp_path / "fixtures"
    lake = tmp_path / "lake"
    fake_files(folder)
    snap = snapshot(lake, folder)
    with session(lake) as db:
        assert jobs.lookup(db, "42", "survey") is None
        jobs.record(db, "42", snap)
        jobs.record(db, "42", snap)
        assert jobs.lookup(db, "42", "survey") == snap
        with pytest.raises(ValueError, match="different program"):
            jobs.lookup(db, "42", "flight")
        with pytest.raises(ValueError, match="pinned flight"):
            release.package(db, snap, {})
        files = (
            db.spark.read.format("binaryFile")
            .option("recursiveFileLookup", "true")
            .load(str(lake / "landing"))
        )
        inventory = jobs.inventory(files)
        db.insert("bronze.arrivals", inventory)
        jobs.require_inventory(db, snap, "bronze.arrivals")
        bronze.ingest(db, snap)
        checked, failed = inventory_view(db)
        assert failed.isEmpty() and checked.count() == 5
        db.insert("quality.checked_files", checked)
        # The transformation principal can read the receipts with no raw volumes mounted.
        assert replace(snap, root=Path("/not-mounted")).check_receipts().id == snap.id
        jobs.require_inventory(db, snap, "quality.checked_files")
        with pytest.raises(ValueError, match="Complete"):
            jobs.process(db, "prepare", "42", "survey")
        db.insert("bronze.arrivals", inventory.limit(1))
        with pytest.raises(ValueError, match="duplicated"):
            jobs.require_inventory(db, snap, "bronze.arrivals")
        assert inventory_view(db)[1].count() == 1
        broken = inventory.where("source <> 'pscomppars'").withColumn(
            "bytes", F.when(F.col("source") == "gaia-dr3", 1).otherwise(F.col("bytes"))
        )
        db.insert("bronze.damaged", broken)
        with pytest.raises(ValueError, match="corrupt"):
            jobs.require_inventory(db, snap, "bronze.damaged")


@pytest.mark.spark
def test_explicit_approval_and_audited_promotion(tmp_path, monkeypatch):
    data = b'{"fixture":true}'
    header = contents({"id": SPEC["reader"]["id"], "sha256": {"stars.json": digest(data)}})
    files = {"stars.json": data, "manifest.json": header}
    monkeypatch.setitem(SPEC["expected"], "hashes", {k: digest(v) for k, v in files.items()})
    versions = {k: 5 for k in release.VERSIONS}
    snapshot_id = "1" * 64
    store = Local(tmp_path / "release")
    with session(tmp_path) as db:
        row = (snapshot_id, RECIPE, encoded(versions), files, "2026-01-01")
        db.insert(release.PACKAGES, db.spark.createDataFrame([row], release.COLUMNS))

        def action(name, prefix, gen=""):
            return release.publish_job(db, store, name, prefix, snapshot_id, gen)

        with pytest.raises(ValueError, match="unique"):
            release.publish_job(db, store, "stage", "first", "2" * 64, "")
        action("stage", "first")
        assert read_pointer(store)[0] is None
        assert action("promote", "first", "0")["generation"] == 1
        action("stage", "second")
        with pytest.raises(Conflict):
            action("promote", "second", "0")
        assert action("promote", "second", "1")["previous"] == "first"
        with pytest.raises(Conflict):
            action("rollback", "second", "2")
        assert action("rollback", "first", "2")["generation"] == 3
        (store.root / "releases/second/provenance.json").write_bytes(b"{}")
        with pytest.raises(ValueError, match="provenance"):
            action("promote", "second", "3")
        assert read_pointer(store)[0]["release"] == "first"
        log = db.read("publication.attempts")
        assert log.where("status = 'failed'").count() == 4
        assert log.where("status = 'success'").count() == 5
