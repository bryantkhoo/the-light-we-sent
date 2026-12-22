"""Verify committed Delta versions with an independent reader and export a portable SQL workspace."""

import json
from collections import Counter
from contextlib import closing
from pathlib import Path

import duckdb
import pyarrow.parquet as pq
from deltalake import DeltaTable

from .config import SPEC, checksum, contents
from .experiment import examples

NAMES = {
    "profiles": "gold.planet_profiles",
    "missions": "gold.discovery_missions",
    "sky": "gold.star_map",
    "curves": "silver.light_curves",
    "rejections": "silver.rejected_observations",
    "history": "silver.observation_history",
    "sources": "bronze.source_files",
}


def read(root, table, filters, version=None):
    path = root / "delta" / Path(*table.split("."))
    dt = DeltaTable(str(path), version=version)
    return dt.to_pyarrow_table(filters=filters, engine="datafusion")


def completed(snap):
    rows = read(snap.root, "operations.snapshots", [("snapshot", "=", snap.id)]).to_pylist()
    if len(rows) != 1:
        raise ValueError("Build this snapshot to completion first")
    r = rows[0]
    return {**r, **{k: json.loads(r[k]) for k in ("versions", "counts", "inputs")}}


def tables(snap, record):
    for label, name in NAMES.items():
        filters = [("snapshot", "=", snap.id)]
        if label == "history":
            filters = [("program", "=", snap.program)]
        if label == "sources":
            filters = [("sha256", "in", list(record["inputs"].values()))]
        yield label, read(snap.root, name, filters, record["versions"][name])


def check(conn, snap, record):
    def count(sql):
        return conn.execute(sql).fetchone()[0]

    checks = {
        "duplicated profiles": "select count(*)-count(distinct planet_id) from profiles",
        "duplicated positions": "select count(*)-count(distinct (source_id,level)) from sky",
        "current revision collisions": """select count(*)-count(distinct evidence_id)
            from history where valid_to is null""",
        "overlapping revisions": """select count(*) from (
            select *,lead(valid_from) over (partition by evidence_id order by valid_from) as next_date from history
            ) where valid_to is distinct from next_date or valid_to<=valid_from""",
        "unsupported gravities": """select count(*) from profiles where gravity_earth is not null and
            (mass_method<>'Mass' or radius_earth is null or abs(mass_earth/radius_earth^2-gravity_earth)>1e-8)""",
        "broken routes": """select count(*) from missions left join profiles p using (planet_id)
            where p.flight_ly is null or p.route is distinct from missions.route or permits_ocean_claim
             or evidence<>'simulated' or abs(missions.wait.earth-missions.now.earth-8)>1e-8""",
        "bad positions": """select count(*) from sky where (parallax<=5 or parallax<=20*parallax_error)
                or abs(x_pc*x_pc+y_pc*y_pc+z_pc*z_pc-distance_pc*distance_pc)>1e-6""",
        "bad light curves": """select count(*) from curves where samples<>len(points)
             or accepted<>len(list_filter(points, x -> x.valid)) or backwards""",
        "unverified flux": """select count(*) from (select unnest(points) as p from curves)
             where p.valid<>(p.relative_flux is not null) or (p.valid and p.quality_bits<>0)""",
    }
    issues = {k: count(sql) for k, sql in checks.items()}
    sizes = {k: count("select count(*) from " + k) for k in NAMES}
    if (
        sizes["profiles"] != record["counts"]["planets"]
        or sizes["sources"] != len(snap.files)
        or sizes["missions"] != len(SPEC["targets"])
        or any(issues.values())
    ):
        raise ValueError({"checks": issues, "rows": sizes})
    return {"rows": sizes, "issues": issues}


def validate_data(snap, record):
    with closing(duckdb.connect(config={"threads": 2})) as conn:
        for k, arrow in tables(snap, record):
            conn.register(k, arrow)
        return check(conn, snap, record)


