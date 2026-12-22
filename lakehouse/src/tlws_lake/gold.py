"""Release profiles and science checks. Story material stays separate from measurements."""

import json
import math

from pyspark.sql import functions as F
from pyspark.sql.functions import col as c

from .config import KEPLER, SPEC, TARGETS
from .silver import literals
from .store import encoded


def star_map(stars):
    # Level 0 includes the guide stars and all reviewed hosts. Level 1 is the full clean selection.
    usable = stars.where(c("distance_pc").isNotNull())
    dec, ra = F.radians("dec"), F.radians("ra")
    r = c("distance_pc") * F.cos(dec)
    hosts = [t["hostId"] for t in TARGETS.values()]
    low = (c("phot_g_mean_mag") < 6.5) | c("source_id").isin(hosts)
    levels = F.when(low, F.array(F.lit(0), F.lit(1))).otherwise(F.array(F.lit(1)))
    # 24 RA sectors by 12 declination bands. Pole and wrap are both half-open.
    tile = F.format_string(
        "%02d-%02d", F.floor(c("ra") / 15), F.least(F.lit(11), F.floor((c("dec") + 90) / 15))
    )
    return usable.select(
        "*",
        (F.cos(ra) * r).alias("x_pc"),
        (F.sin(ra) * r).alias("y_pc"),
        (F.sin(dec) * c("distance_pc")).alias("z_pc"),
        tile.alias("tile"),
        F.explode(levels).alias("level"),
    )


def profiles(planets, stars):
    p = c("properties")

    def v(k):
        return p[k]["value"]

    mass = v("pl_bmasse")
    radius = v("pl_rade")

    def point(k):
        return v(k).isNotNull() & (F.coalesce(p[k]["limit"], F.lit(0)) == 0)

    measured = c("mass_method") == "Mass"
    compute = point("pl_bmasse") & point("pl_rade") & measured
    reported = (p["pl_bmasse"]["status"] == "reported") & (p["pl_rade"]["status"] == "reported")
    giant = (mass > 100) & measured
    family = F.when(giant, "giant").when(v("pl_insol") < 1, "rift-ice").otherwise("basalt")
    ratio = 0.00465047 * v("st_rad") / v("pl_orbsmax")
    width = F.when(ratio.between(0, 1), F.degrees(2 * F.asin(ratio)))
    routes = literals({t["id"]: t["route"] for t in TARGETS.values()})
    # A catalogue name or a coordinate rounded to the same pixel is not a join.
    matches = (
        planets.where(c("host_id").isNotNull())
        .groupBy("host_id")
        .agg(F.countDistinct("host_key").alias("assignments"))
    )
    destinations = stars.where(c("level") == 1).select(
        c("source_id").alias("host_id"),
        c("distance_pc").alias("gaia_pc"),
        "tile",
        c("sha256").alias("astrometry_sha256"),
    )
    joined = planets.join(matches, "host_id", "left").join(destinations, "host_id", "left")
    resolved = (c("assignments") == 1) & c("gaia_pc").isNotNull()
    status = (
        F.when(c("host_id").isNull(), "unmatched")
        .when(c("assignments") > 1, "ambiguous")
        .when(resolved, "DR3 cross-ID")
        .otherwise("outside selection")
    )
    return joined.select(
        *[c(k) for k in planets.columns],
        status.alias("host_match"),
        F.when(resolved, c("astrometry_sha256")).alias("astrometry_sha256"),
        F.when(resolved, c("tile")).alias("tile"),
        v("sy_dist").alias("archive_pc"),
        F.when(resolved, c("gaia_pc") * SPEC["reader"]["pcToLy"]).alias("flight_ly"),
        routes[c("planet_id")].alias("route"),
        v("pl_orbper").alias("period_days"),
        v("pl_orbsmax").alias("axis_au"),
        v("pl_orbeccen").alias("eccentricity"),
        v("pl_insol").alias("insolation"),
        v("pl_eqt").alias("equilibrium_k"),
        v("st_teff").alias("star_k"),
        mass.alias("mass_earth"),
        radius.alias("radius_earth"),
        F.when(compute, mass / F.pow(radius, 2)).alias("gravity_earth"),
        F.when(compute & reported, "calculated")
        .when(compute, "estimated")
        .otherwise("unknown")
        .alias("gravity_status"),
        F.lit("g/gEarth = (M/MEarth)/(R/REarth)^2 · v1").alias("gravity_rule"),
        width.alias("star_degrees"),
        family.alias("material"),
        F.lit("reconstruction").alias("surface"),
        F.lit("unknown").alias("surface_water"),
    )


