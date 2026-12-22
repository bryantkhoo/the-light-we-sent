"""Entirely synthetic measurements. The three reader identities exercise the reviewed joins."""

import csv

import numpy as np
from astropy.io import fits

from tlws_lake.config import (
    GAIA,
    GAIA_FIELDS,
    KEPLER,
    NASA,
    NASA_FIELDS,
    SPEC,
    TESS,
    filename,
    products,
)
from tlws_lake.landing import collect

REFERENCE = '<a href="https://example.org/measure">Author &amp; team</a>'


def write_csv(path, keys, rows):
    with path.open("w", newline="") as out:
        writer = csv.DictWriter(out, fieldnames=keys)
        writer.writeheader()
        writer.writerows(rows)


def fake_fits(path, key):
    cal = key == KEPLER
    primary = fits.PrimaryHDU()
    primary.header["OBJECT"] = "Synthetic calibration"
    primary.header["DATA_REL"] = 25 if cal else 42
    primary.header["KEPLERID" if cal else "TICID"] = 11446443 if cal else TESS[key]
    primary.header["QUARTER" if cal else "SECTOR"] = 0 if cal else 1
    primary.header["OBSMODE"] = "long cadence"
    n = 850 if cal else 10
    time = np.arange(n) * 0.01
    flux = np.full(n, 100.0)
    flags = np.zeros(n, dtype="int32")
    flags[3] = 1
    flux[4] = np.nan
    cadence = np.arange(n)
    if cal:
        flux[[10, 257, 504, 751]] = 99.0
    else:
        time[5] = np.nan
        flux[6] = 0.0
        time[7:] += 0.02
        cadence[7:] += 2
    curve = fits.BinTableHDU.from_columns(
        [
            fits.Column(name="TIME", format="D", unit="d", array=time),
            fits.Column(name="PDCSAP_FLUX", format="D", unit="e-/s", array=flux),
            fits.Column(name="PDCSAP_FLUX_ERR", format="D", unit="e-/s", array=np.ones(n)),
            fits.Column(name="SAP_QUALITY" if cal else "QUALITY", format="J", array=flags),
            fits.Column(name="CADENCENO", format="J", array=cadence),
        ]
    )
    curve.header.update(
        TIMESYS="TDB", BJDREFI=2454833 if cal else 2457000, BJDREFF=0.0, TIMEUNIT="d", TIMEDEL=0.01
    )
    curve.header["DATE-OBS"] = "2000-01-01"
    curve.header["DATE-END"] = "2000-01-11"
    fits.HDUList([primary, curve]).writeto(path, checksum=True)


def planet(i, identity, name, key):
    fields = {
        "objectid": identity,
        "pl_name": name,
        "hostname": "Synthetic host " + str(i),
        "hostid": "host-" + str(i),
        "gaia_dr3_id": "Gaia DR3 " + key if key else "",
        "pl_bmassprov": "Mass",
        "discoverymethod": "Synthetic",
    }
    values = dict(
        sy_dist=i + 1,
        pl_orbper=5.0,
        pl_orbsmax=0.1,
        pl_orbeccen=0,
        pl_rade=2.0,
        pl_bmasse=256.0 if i == 2 else 2.0,
        pl_insol=0.8 if i == 0 else 2.0,
        pl_eqt=201.0,
        st_teff=3000.0,
        st_rad=0.5,
    )
    for k, v in values.items():
        fields[k] = v
        fields[k + "err1"] = 0.1
        fields[k + "err2"] = -0.2
        fields[k + "lim"] = 0
        fields[k + "_reflink"] = REFERENCE
    return fields


def fake_files(directory):
    directory.mkdir(parents=True, exist_ok=True)
    nasa = [planet(i, t["nasaId"], t["name"], t["hostId"]) for i, t in enumerate(SPEC["targets"])]
    nasa += [planet(i, str(i), f"Control {i}", "") for i in range(3, 7)]
    nasa[3]["pl_bmasse"] = ""
    nasa[4]["pl_rade"] = -1
    nasa[6]["objectid"] = nasa[5]["objectid"]
    ids = [t["hostId"] for t in SPEC["targets"]] + ["1001", "1002", "1002"]
    stars = [
        dict(
            zip(
                GAIA_FIELDS,
                [key, 25 + i, -16 + i, 1000 / (i + 1) if i != 3 else -2, 0.1, 5, ""],
                strict=True,
            )
        )
        for i, key in enumerate(ids)
    ]
    for key, plan in products("survey").items():
        path = directory / filename(plan)
        if key == NASA:
            write_csv(path, NASA_FIELDS, nasa)
        elif key == GAIA:
            write_csv(path, GAIA_FIELDS, stars)
        else:
            fake_fits(path, key)
    return nasa


def snapshot(root, folder):
    return collect(root, "survey", folder, {NASA: 7, GAIA: 6})
