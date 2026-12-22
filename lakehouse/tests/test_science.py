
import pytest
from fixtures import REFERENCE, fake_files, fake_fits, snapshot

from tlws_lake.config import GAIA, KEPLER, NASA, SPEC, TESS
from tlws_lake.experiment import examples, group
from tlws_lake.extract import photometry, references
from tlws_lake.gold import findings, schedule
from tlws_lake.landing import Snapshot, check_csv, collect
from tlws_lake.order import restore


def test_snapshot_bytes_count_and_schema(tmp_path):
    inputs = tmp_path / "incoming"
    fake_files(inputs)
    root = tmp_path / "lake"
    with pytest.raises(ValueError, match="both original"):
        collect(root, "survey", inputs)
    received = snapshot(root, inputs)
    assert received == snapshot(root, inputs)
    assert len(received.files) == 5
    assert received.path(NASA).read_bytes() == (inputs / "pscomppars.csv").read_bytes()
    with pytest.raises(ValueError, match="incomplete"):
        check_csv(inputs / "gaia-dr3.csv", GAIA, 8)
    (inputs / "pscomppars.csv").write_text("objectid,pl_name\n1,Test\n")
    with pytest.raises(ValueError, match="schema"):
        snapshot(root, inputs)
    assert len(list((root / "snapshots").glob("*.json"))) == 1
    received.path(NASA).write_bytes(b"changed after landing")
    with pytest.raises(ValueError, match="Receipt"):
        Snapshot.read(root, received.id)


def test_order_is_not_permission_to_change_a_measurement(tmp_path):
    rows = tmp_path / "test.csv"
    rows.write_bytes(b"header\n1\n2\n3\n")
    with pytest.raises(ValueError, match="Changed pscomppars"):
        restore(rows, NASA, tmp_path)


def test_known_products_only_and_fits_block_verification(tmp_path):
    path = tmp_path / "fake.fits"
    fake_fits(path, KEPLER)
    h, samples = photometry(path, KEPLER)
    assert h["bjd"] == 2454833 and h["time"] == "TDB" and h["unit"] == "e-/s"
    assert samples[3][-1] == 1 and samples[4][3] is None
    with pytest.raises((KeyError, ValueError)):
        photometry(path, next(iter(TESS)))
    raw = bytearray(path.read_bytes())
    raw[-250] ^= 1
    path.write_bytes(raw)
    with pytest.raises(ValueError, match="checksum"):
        photometry(path, KEPLER)


def test_synthetic_clock_and_traces():
    assert schedule(12, False) == {"sent": 2260, "earth": 2272, "returned": 2284}
    assert schedule(12, True) == {"sent": 2268, "earth": 2280, "returned": 2292}
    assert schedule(14, False)["sent"] == 2270
    for ref in SPEC["expected"]["outcomes"]:
        assert findings(SPEC["simulation"]["readings"][ref["route"]]) == ref["findings"]
    assert findings([[4, None, 1], [1, 1, 1]]) == ["shared", "faded"]
    assert references(REFERENCE) == ("Author & team", "https://example.org/measure")
    assert references('<a href="javascript:bad">Unsafe</a>') == ("Unsafe", None)


def test_training_excludes_derived_masses_and_radii_bounds_and_minima():
    def row(key, mass=10, method="Mass", radius="reported", limit=0):
        return dict(
            planet_id=key,
            host_key="host",
            host_match="unmatched",
            mass_method=method,
            properties={
                "pl_rade": dict(status=radius, limit=0, value=2),
                "pl_bmasse": dict(status="reported", limit=limit, value=mass),
            },
        )

    data = examples(
        [
            row("a"),
            row("b"),
            row("c", method="Msini"),
            row("d", radius="estimated"),
            row("e", limit=1),
            row("f", method="M-R relationship"),
            row("g", mass=None),
        ]
    )
    assert [r[0] for r in data[group("host")]] == ["a", "b"]
    assert [r[0] for r in data["inference"]] == ["g"]
    assert len(data) == 2
