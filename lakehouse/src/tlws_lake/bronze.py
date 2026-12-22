"""Keep provenance and original scientific fields. One input digest can serve many snapshots."""

import json

from pyspark.sql import functions as F

from .config import GAIA, NASA
from .extract import csv_rows, photometry

CSV_SCHEMA = "source_row int, fields map<string,string>"
FITS_SCHEMA = (
    "source_row int, cadence long, time_days double, flux double, error double, quality_bits long"
)
SOURCES = """source string, sha256 string, uri string, retrieved string, bytes long,
    records long, schema_hash string, endpoint string, query string, label string, credit string,
    terms string, doi string, header string, acquisition string"""


def ingest(db, snap):
    files = "bronze.source_files"
    seen = set()
    if db.exists(files):
        seen = {
            (r.source, r.sha256)
            for r in db.sources("source_files", snap).select("source", "sha256").collect()
        }
    for key, receipt in sorted(snap.files.items()):
        sha = receipt["sha256"]
        if (key, sha) in seen:
            continue
        plan = receipt["plan"]
        header = {}
        if key in (NASA, GAIA):
            name = "nasa_exoplanets" if key == NASA else "gaia"
            df = db.spark.createDataFrame(csv_rows(snap, key), CSV_SCHEMA)
            count = receipt["rows"]
        else:
            name = "cadences"
            header, data = photometry(snap.path(key), key)
            df = db.spark.createDataFrame(data, FITS_SCHEMA)
            count = len(data)
        df = df.withColumn("sha256", F.lit(sha)).withColumn("source", F.lit(key))
        table = "bronze." + name
        if (
            not db.exists(table)
            or db.read(table).filter((F.col("sha256") == sha) & (F.col("source") == key)).isEmpty()
        ):
            db.insert(table, df)
        # Publish the receipt only after the physical product is durable.
        row = (
            key,
            sha,
            str(snap.path(key).relative_to(snap.root)),
            receipt["retrieved"],
            receipt["bytes"],
            count,
            receipt.get("schema"),
            plan["endpoint"],
            plan["query"],
            plan["table"],
            plan["credit"],
            plan["terms"],
            plan.get("doi"),
            json.dumps(header, allow_nan=False),
            receipt["acquisition"],
        )
        db.insert(files, db.spark.createDataFrame([row], SOURCES))
        print(f"  Bronze {key} · {count:,} records", flush=True)
