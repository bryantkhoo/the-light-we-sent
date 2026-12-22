"""Normalise units, identities, revisions and time series with Spark expressions."""

from pyspark.sql import Window
from pyspark.sql import functions as F
from pyspark.sql.functions import col as c

from .config import FIELDS, GAIA_FIELDS, TARGETS


def literals(mapping):
    return F.create_map(*[F.lit(x) for item in mapping.items() for x in item])


def clean_number(text):
    return F.when(F.length(F.trim(text)) > 0, text.try_cast("double"))


def malformed(text, value):
    return (F.length(F.trim(text)) > 0) & (
        value.isNull() | (F.abs(value) >= F.lit(float("inf"))) | F.isnan(value)
    )


def map_identities(raw):
    m = c("fields")
    aliases = literals({key: t["id"] for key, t in TARGETS.items()})
    reviewed = literals({t["name"]: key for key, t in TARGETS.items()})
    gaia = F.regexp_extract(m["gaia_dr3_id"], r"^Gaia DR3 ([0-9]{1,19})$", 1)
    base = raw.select(
        "source",
        "source_row",
        "sha256",
        "fields",
        m["objectid"].alias("nasa_id"),
        m["pl_name"].alias("name"),
        m["hostid"].alias("host_key"),
        m["hostname"].alias("host"),
        F.when(gaia != "", gaia).alias("host_id"),
        m["pl_bmassprov"].alias("mass_method"),
        m["discoverymethod"].alias("method"),
    )
    # A collision in either direction makes the join unsafe. Filter it before MERGE.
    return base.withColumn(
        "planet_id", F.coalesce(aliases[c("nasa_id")], F.concat(F.lit("nea:"), c("nasa_id")))
    ).withColumn(
        "identity_issue",
        F.when(
            (c("nasa_id") == "") | (c("host_key") == "") | (c("name") == "") | (c("host") == ""),
            "missing identity",
        )
        .when(
            (F.count("*").over(Window.partitionBy("nasa_id")) > 1)
            | (F.count("*").over(Window.partitionBy("name")) > 1),
            "ambiguous identity",
        )
        .when(reviewed[c("name")] != c("nasa_id"), "alias changed"),
    )


IDENTITY = [
    "source",
    "source_row",
    "sha256",
    "planet_id",
    "nasa_id",
    "name",
    "host_key",
    "host",
    "host_id",
    "method",
    "mass_method",
]
PROPERTY = ["value", "unit", "upper", "lower", "limit", "status", "credit", "url"]


def measurements(raw):
    expanded = map_identities(raw).select("*", F.explode(literals(FIELDS)).alias("field", "unit"))

    def cell(suffix):
        return c("fields")[F.concat(c("field"), F.lit(suffix))]

    numeric = {"value": "", "upper": "err1", "lower": "err2", "limit": "lim"}
    values = expanded.select(
        "*",
        cell("_credit").alias("credit"),
        cell("_url").alias("url"),
        *(clean_number(cell(s)).alias(k) for k, s in numeric.items()),
    )
    invalid = F.lit(False)
    for k, suffix in numeric.items():
        invalid = invalid | malformed(cell(suffix), c(k))
    # NEA rounds some low insolation estimates to zero. Do not turn those into missing values.
    reason = (
        F.when(c("identity_issue").isNotNull(), c("identity_issue"))
        .when(invalid, "bad number")
        .when(
            (c("value") < 0) | ((c("value") == 0) & ~c("field").isin("pl_orbeccen", "pl_insol")),
            "invalid physical value",
        )
        .when((c("field") == "pl_orbeccen") & (c("value") >= 1), "unbound orbit")
        .when((c("upper") < 0) | (c("lower") > 0) | ~c("limit").isin(-1, 0, 1), "invalid limits")
        .when(c("value").isNotNull() & (c("credit").isNull() | c("url").isNull()), "missing reference")
    )
    calculated = c("credit") == "Calculated Value"
    status = (
        F.when(c("value").isNull(), "unknown")
        .when((c("field") == "pl_eqt") | ((c("field") == "pl_rade") & calculated), "estimated")
        .when(calculated, "calculated")
        .otherwise("reported")
    )
    return values.select(
        *IDENTITY,
        "field",
        F.concat_ws(":", c("planet_id"), c("field")).alias("evidence_id"),
        "value",
        "unit",
        "upper",
        "lower",
        "limit",
        status.alias("status"),
        "credit",
        "url",
        reason.alias("reason"),
    )


def planets(rows):
    # Do not publish a partially valid object. Inspect each bad field in rejected_observations.
    prop = F.struct(*PROPERTY)
    entries = F.collect_list(F.struct(c("field"), prop.alias("measurement")))
    return (
        rows.where(c("reason").isNull())
        .groupBy(*IDENTITY)
        .agg(F.map_from_entries(entries).alias("properties"))
        .where(F.size("properties") == len(FIELDS))
    )


