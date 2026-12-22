"""Back up a local First Light science lake for private, noncommercial use."""

import argparse
import hashlib
import json
from pathlib import Path
from shutil import copyfileobj
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from deltalake import DeltaTable
from science_notes import NOTEBOOK, study_guide
from tlws_lake.config import SPEC, checksum, slug
from tlws_lake.landing import Snapshot
from tlws_lake.publish import Local, read_pointer, verify
from tlws_lake.report import NAMES, completed, validate_data

REPO = Path(__file__).resolve().parents[1]
DIRECTORY = "First-Light-Lake/"
TABLES = set(NAMES.values()) | {
    "bronze.nasa_exoplanets",
    "bronze.gaia",
    "bronze.cadences",
    "silver.planets",
    "silver.stars",
    "operations.snapshots",
    "operations.asset_releases",
}
EXPORTS = {
    "first-light.duckdb",
    "observatory.html",
    "queries.sql",
    *(f"parquet/{label}.parquet" for label in NAMES),
}


def contents(root):
    """Select only reviewed products. Ignore credentials, ML binaries and local scratch files."""
    paths = {}
    programs = {}

    def add(file, name=None):
        if (
            not file.is_file()
            or file.resolve() != file
            or not file.is_relative_to(root)
        ):
            raise ValueError(f"Unexpected file in science lake: {file.name}")
        key = name or file.relative_to(root).as_posix()
        if key in paths and paths[key] != file:
            raise ValueError("Duplicate destination")
        paths[key] = file

    for receipt in sorted((root / "snapshots").glob("*.json")):
        add(receipt)
        snap = Snapshot.read(root, receipt.stem)
        for source in snap.files:
            add(snap.path(source))
        record = completed(snap)
        validation = validate_data(snap, record)
        report = root / "reports" / snap.id
        add(report / "report.json")
        info = json.loads((report / "report.json").read_bytes())
        if (
            info["program"] != snap.program
            or info["snapshot"] != snap.id
            or info["versions"] != record["versions"]
            or info["rows"] != validation["rows"]
            or any(validation["issues"].values())
            or any(info["issues"].values())
            or set(info["files"]) != EXPORTS
        ):
            raise ValueError(f"Report does not match {snap.id}")
        for name, spec in info["files"].items():
            add(report / name)
            if checksum(report / name) != spec["sha256"]:
                raise ValueError(f"Report file changed: {name}")
        if model := info.get("model"):
            run = slug(model["run"])
            source = root / "mlflow" / "artifacts" / run / "artifacts"
            if not source.is_dir():
                source = root / "experiments" / snap.id
            if (
                model["snapshot"] != snap.id
                or json.loads((source / "report.json").read_bytes()) != model
            ):
                raise ValueError("Experiment differs from the report")
            for name in ("report.json", "power_law.json", "forest.json"):
                add(source / name, f"experiments/{snap.id}/{name}")
        programs[snap.id] = snap.program

    if set(programs.values()) != {"flight", "survey"}:
        raise ValueError("Build and export the flight and survey before packing")

    # The local recipe uses append/merge on small, unpartitioned tables. Keep every
    # commit, including superseded rows. Uncommitted objects are not part of a backup.
    for table in sorted(TABLES):
        path = root / "delta" / Path(*table.split("."))
        latest = DeltaTable(str(path)).version()
        for version in range(latest + 1):
            log = path / "_delta_log" / f"{version:020d}.json"
            add(log)
            for line in log.read_bytes().splitlines():
                action = json.loads(line)
                entry = action.get("add") or action.get("cdc")
                if entry:
                    product = path / entry["path"]
                    if not product.is_relative_to(path) or product.suffix != ".parquet":
                        raise ValueError("Unexpected Delta object")
                    add(product)
                    if product.stat().st_size != entry["size"]:
                        raise ValueError(f"Truncated Delta file in {table}")

    store = Local(root / "serving")
    pointer = read_pointer(store)[0]
    if not pointer:
        raise ValueError("Missing local release")
    add(store.root / "current.json")
    for prefix in {pointer["release"], pointer["previous"]} - {None}:
        digest = verify(store, prefix)
        if prefix == pointer["release"] and digest != pointer["sha256"]:
            raise ValueError("Pointer differs from the release")
        release = store.root / "releases" / prefix
        if (
            programs.get(
                json.loads((release / "provenance.json").read_bytes())["snapshot"]
            )
            != "flight"
        ):
            raise ValueError("Release lacks a matching flight receipt")
        for name in [*SPEC["expected"]["hashes"], "provenance.json"]:
            add(release / name)
    return paths, programs


def pack(root, out):
    root = root.resolve()
    if out.resolve().is_relative_to(root):
        raise ValueError("Choose a destination outside the lake")
    if out.exists():
        raise FileExistsError(out)
    paths, programs = contents(root)
    paths["credits.txt"] = REPO / "public/credits.txt"
    paths[NOTEBOOK.name] = NOTEBOOK
    paths["START HERE.txt"] = REPO / "scripts/lake-start.txt"
    # First stage a complete backup. Only then create the requested path exclusively.
    with TemporaryDirectory(dir=out.parent) as tmp:
        archive = Path(tmp) / "backup.zip"
        hashes = []
        with ZipFile(archive, "x") as z:
            # A check on an unchanged restore should reproduce the same ZIP bytes.
            def put(name, data):
                entry = ZipInfo(DIRECTORY + name)
                entry.create_system = 3
                entry.external_attr = 0o600 << 16
                z.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=5)

            for key, path in sorted(paths.items()):
                data = path.read_bytes()
                hashes.append(f"{hashlib.sha256(data).hexdigest()}  {key}\n")
                put(key, data)
            for name, data in (
                ("lakehouse.md", study_guide()),
                ("index.json", (json.dumps(programs, indent=2) + "\n").encode()),
            ):
                hashes.append(f"{hashlib.sha256(data).hexdigest()}  {name}\n")
                put(name, data)
            put("SHA256SUMS", "".join(hashes))
        with ZipFile(archive) as z:
            if z.testzip():
                raise ValueError("Archive failed its read-back test")
        with archive.open("rb") as source, out.open("xb") as target:
            copyfileobj(source, target)
    print(
        f"{len(paths) + 3} files, {out.stat().st_size:,} bytes, SHA-256 {checksum(out)}"
    )


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("zip", type=Path)
    args = cli.parse_args()
    pack(args.root, args.zip)