def dashboard(data, snap, record, model=None):
    profiles = sorted(data["profiles"].to_pylist(), key=lambda p: p["name"].casefold())
    # CSV values never become executable markup. Values are rendered with textContent.
    training = examples(profiles)
    sets = {r[0]: k for k, rs in training.items() for r in rs}
    planets = []
    for p in profiles:
        r = dict(p["properties"])
        radius, mass = r["pl_rade"], r["pl_bmasse"]
        planets.append(
            [
                p["planet_id"],
                p["name"],
                p["host"],
                p["method"],
                p["radius_earth"],
                p["mass_earth"],
                radius["status"],
                mass["status"],
                p["mass_method"],
                radius["limit"],
                mass["limit"],
                p["period_days"],
                p["archive_pc"],
                p["gravity_earth"],
                p["gravity_status"],
                p["host_match"],
                sets.get(p["planet_id"]),
                p["host_id"],
                r["pl_orbper"]["limit"],
            ]
        )
    sky = sorted((s for s in data["sky"].to_pylist() if s["level"] == 1), key=lambda r: r["source_id"])
    stars = [
        [
            s["source_id"],
            round(s["ra"], 6),
            round(s["dec"], 6),
            round(s["phot_g_mean_mag"], 3),
            round(s["distance_pc"], 4),
            s["tile"],
        ]
        for s in sky
    ]
    curves = []
    for row in sorted(data["curves"].to_pylist(), key=lambda r: r["source"]):
        h = json.loads(row["header"])
        series = [
            [
                round(p["time_days"], 6) if p["time_days"] is not None else None,
                round(p["relative_flux"], 7) if p["valid"] else None,
                p["quality_bits"],
            ]
            for p in row["points"]
        ]
        curves.append(
            dict(
                name=h["name"],
                source=row["source"],
                product=row["product"],
                bjd=h["bjd"],
                release=h["release"],
                dt=h["dt"],
                series=series,
                accepted=row["accepted"],
                median=row["median_flux"],
            )
        )
    missions = sorted(data["missions"].to_pylist(), key=lambda m: m["flight_ly"])
    sources = sorted(data["sources"].to_pylist(), key=lambda s: s["source"])
    summary = dict(
        snapshot=snap.id,
        program=snap.program,
        versions=record["versions"],
        counts=record["counts"],
        stars=stars,
        planets=planets,
        curves=curves,
        missions=missions,
        sources=sources,
        model=model,
        hosts=dict(Counter(p["host_match"] for p in profiles)),
    )
    payload = (
        contents(summary)
        .decode()
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("&", "\\u0026")
    )
    template = Path(__file__).with_name("observatory.html").read_text()
    return (
        template.replace("__STYLE__", Path(__file__).with_name("observatory.css").read_text())
        .replace("__SCRIPT__", Path(__file__).with_name("observatory.js").read_text())
        .replace("__OBSERVATIONS__", payload)
    )


def report(snap, record, out):
    dest = out.resolve()
    dest.mkdir(parents=True, exist_ok=True)
    db_path = dest / "first-light.duckdb"
    if db_path.exists():
        raise FileExistsError("Choose an empty report directory to preserve any local queries")
    parquet = dest / "parquet"
    parquet.mkdir(exist_ok=True)
    inputs = dict(tables(snap, record))
    with closing(duckdb.connect(str(db_path), config={"threads": 2})) as conn:
        for k, frame in inputs.items():
            file = parquet / (k + ".parquet")
            pq.write_table(frame, file, compression="zstd")
            conn.execute("create table " + k + " as select * from read_parquet(?)", [str(file)])
        result = check(conn, snap, record)
        conn.execute(
            "create view cadences as select source, unnest(points,recursive := true) from curves"
        )
        conn.execute("checkpoint")
    dataset = Path(__file__).with_name("queries.sql").read_text()
    (dest / "queries.sql").write_text(dataset)
    ml = snap.root / "mlflow" / f"{snap.id}.json"
    model = json.loads(ml.read_bytes()) if ml.exists() else None
    if model and (
        model["snapshot"] != snap.id or model["version"] != record["versions"]["gold.planet_profiles"]
    ):
        raise ValueError("Model snapshot mismatch")
    (dest / "observatory.html").write_text(dashboard(inputs, snap, record, model))
    result.update(
        {
            "snapshot": snap.id,
            "program": snap.program,
            "versions": record["versions"],
            "model": model,
            "counts": record["counts"],
            "files": {},
        }
    )
    for f in sorted(dest.rglob("*")):
        if f.is_file() and f.name != "report.json":
            result["files"][str(f.relative_to(dest))] = {
                "bytes": f.stat().st_size,
                "sha256": checksum(f),
            }
    (dest / "report.json").write_text(json.dumps(result, indent=2) + "\n")
    return dest / "observatory.html"