def history(planets, snap):
    facts = planets.select(
        "source",
        "sha256",
        "planet_id",
        "mass_method",
        F.explode("properties").alias("field", "property"),
    ).select(
        "source",
        "sha256",
        "planet_id",
        "field",
        "property.*",
        F.when(c("field") == "pl_bmasse", c("mass_method")).alias("mass_method"),
    )
    return facts.select(
        "*",
        F.lit(snap.program).alias("program"),
        F.lit(snap.id).alias("snapshot"),
        F.concat_ws(":", c("planet_id"), c("field")).alias("evidence_id"),
        F.lit(snap.checked).cast("timestamp").alias("valid_from"),
        F.lit(None).cast("timestamp").alias("valid_to"),
        F.sha2(F.to_json(F.struct(*PROPERTY, "mass_method")), 256).alias("fingerprint"),
    )


def stars(raw):
    values = raw.select(
        "*",
        c("fields")["source_id"].alias("source_id"),
        *(clean_number(c("fields")[k]).alias(k) for k in GAIA_FIELDS[1:]),
    )
    invalid = F.lit(False)
    for k in GAIA_FIELDS[1:]:
        invalid = invalid | malformed(c("fields")[k], c(k))
        if k != "bp_rp":
            invalid = invalid | c(k).isNull()
    error = c("parallax_error")
    p = c("parallax")
    reason = (
        F.when(~c("source_id").rlike("^[1-9][0-9]{0,18}$"), "invalid Gaia identifier")
        .when(F.count("*").over(Window.partitionBy("source_id")) > 1, "ambiguous Gaia ID")
        .when(invalid, "bad astrometry")
        .when(
            (c("ra") < 0) | (c("ra") >= 360) | (F.abs(c("dec")) > 90) | (error <= 0),
            "invalid astrometry",
        )
    )
    # Retain even negative values in Silver. Inversion is restricted to the approved selection.
    usable = (p > 5) & (p > 20 * error)
    return values.select(
        "source",
        "source_row",
        "sha256",
        *GAIA_FIELDS,
        reason.alias("reason"),
        F.lit("ICRS J2016.0").alias("epoch"),
        F.when(usable, 1000 / p).alias("distance_pc"),
        F.when(usable, "inverse high-SNR parallax").alias("estimator"),
    )


def rejected(properties, stars):
    def reject(rows, identity, field):
        return rows.where(c("reason").isNotNull()).select(
            "source",
            "source_row",
            "sha256",
            c(identity).alias("identity"),
            field.alias("field"),
            "reason",
        )

    return reject(properties, "planet_id", c("field")).unionByName(
        reject(stars, "source_id", F.lit("astrometry"))
    )


def time_series(cadences, receipts):
    # A missing time stays attached to the original cadence. No resampling or interpolation.
    accepted = (
        c("time_days").isNotNull()
        & (c("quality_bits") == 0)
        & c("flux").isNotNull()
        & c("error").isNotNull()
        & (c("error") >= 0)
    )
    parts = Window.partitionBy("source", "sha256")
    order = parts.orderBy("cadence")
    annotated = (
        cadences.withColumn("valid", accepted)
        .withColumn("centre", F.median(F.when(c("valid"), c("flux"))).over(parts))
        .withColumn("skipped", F.coalesce(c("cadence") - F.lag("cadence").over(order) - 1, F.lit(0)))
        .withColumn(
            "backwards",
            F.coalesce(
                c("time_days")
                <= F.max("time_days").over(order.rowsBetween(Window.unboundedPreceding, -1)),
                F.lit(False),
            ),
        )
    )
    normal = F.when(c("valid") & (c("centre") > 0), c("flux") / c("centre"))
    err = F.when(c("valid") & (c("centre") > 0), c("error") / c("centre"))
    point = F.struct(
        "cadence",
        "source_row",
        "time_days",
        "flux",
        "error",
        "quality_bits",
        "valid",
        "skipped",
        normal.alias("relative_flux"),
        err.alias("relative_error"),
    )
    summary = annotated.groupBy("source", "sha256").agg(
        F.first("centre").alias("median_flux"),
        F.count("*").alias("samples"),
        F.sum(c("valid").cast("int")).alias("accepted"),
        F.sum("skipped").alias("gaps"),
        F.max("backwards").alias("backwards"),
        F.sort_array(F.collect_list(point)).alias("points"),
    )
    meta = receipts.select("source", "sha256", "header", "endpoint", c("query").alias("product"))
    return summary.join(meta, ["source", "sha256"]).withColumn(
        "mask", F.lit("zero bits, finite time + flux, nonnegative error")
    )


def refine(db, snap):
    props = measurements(db.sources("nasa_exoplanets", snap)).cache()
    sky = stars(db.sources("gaia", snap)).cache()
    try:
        db.snapshot("silver.rejected_observations", snap.id, rejected(props, sky))
        db.snapshot("silver.planets", snap.id, planets(props))
        db.snapshot("silver.stars", snap.id, sky.where(c("reason").isNull()).drop("reason"))
    finally:
        props.unpersist()
        sky.unpersist()
    curves = time_series(db.sources("cadences", snap), db.sources("source_files", snap))
    db.snapshot("silver.light_curves", snap.id, curves)
    stored = db.read("silver.light_curves", snap.id)
    if not stored.filter("backwards OR median_flux IS NULL OR median_flux<=0 OR accepted=0").isEmpty():
        raise ValueError("Invalid time sequence or no positive photometry reference")
    db.revisions(history(db.read("silver.planets", snap.id), snap))
