"""The same PySpark transformations use local Delta paths or managed Unity Catalog tables."""

import os
import re
from contextlib import contextmanager
from pathlib import Path

from delta.tables import DeltaTable
from pyspark.sql import SparkSession
from pyspark.sql import functions as F

from .config import contents
from .jars import libraries


@contextmanager
def session(root: Path, catalog: str | None = None):
    if catalog:
        yield Tables(SparkSession.builder.getOrCreate(), root, catalog)
        return
    os.environ.setdefault("SPARK_LOCAL_IP", "127.0.0.1")
    jars = Path(os.environ.get("TLWS_JARS", root / "jars"))
    builder = (
        SparkSession.builder.master("local[2]")
        .appName("First Light")
        .config("spark.jars", ",".join(libraries(jars)))
        .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension")
        .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog")
        .config("spark.ui.enabled", os.environ.get("TLWS_SPARK_UI", "false"))
        .config("spark.driver.bindAddress", "127.0.0.1")
        .config("spark.driver.memory", "3g")
        .config("spark.driver.extraJavaOptions", "-XX:ActiveProcessorCount=3")
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.sql.shuffle.partitions", 2)
        .config("spark.databricks.delta.snapshotPartitions", 1)
        .config("spark.sql.warehouse.dir", (root / "warehouse").resolve().as_uri())
        .config("spark.ui.showConsoleProgress", "false")
    )
    spark = builder.getOrCreate()
    spark.sparkContext.setLogLevel("ERROR")
    try:
        yield Tables(spark, root.resolve())
    finally:
        spark.stop()


class Tables:
    """Only the job principal may write. Run one writer per catalog or local root."""

    def __init__(self, spark, root, catalog=None):
        if catalog and not re.fullmatch("[a-z][a-z0-9_]*", catalog):
            raise ValueError("Invalid catalog")
        self.spark = spark
        self.root = root
        self.catalog = catalog

    def address(self, name):
        if not re.fullmatch(
            r"(bronze|silver|gold|operations|quality|approved|publication)\.[a-z][a-z_0-9]*", name
        ):
            raise ValueError("Invalid table")
        if self.catalog:
            return self.catalog + "." + name
        return str(self.root / "delta" / Path(*name.split(".")))

    def exists(self, name):
        if self.catalog:
            return self.spark.catalog.tableExists(self.address(name))
        return DeltaTable.isDeltaTable(self.spark, self.address(name))

    def delta(self, name):
        factory = DeltaTable.forName if self.catalog else DeltaTable.forPath
        return factory(self.spark, self.address(name))

    def read(self, name, snapshot=None, version=None):
        if self.catalog and name.startswith("quality."):
            # Unity Catalog resolves the materialized view. Do not open its backing Delta files.
            return self.spark.table(self.address(name))
        reader = self.spark.read.format("delta")
        if version is not None:
            reader = reader.option("versionAsOf", int(version))
        source = reader.table(self.address(name)) if self.catalog else reader.load(self.address(name))
        return source.filter(F.col("snapshot") == snapshot) if snapshot else source

    def version(self, name):
        return int(self.delta(name).history(1).select("version").first()[0])

    def insert(self, name, df):
        # A write operation is atomic for a single table, including an empty first creation.
        writer = df.write.format("delta").mode("append").option("delta.enableChangeDataFeed", "true")
        if self.catalog:
            writer.saveAsTable(self.address(name))
        else:
            writer.save(self.address(name))

    def snapshot(self, name, identifier, df):
        # A repaired job can complete a partial build. Materialised versions are immutable.
        if self.exists(name) and not self.read(name, identifier).isEmpty():
            return
        self.insert(name, df.withColumn("snapshot", F.lit(identifier)))

    def event(self, name, data, *, schema="operations"):
        self.insert(
            schema + "." + name,
            self.spark.createDataFrame([data], ", ".join(k + " string" for k in data)),
        )

    def once(self, name, keys, df):
        if not self.exists(name):
            self.insert(name, df)
            return
        condition = " AND ".join(f"old.{field} = new.{field}" for field in keys)
        (
            self.delta(name)
            .alias("old")
            .merge(df.alias("new"), condition)
            .whenNotMatchedInsertAll()
            .execute()
        )

    def sources(self, name, snap):
        hashes = [s["sha256"] for s in snap.files.values()]
        return self.read("bronze." + name).where(F.col("sha256").isin(hashes))

    def revisions(self, incoming):
        """Compare *all* property fields including limits, errors, mass method and citations.

        The single merge updates each old interval and inserts its successor together.
        No source row => no retraction. The calling job verifies monotonic snapshot order.
        """
        name = "silver.observation_history"
        if not self.exists(name):
            self.insert(name, incoming)
            return
        previous = (
            self.read(name)
            .where(F.col("valid_to").isNull())
            .select(
                "program",
                "evidence_id",
                F.col("fingerprint").alias("last"),
                F.col("valid_from").alias("start"),
            )
        )
        changed = incoming.join(previous, ["program", "evidence_id"], "left").where(
            F.col("last").isNull() | (F.col("last") != F.col("fingerprint"))
        )
        if not changed.filter(F.col("start") >= F.col("valid_from")).isEmpty():
            raise ValueError("Out-of-order measurement snapshot")
        # Null match ID forces insert. A second row for each revision closes its predecessor.
        opened = changed.withColumn("_key", F.lit(None).cast("string"))
        staged = opened.unionByName(
            changed.where(F.col("last").isNotNull()).withColumn("_key", F.col("evidence_id"))
        )
        (
            self.delta(name)
            .alias("old")
            .merge(
                staged.alias("new"),
                "old.program = new.program AND old.evidence_id = new._key AND old.valid_to IS NULL",
            )
            .whenMatchedUpdate(set={"valid_to": "new.valid_from"})
            .whenNotMatchedInsert(values={k: f"new.{k}" for k in incoming.columns})
            .execute()
        )


def encoded(value):
    return contents(value).decode()
