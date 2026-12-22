"""Replay the original row order without bundling a data dump or accepting new values."""

import base64
import json
import struct
from pathlib import Path

from .config import FLIGHT, GAIA, NASA, checksum

TABLE = Path(__file__).with_name("order.json")


def make_index(inputs):
    index = {}
    for key in (NASA, GAIA):
        path = inputs / (key + ".csv")
        if checksum(path) != FLIGHT[key]["sourceSha256"]:
            raise ValueError("Use the original release CSVs")
        _, *lines = path.read_bytes().splitlines(keepends=True)
        ranks = {line: i for i, line in enumerate(sorted(lines))}
        if len(ranks) != len(lines):
            raise ValueError("Duplicate rows in the approved extract")
        positions = struct.pack(f"<{len(lines)}H", *(ranks[line] for line in lines))
        index[key] = base64.b64encode(positions).decode()
    return index


def restore(path, source, tmp):
    index = json.loads(TABLE.read_bytes())
    if source not in index:
        raise ValueError("Unexpected product revision. The original file is required.")
    packed = base64.b64decode(index[source], validate=True)
    ranks = struct.unpack(f"<{len(packed) // 2}H", packed)
    header, *lines = path.read_bytes().splitlines(keepends=True)
    if len(lines) != len(ranks):
        raise ValueError(f"{source} row count has changed")
    lines.sort()
    ordered = tmp / "restored.csv"
    with ordered.open("xb") as f:
        f.write(header)
        f.writelines(lines[i] for i in ranks)
    if checksum(ordered) != FLIGHT[source]["sourceSha256"]:
        raise ValueError(f"Changed {source} content. Provide the original receipt or use survey.")
    return ordered
