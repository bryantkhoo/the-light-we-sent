"""Synthetic end-to-end acceptance test. The game release is separately rebuilt from actual archives."""

import pytest
from fixtures import fake_files, snapshot, write_csv

from tlws_lake.config import NASA_FIELDS
from tlws_lake.pipeline import build
from tlws_lake.publish import Local, publish
from tlws_lake.store import session


@pytest.mark.spark
def test_delta_missions_replay_correction_and_quarantine(tmp_path):
    inputs = tmp_path / "inputs"
    root = tmp_path / "lake"
    nasa = fake_files(inputs)
    snap = snapshot(root, inputs)
    with session(root) as db:
        report = build(db, snap)
        assert report["counts"]["planets"] == 4
        assert report["counts"]["stars"] == 4
        assert report["counts"]["positions"] == 3
        assert report["counts"]["missions"] == 3
        assert report["counts"]["samples"] == 870
        assert report["counts"]["accepted"] == 862
        assert build(db, snap)["reused"]
        for table, v in report["versions"].items():
            assert db.version(table) == v
        assert db.read("bronze.source_files").count() == 5
        assert db.read("silver.observation_history").count() == 40
        assert db.read("silver.observation_history").where("status='unknown'").count() == 1
        reasons = {r.reason for r in db.read("silver.rejected_observations").collect()}
        assert {"invalid physical value", "ambiguous identity", "ambiguous Gaia ID"} <= reasons
        profile = db.read("gold.planet_profiles", snap.id)
        assert profile.where("planet_id='nea:3'").first().mass_earth is None
        assert profile.where("route='near'").first().gravity_earth == 0.5
        assert not profile.where("surface_water!='unknown'").count()
        light = db.read("silver.light_curves", snap.id).where("source='tess-pi-men'").first()
        assert light.gaps == 2 and light.points[4].relative_flux is None
        assert light.points[6].relative_flux == 0
        assert light.points[5].valid is False
        with pytest.raises(ValueError, match="research"):
            publish(db, snap, report["versions"], Local(root / "serving"))
        nasa[1]["pl_orbper"] = 5.5
        write_csv(inputs / "pscomppars.csv", NASA_FIELDS, nasa)
        corrected = snapshot(root, inputs)
        assert corrected.id != snap.id
        new = build(db, corrected)
        assert (
            new["versions"]["silver.observation_history"]
            > report["versions"]["silver.observation_history"]
        )
        assert db.read("bronze.source_files").count() == 6
        revisions = db.read("silver.observation_history")
        assert revisions.count() == 41 and revisions.where("valid_to is null").count() == 40
        history = revisions.where("evidence_id='ross-128-b:pl_orbper'").orderBy("valid_from").collect()
        assert [row.value for row in history] == [5.0, 5.5]
        assert history[0].valid_to == history[1].valid_from and history[1].valid_to is None
        assert (
            db.read(
                "silver.observation_history", version=report["versions"]["silver.observation_history"]
            ).count()
            == 40
        )
        changes = (
            db.spark.read.format("delta")
            .option("readChangeFeed", "true")
            .option("startingVersion", report["versions"]["silver.observation_history"] + 1)
            .load(db.address("silver.observation_history"))
        )
        assert sorted(r._change_type for r in changes.collect()) == [
            "insert",
            "update_postimage",
            "update_preimage",
        ]
        assert build(db, corrected)["reused"] and build(db, snap)["reused"]
        assert db.read("silver.observation_history").count() == 41
