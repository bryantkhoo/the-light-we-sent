"""Package a tested First Light build without local saves, tools or source archives."""
from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
from json import JSONDecoder
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "dist"


def game_files():
    # Digest the exact source bytes that the Node build read, including CRLF.
    worker = (BUILD / "offline.js").read_bytes().decode("utf-8")
    build_id, _, text = worker.partition("\nconst files=")
    files, end = JSONDecoder().raw_decode(text)
    digest = sha256(text[end:].lstrip("\n").encode() + text[:end].encode()).hexdigest()
    if build_id != f"const buildId='{digest[:16]}'":
        raise ValueError("Build manifest changed. Run npm run build.")
    yield "game/offline.js", worker.encode()
    for item in files:
        name = item["url"].removeprefix("/")
        path = BUILD / name
        if not path.resolve().is_relative_to(BUILD) or path.resolve() != path or ".." in path.parts:
            raise ValueError(f"Invalid asset path {name}")
        data = path.read_bytes()
        expected = "sha256-" + b64encode(sha256(data).digest()).decode()
        if item["integrity"] != expected:
            raise ValueError(f"Asset changed since build · {name}")
        yield "game/" + name, data


def package(destination: Path):
    assets = list(game_files())
    assets.extend([
        ("START HERE.txt", (ROOT / "scripts/start-here.txt").read_bytes()),
        ("meridian.json", (ROOT / "docs/examples/meridian.json").read_bytes()),
    ])
    with ZipFile(destination, "x") as kit:
        for name, data in assets:
            entry = ZipInfo("First-Light/" + name)
            entry.external_attr = 0o100644 << 16
            kit.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=6)
    print(f"{destination} · {len(assets)} files · {destination.stat().st_size:,} bytes")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="New ZIP file outside the build directory")
    args = parser.parse_args()
    if args.destination.resolve().is_relative_to(BUILD) or args.destination.suffix != ".zip":
        parser.error("Choose a .zip file outside dist")
    package(args.destination)
