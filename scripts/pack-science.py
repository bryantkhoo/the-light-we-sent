"""Create a portable, noncommercial copy of the derived tables. Never include raw inputs or saves."""

import argparse
import json
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from science_notes import NOTEBOOK, study_guide

REPO = Path(__file__).resolve().parents[1]


def pack(root, identifier, out):
    if len(identifier) != 64 or any(c not in "0123456789abcdef" for c in identifier):
        raise ValueError("Expected a survey digest")
    report = root / "reports" / identifier
    info = json.loads((report / "report.json").read_bytes())
    if (
        info["program"] != "survey"
        or info["snapshot"] != identifier
        or any(info["issues"].values())
    ):
        raise ValueError("Choose a verified survey")
    payload = {}

    def add(name, file):
        if (
            file.is_symlink()
            or not file.resolve().is_relative_to(root.resolve())
            or ".." in Path(name).parts
        ):
            raise ValueError("Unexpected path")
        payload[name] = file

    for short, meta in info["files"].items():
        f = report / short
        if sha256(f.read_bytes()).hexdigest() != meta["sha256"]:
            raise ValueError("Changed " + short)
        add(short, f)
    add("report.json", report / "report.json")
    for folder in ("delta", "snapshots", "serving"):
        for f in (root / folder).rglob("*"):
            if (
                f.is_file()
                and f.suffix in (".json", ".parquet")
                and not f.name.startswith(".")
            ):
                add(f.relative_to(root).as_posix(), f)
    with ZipFile(out, "x", compression=ZIP_DEFLATED, compresslevel=5) as z:
        for name, f in sorted(payload.items()):
            z.write(f, "Observatory/" + name)
        z.write(REPO / "scripts/science-start.txt", "Observatory/START HERE.txt")
        z.write(REPO / "public/credits.txt", "Observatory/credits.txt")
        z.write(NOTEBOOK, f"Observatory/{NOTEBOOK.name}")
        z.writestr("Observatory/lakehouse.md", study_guide())
    with ZipFile(out) as z:
        if z.testzip():
            raise ValueError("Failed archive check")
    print(
        f"{len(payload) + 4} files, {out.stat().st_size:,} bytes, SHA-256 {sha256(out.read_bytes()).hexdigest()}"
    )


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path)
    cli.add_argument("snapshot")
    cli.add_argument("zip", type=Path)
    args = cli.parse_args()
    pack(args.root, args.snapshot, args.zip)
