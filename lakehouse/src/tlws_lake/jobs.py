"""Databricks job entry points. The transform identity never opens the intake volume."""

import argparse
import json
import re
from pathlib import Path

from pyspark.sql import SparkSession
from pyspark.sql import functions as F

from . import bronze, experiment, pipeline, release
from .config import checksum, products
from .landing import Snapshot, collect
from .store import Tables, encoded

BATCHES = "bronze.batches"
BATCH_SCHEMA = "batch string, program string, checked string, snapshot string, files string"


def workspace(catalog, target, spark):
    if target not in ("dev", "demo") or catalog != f"ark_{target}":
        raise ValueError("Check the target and isolated catalog")
    return Tables(spark, Path("/Volumes") / catalog / "intake" / "archives", catalog)


def record(db, batch, snap):
    row = (batch, snap.program, snap.checked, snap.id, encoded(snap.files))
    db.once(BATCHES, ["batch"], db.spark.createDataFrame([row], BATCH_SCHEMA))


def lookup(db, batch, program):
    products(program)
    if not re.fullmatch("[1-9][0-9]{0,19}", batch):
        raise ValueError("A parent job run ID is required")
    if not db.exists(BATCHES):
        return None
    rows = db.read(BATCHES).where(F.col("batch") == batch).take(2)
    if not rows:
        return None
    if len(rows) != 1 or rows[0].program != program:
        raise ValueError("Batch belongs to a different program or has duplicate receipts")
    row = rows[0]
    snap = Snapshot(db.root, program, json.loads(row.files), row.checked).check_receipts()
    if row.snapshot != snap.id:
        raise ValueError("Batch snapshot mismatch")
    return snap


def inventory(files):
    return files.select(
        F.regexp_extract("path", "/landing/([^/]+)/[0-9a-f]{64}/[^/]+$", 1).alias("source"),
        F.regexp_extract("path", "/([0-9a-f]{64})/[^/]+$", 1).alias("declared"),
        F.sha2("content", 256).alias("sha256"),
        F.col("length").alias("bytes"),
        F.col("path"),
    )


def discover(db):
    """Auto Loader consumes all complete file objects. Checkpoint and Delta commit log survive retries."""
    source = (
        db.spark.readStream.format("cloudFiles")
        .option("cloudFiles.format", "binaryFile")
        .option("cloudFiles.schemaLocation", str(db.root.parent / "checkpoints" / "schema-v1"))
        .option("cloudFiles.useIncrementalListing", "false")
        .option("recursiveFileLookup", "true")
        .option("cloudFiles.maxFilesPerTrigger", 8)
        .load(str(db.root / "landing"))
    )
    checkpoint = db.root.parent / "checkpoints" / "arrivals-v1"
    query = (
        inventory(source)
        .writeStream.format("delta")
        .option("checkpointLocation", str(checkpoint))
        .trigger(availableNow=True)
        .toTable(db.address("bronze.arrivals"))
    )
    query.awaitTermination()


def require_inventory(db, snap, table):
    selected = db.read(table).where(F.col("declared").isin([r["sha256"] for r in snap.files.values()]))
    fields = ["source", "declared", "sha256", "bytes"]
    rows = selected.select(*fields).take(len(snap.files) + 1)
    actual = {tuple(r) for r in rows}
    expected = {(k, f["sha256"], f["sha256"], f["bytes"]) for k, f in snap.files.items()}
    if actual != expected or len(rows) != len(expected):
        raise ValueError(f"Missing, corrupt or duplicated files in {table}")


def intake(db, batch, program):
    snap = lookup(db, batch, program)
    if snap is None:
        snap = collect(db.root, program)
        record(db, batch, snap)
        if lookup(db, batch, program) != snap:
            raise ValueError("The parent run already selected another snapshot")
    snap.verify()
    discover(db)
    require_inventory(db, snap, "bronze.arrivals")
    bronze.ingest(db, snap)
    return snap


def train(db, snap, versions, experiment_id):
    from mlflow.tracking import MlflowClient

    if snap.program != "survey":
        raise ValueError("Only run model comparisons against the survey")
    client = MlflowClient()
    code = checksum(Path(experiment.__file__))
    version = versions["gold.planet_profiles"]
    prior = client.search_runs(
        [experiment_id],
        f"tags.snapshot = '{snap.id}' AND tags.code_sha256 = '{code}' "
        f"AND params.delta_version = '{version}' AND attributes.status = 'FINISHED'",
        max_results=1,
    )
    if prior:
        return {"run": prior[0].info.run_id, "reused": True}
    profiles = db.read("gold.planet_profiles", snap.id, version=version).select(*experiment.COLUMNS)
    rows = [r.asDict(recursive=True) for r in profiles.collect()]
    return experiment.track(rows, snap, version, client, experiment_id)


def process(db, step, batch, program, train_models=False, experiment_id=None):
    if step == "intake":
        return {"snapshot": intake(db, batch, program).id}
    snap = lookup(db, batch, program)
    if not snap:
        raise ValueError("No intake for this run")
    require_inventory(db, snap, "quality.checked_files")
    if step == "transform":
        return {"snapshot": snap.id, **pipeline.transform(db, snap)}
    build = pipeline.existing(db, snap)
    if step != "prepare" or not build:
        raise ValueError("Complete the transformation before preparing the release")
    if program == "flight":
        if train_models:
            raise ValueError("Training requires a survey")
        release.package(db, snap, build["versions"])
        return {"snapshot": snap.id, "package": "ready for review"}
    if train_models:
        return {"snapshot": snap.id, **train(db, snap, build["versions"], experiment_id)}
    return {"snapshot": snap.id, "package": "research only"}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("step", choices=["intake", "transform", "prepare"])
    parser.add_argument("--catalog", required=True)
    parser.add_argument("--target", choices=["dev", "demo"], required=True)
    parser.add_argument("--batch", required=True)
    parser.add_argument("--program", choices=["flight", "survey"], required=True)
    parser.add_argument("--train", choices=["yes", "no"], default="no")
    parser.add_argument("--experiment")
    args = parser.parse_args()
    db = workspace(args.catalog, args.target, SparkSession.builder.getOrCreate())
    if args.train == "yes" and (args.program != "survey" or not args.experiment):
        parser.error("Select survey and a research experiment for training")
    result = process(db, args.step, args.batch, args.program, args.train == "yes", args.experiment)
    print(encoded(result))
