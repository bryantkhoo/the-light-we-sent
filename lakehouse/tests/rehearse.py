"""Optional integration with two real snapshots. Only write inside pytest's temporary directory."""

import os
import shutil
from pathlib import Path

import pytest
from test_jobs import inventory_view

from tlws_lake import jobs, release
from tlws_lake.config import SPEC
from tlws_lake.landing import Snapshot
from tlws_lake.publish import Conflict, read_pointer
from tlws_lake.store import session


@pytest.mark.spark
def test_rehearse_real_releases(tmp_path, azurite, monkeypatch):
    from mlflow.tracking import MlflowClient

    # Keep the real raw files read-only. The temporary warehouse has no landing volume.
    source = Path(os.environ["TLWS_LAKE"]).resolve(strict=True)
    flight = Snapshot.read(source, os.environ["TLWS_FLIGHT"])
    survey = Snapshot.read(source, os.environ["TLWS_SURVEY"])
    assert (flight.program, survey.program) == ("flight", "survey")
    root = tmp_path / "job"
    shutil.copytree(source / "delta", root / "delta")
    with session(root) as db:
        products = (
            db.spark.read.format("binaryFile")
            .option("recursiveFileLookup", "true")
            .load(str(source / "landing"))
        )
        db.insert("bronze.arrivals", jobs.inventory(products))
        checked, failed = inventory_view(db)
        assert failed.isEmpty()
        db.insert("quality.checked_files", checked)
        for batch, snap in [("123", flight), ("124", survey)]:
            jobs.record(db, batch, snap)
            result = jobs.process(db, "transform", batch, snap.program)
            assert result["reused"] and result["snapshot"] == snap.id
            print(snap.program, result["counts"])
        assert jobs.process(db, "prepare", "124", "survey")["package"] == "research only"
        assert jobs.process(db, "prepare", "123", "flight")["package"] == "ready for review"
        assert db.read(release.PACKAGES).count() == 1
        with pytest.raises(ValueError, match="unique"):
            release.publish_job(db, azurite, "stage", "research", survey.id, "")
        for prefix in ["r001", "rehearsal"]:
            release.publish_job(db, azurite, "stage", prefix, flight.id, "")
            files, _ = release.approved(db, flight.id)
            for name in SPEC["expected"]["hashes"]:
                assert files[name] == azurite.get(f"releases/{prefix}/{name}")[0]
        assert read_pointer(azurite)[0] is None
        release.publish_job(db, azurite, "promote", "r001", flight.id, "0")
        with pytest.raises(Conflict):
            release.publish_job(db, azurite, "promote", "rehearsal", flight.id, "0")
        release.publish_job(db, azurite, "promote", "rehearsal", flight.id, "1")
        release.publish_job(db, azurite, "rollback", "r001", flight.id, "2")
        current = read_pointer(azurite)[0]
        assert current["generation"] == 3 and current["release"] == "r001"
        assert db.read("publication.attempts").count() == 7
        print("Blob rollback", current)
        monkeypatch.setenv("MLFLOW_TRACKING_URI", "sqlite:///" + str(tmp_path / "research.db"))
        client = MlflowClient()
        experiment = client.create_experiment(
            "Rehearsal", artifact_location=(tmp_path / "mlflow").as_uri()
        )
        research = jobs.process(db, "prepare", "124", "survey", True, experiment)
        assert {"forest", "power_law"} == set(research["models"])
        replay = jobs.process(db, "prepare", "124", "survey", True, experiment)
        assert replay["reused"] and replay["run"] == research["run"]
        assert db.read(release.PACKAGES).count() == 1
        print("Research only", research["models"])