def calibration(row):
    """An independent replay of the Kepler lesson. Never ascribe a training dip to a destination."""
    h = json.loads(row.header)
    groups = []
    for s in row.points:
        if s.relative_flux is None or s.relative_flux >= 0.995:
            continue
        if not groups or s.time_days - groups[-1][-1].time_days > 2.1 * h["dt"]:
            groups.append([])
        groups[-1].append(s)
    times = [
        sum(s.time_days * (1 - s.relative_flux) for s in group)
        / sum(1 - s.relative_flux for s in group)
        for group in groups
    ]
    if len(times) != SPEC["expected"]["kepler"]["dips"]:
        raise ValueError("Kepler lesson lost its four eclipses")
    period = round((times[-1] - times[0]) / (len(times) - 1), 2)
    if period != SPEC["expected"]["kepler"]["days"] or any(
        abs((time - times[0]) / period - i) >= 0.032 for i, time in enumerate(times)
    ):
        raise ValueError("Kepler alignment is outside the reader's tolerance")
    return {
        "status": "reported",
        "source": KEPLER,
        "sha256": row.sha256,
        "days": period,
        "centres": times,
        "tolerance_phase": 0.032,
        "lesson": "calibration only",
    }


def findings(traces):
    threshold = SPEC["simulation"]["threshold"]
    out = []
    for i, values in enumerate(traces):
        a, b, _ = [None if k is None else k >= threshold for k in values]
        prior = i > 0 and (traces[i - 1][0] or 0) >= threshold
        if a and b:
            out.append("pair")
        elif prior and a is False:
            out.append("faded")
        elif prior and a and b is None:
            out.append("partial")
        elif a:
            out.append("shared")
        else:
            out.append("uncertain")
    return out


def schedule(distance, wait):
    clock = SPEC["simulation"]["clock"]
    arrival = clock["LAUNCH"] + distance / clock["CRUISE"]
    # Earth is behind Lumen on this radial path. The drawing can catch it en route.
    meet = clock["LAUNCH"] + (clock["DRAWING"] - clock["LAUNCH"]) / (1 - clock["CRUISE"])
    reception = min(meet, clock["DRAWING"] + distance)
    sent = max(arrival, reception) + (clock["WINDOW"] if wait else 0)
    return dict(sent=sent, earth=sent + distance, returned=sent + 2 * distance)


def mission_rows(selected, lesson, pinned):
    expected = SPEC["expected"]["outcomes"]
    if [p.route for p in selected] != ["near", "middle", "far"]:
        raise ValueError("Chapter needs three distinct ordered routes")
    for p, reference in zip(selected, expected, strict=True):
        t = TARGETS[p.nasa_id]
        if (
            p.name != t["name"]
            or p.host_id != t["hostId"]
            or p.host_match != "DR3 cross-ID"
            or not p.flight_ly
            or not p.period_days
            or not p.archive_pc
            or not p.method
            or p.material != t["material"]
        ):
            raise ValueError(
                f"Unreviewed identity, missing evidence or changed appearance for {p.planet_id}"
            )
        traces = SPEC["simulation"]["readings"][p.route]
        results = findings(traces)
        if results != reference["findings"]:
            raise ValueError("Simulated evidence disagrees with the engine")
        dates = [schedule(p.flight_ly, wait) for wait in (False, True)]
        for branch, plan in zip(("now", "wait"), dates, strict=True):
            if pinned and any(
                not math.isclose(v, reference[branch][k], rel_tol=0, abs_tol=1e-8)
                for k, v in plan.items()
            ):
                raise ValueError(f"Incompatible {branch} delivery dates")
        yield (
            p.planet_id,
            p.route,
            p.flight_ly,
            "simulated",
            traces,
            results,
            False,
            SPEC["simulation"]["practice"]["id"],
            "uncertain",
            encoded(lesson),
            dates[0],
            dates[1],
        )


DATES = "struct<sent:double,earth:double,returned:double>"
MISSIONS = f"""planet_id string, route string, flight_ly double, evidence string, spectra array<array<int>>,
    findings array<string>, permits_ocean_claim boolean, prerequisite string, fallback string,
    calibration string, now {DATES}, wait {DATES}"""


def map_worlds(db, snap):
    stars = star_map(db.read("silver.stars", snap.id))
    db.snapshot("gold.star_map", snap.id, stars)
    dest = profiles(db.read("silver.planets", snap.id), db.read("gold.star_map", snap.id))
    db.snapshot("gold.planet_profiles", snap.id, dest)


def prepare_missions(db, snap):
    reference = db.read("silver.light_curves", snap.id).filter(c("source") == KEPLER).first()
    if not reference:
        raise ValueError("Missing calibration product")
    selected = (
        db.read("gold.planet_profiles", snap.id)
        .where(c("route").isNotNull())
        .orderBy("flight_ly")
        .collect()
    )
    data = list(mission_rows(selected, calibration(reference), snap.program == "flight"))
    db.snapshot("gold.discovery_missions", snap.id, db.spark.createDataFrame(data, MISSIONS))
