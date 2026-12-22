"""The r001 writer consumes Gold, cleaned photometry and source receipts.

Never reads the game output directory. The independent runtime contract supplies
reviewed IDs, formatting conventions and hashes to compare after serialization.
"""

import base64
import json
import math
import struct

from .config import FIELDS, KEPLER, SPEC, digest
from .silver import PROPERTY

GOLD = ["gold.planet_profiles", "gold.star_map", "gold.discovery_missions"]
VERSIONS = [
    *GOLD,
    "bronze.source_files",
    "silver.planets",
    "silver.stars",
    "silver.light_curves",
    "silver.observation_history",
    "silver.rejected_observations",
]


def asset(value, compact=False):
    out = json.dumps(
        value,
        allow_nan=False,
        ensure_ascii=compact,
        indent=None if compact else 2,
        separators=(",", ":") if compact else None,
    )
    return (out + "\n").encode()


def planet(p):
    def evidence(field):
        a = p.properties[field]
        return {"id": p.planet_id + ":" + field, **{k: a[k] for k in PROPERTY}}

    return {
        "id": p.planet_id,
        "name": p.name,
        "host": p.host,
        "hostId": p.host_id,
        "nasaId": p.nasa_id,
        "route": p.route,
        "material": p.material,
        "method": p.method,
        "massMethod": p.mass_method,
        "properties": {f: evidence(f) for f in FIELDS},
    }


def star_bytes(star):
    return struct.pack(
        "<Qdddfff",
        int(star.source_id),
        star.ra,
        star.dec,
        star.parallax,
        star.parallax_error,
        star.phot_g_mean_mag,
        math.nan if star.bp_rp is None else star.bp_rp,
    )


def original_source(receipt, reference):
    reconstructed = dict(
        id=receipt.source,
        table=receipt.label,
        endpoint=receipt.endpoint,
        query=receipt.query,
        retrievedUTC=receipt.retrieved,
        sourceSha256=receipt.sha256,
    )
    if receipt.doi:
        reconstructed["doi"] = receipt.doi
    reconstructed.update(credit=receipt.credit, terms=receipt.terms)
    if "parser" in reference:
        reconstructed["parser"] = reference["parser"]
    if reconstructed != reference:
        raise ValueError("Unreviewed provenance for " + receipt.source)
    return reconstructed


def bundle(db, snapshot, versions):
    def rows(name):
        return db.read(name, snapshot, version=versions[name])

    planets = rows("gold.planet_profiles").orderBy("archive_pc").collect()
    stars = rows("gold.star_map").filter("level=1").orderBy("source_id").collect()
    missions = rows("gold.discovery_missions").collect()
    if (
        len(planets) != 3
        or len(missions) != 3
        or len(stars) != SPEC["expected"]["starCount"]
        or {m.planet_id for m in missions} != {p.planet_id for p in planets}
        or any(m.evidence != "simulated" or m.permits_ocean_claim for m in missions)
        or not rows("silver.rejected_observations").isEmpty()
    ):
        raise ValueError("Unsafe coverage or missing puzzle references")
    curve = rows("silver.light_curves").filter(f"source='{KEPLER}'").first()
    if not curve or any(json.loads(m.calibration)["sha256"] != curve.sha256 for m in missions):
        raise ValueError("Invalid calibration link")
    header = json.loads(curve.header)
    columns = header.pop("columns")
    samples = sorted(curve.points, key=lambda p: p.source_row)
    kepler = {
        **header,
        "product": curve.product,
        "url": curve.endpoint,
        "columns": columns,
        "samples": [[s.time_days, s.flux, s.error, s.quality_bits] for s in samples],
    }
    chunks = [
        base64.b64encode(b"".join(map(star_bytes, stars[i : i + 90]))).decode("ascii")
        for i in range(0, len(stars), 90)
    ]
    files = {
        "stars.json": asset({"format": "gaia-le44", "chunks": chunks}),
        "planets.json": asset([planet(p) for p in planets]),
        "kepler.json": asset(kepler, True),
    }
    keys = {planets[0].sha256, stars[0].sha256, curve.sha256}
    receipts = {
        r.source: r
        for r in db.read("bronze.source_files", version=versions["bronze.source_files"]).collect()
        if r.sha256 in keys
    }
    sources = [original_source(receipts[s["id"]], s) for s in SPEC["sources"]]
    files["manifest.json"] = asset(
        {
            **SPEC["reader"],
            "starCount": len(stars),
            "sources": sources,
            "sha256": {k: digest(v) for k, v in files.items()},
        }
    )
    return files


def validate(files):
    hashes = {name: digest(data) for name, data in files.items()}
    expected = SPEC["expected"]["hashes"]
    if hashes != expected:
        invalid = sorted(k for k in set(hashes) | set(expected) if hashes.get(k) != expected.get(k))
        raise ValueError("Build disagrees with approved reader: " + ", ".join(invalid))
    return hashes
