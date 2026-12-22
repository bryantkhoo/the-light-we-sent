"""Typed readers for CSV and small archive FITS products. Preserve masks and cadence numbers."""

import csv
import math
import re
from html import unescape
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from .config import FIELDS, GAIA, GAIA_FIELDS, KEPLER, NASA, NASA_FIELDS, TESS


def references(cell):
    if not cell:
        return None, None
    match = re.search(r"""href\s*=\s*['"]?([^ '"<>]+)""", cell, re.I)
    title = unescape(re.sub(r"<[^>]*>", "", cell)).strip()
    if match:
        url = urljoin("https://exoplanetarchive.ipac.caltech.edu", unescape(match[1]))
        parts = urlsplit(url)
        if parts.scheme == "https" and parts.netloc and not parts.username and title:
            return title, url
    return title or None, None


def csv_rows(snapshot, source):
    keys = GAIA_FIELDS if source == GAIA else NASA_FIELDS
    with snapshot.path(source).open(encoding="utf-8-sig", newline="") as stream:
        # Raw responses (including NEA's embedded HTML) remain addressable by digest and row.
        reader = csv.DictReader(stream, strict=source != NASA)
        for i, row in enumerate(reader, 1):
            values = {k: row[k] for k in keys}
            if source == NASA:
                # Strip markup before it can reach a browser. Keep original reflinks in Bronze.
                for f in FIELDS:
                    values[f + "_credit"], values[f + "_url"] = references(row[f + "_reflink"])
            yield i, values


def finite(x):
    return float(x) if math.isfinite(x) else None


def verify_hdu(path, hdu):
    # These MAST products carry CHECKSUM but omit DATASUM. Sum every 32-bit
    # word in the original padded HDU, per the FITS one's-complement convention.
    import numpy as np

    loc = hdu.fileinfo()
    length = loc["datLoc"] - loc["hdrLoc"] + loc["datSpan"]
    with path.open("rb") as raw:
        raw.seek(loc["hdrLoc"])
        block = raw.read(length)
    if len(block) != length or "CHECKSUM" not in hdu.header:
        raise ValueError("Incomplete FITS HDU")
    total = int(np.frombuffer(block, dtype=">u4").sum(dtype=np.uint64))
    while total > 0xFFFFFFFF:
        total = (total & 0xFFFFFFFF) + (total >> 32)
    if total != 0xFFFFFFFF:
        raise ValueError("Bad FITS checksum")


def photometry(path: Path, source: str):
    from astropy.io import fits

    is_kepler = source == KEPLER
    quality = "SAP_QUALITY" if is_kepler else "QUALITY"
    columns = ["TIME", "PDCSAP_FLUX", "PDCSAP_FLUX_ERR", quality]
    with fits.open(path, memmap=False) as products:
        products.verify("exception")
        for hdu in products:
            verify_hdu(path, hdu)
        h = products[0].header
        r = products[1].header
        rows = products[1].data
        if is_kepler:
            keys = ("KEPLERID", "QUARTER", "DATA_REL")
            expected = (11446443, 0, 25)
        else:
            keys = ("TICID", "SECTOR", "DATA_REL")
            expected = (TESS[source], 1, 42)
        if tuple(h[k] for k in keys) != expected:
            raise ValueError(f"Unexpected telescope product for {source}")
        bjd = r["BJDREFI"] + r["BJDREFF"]
        if (r["TIMESYS"], bjd, r["TIMEUNIT"]) != ("TDB", 2454833 if is_kepler else 2457000, "d"):
            raise ValueError("Unexpected time reference or unit")
        if any(rows.columns[c].unit != "e-/s" for c in columns[1:3]) or r["TIMEDEL"] <= 0:
            raise ValueError("Unexpected flux or cadence unit")
        header = {
            "name": h["OBJECT"],
            "quarter" if is_kepler else "sector": expected[1],
            "release": h["DATA_REL"],
            "cadence": h["OBSMODE"] if is_kepler else "short cadence",
            "dt": r["TIMEDEL"],
            "time": r["TIMESYS"],
            "bjd": bjd,
            "start": r["DATE-OBS"],
            "stop": r["DATE-END"],
            "unit": rows.columns["PDCSAP_FLUX"].unit,
            "columns": columns,
        }
        data = [
            (i, int(n), finite(t), finite(f), finite(e), int(q))
            for i, (n, t, f, e, q) in enumerate(
                zip(rows["CADENCENO"], *(rows[c] for c in columns), strict=True)
            )
        ]
        if not data or len({row[1] for row in data}) != len(data):
            raise ValueError("Empty product or duplicated cadences")
        if any(q < 0 or (is_kepler and t is None) for _, _, t, _, _, q in data):
            raise ValueError("Bad quality bits or missing Kepler time")
        return header, data
