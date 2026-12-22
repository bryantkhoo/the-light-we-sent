"""Local command line. No cloud credentials, remote compute or implicit promotions."""

import argparse
import json
import os
from pathlib import Path

from .config import GAIA, NASA
from .jars import libraries
from .landing import Snapshot, collect
from .publish import Local, read_pointer, rollback, verify


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(os.environ.get("TLWS_LAKE", "lake")))
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("jars", help="fetch the checksum-pinned Delta packages")
    land = commands.add_parser("collect", help="land a reviewed set of products")
    land.add_argument("program", choices=("flight", "survey"))
    land.add_argument("--inputs", type=Path)
    land.add_argument("--nasa-count", type=int)
    land.add_argument("--gaia-count", type=int)
    for cmd in ("build", "train", "report", "verify"):
        command = commands.add_parser(cmd)
        command.add_argument("snapshot")
        if cmd == "build":
            command.add_argument("--publish-local", metavar="PREFIX")
        if cmd == "report":
            command.add_argument("--out", type=Path)
    commands.add_parser("current")
    back = commands.add_parser("rollback")
    back.add_argument("--generation", type=int, required=True)
    args = parser.parse_args()
    root = args.root.resolve()
    store = Local(root / "serving")
    if args.command == "jars":
        print(*libraries(Path(os.environ.get("TLWS_JARS", root / "jars")), download=True), sep="\n")
        return
    if args.command == "collect":
        counts = {NASA: args.nasa_count, GAIA: args.gaia_count} if args.inputs else None
        print(collect(root, args.program, args.inputs, counts).id)
        return
    if args.command == "current":
        pointer = read_pointer(store)[0]
        if pointer:
            verify(store, pointer["release"])
        print(json.dumps(pointer, indent=2))
        return
    if args.command == "rollback":
        print(json.dumps(rollback(store, args.generation), indent=2))
        return
    snap = Snapshot.read(root, args.snapshot)
    if args.command == "build":
        from .pipeline import build, writer
        from .publish import publish
        from .store import session

        if args.publish_local and snap.program != "flight":
            parser.error("Only the approved flight contract may be published")
        with writer(root), session(root) as db:
            result = build(db, snap)
            if args.publish_local:
                result["pointer"] = publish(db, snap, result["versions"], store, args.publish_local)
        print(json.dumps(result, indent=2))
    else:
        from .report import completed

        record = completed(snap)
        if args.command == "train":
            from .experiment import run_local

            print(json.dumps(run_local(snap, record["versions"]["gold.planet_profiles"]), indent=2))
        elif args.command == "report":
            from .report import report

            print(report(snap, record, args.out or root / "reports" / snap.id))
        else:
            from .report import validate_data

            print(json.dumps(validate_data(snap, record), indent=2))


if __name__ == "__main__":
    main()
