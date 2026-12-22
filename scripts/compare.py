"""Pair the M9 screenshots with a new Chromium run for offline review."""
from argparse import ArgumentParser
from base64 import b64encode
from json import dumps, loads
from pathlib import Path
from struct import unpack
from typing import Optional

ORIGINAL = Path(__file__).resolve().parents[1] / "docs/screenshots"

# A few scenes have no corresponding still in the original playtest.
PAIRS = [
    ("01-title", "Before launch",
     "Enable sound starts the score here. The same four notes turn up again at the pier."),
    ("02-earth", "Earth’s blue edge",
     "Point at the air, cloud or sea. Each spot tells you what sunlight does there."),
    ("03-venus", "Venus in sunlight",
     "Lumen mistakes Venus for home. Control asks you to compare the light passing through both atmospheres."),
    ("05-map", "Choose a star",
     "Pin two stars to compare the years their first reports could reach Earth."),
    ("08-home", "Find home",
     "Look for the circled Sun. Eleven years have passed on Earth since the light in this view left home."),
    ("09-whale", "One blue crayon",
     "Amara explains why the whale matches the sea. Your answer here becomes a line in your letter."),
    ("10-intercept", "The drawing in flight",
     "The gold dot marks the leading edge of the signal. It covers one tick each year."),
    ("12-kepler", "Four dips",
     "Choose two dips in the Kepler observations. The first and fourth span three intervals, each about 2.47 days."),
    ("14-world", "Ross 128 b",
     "Lumen keeps the drawing separate from the evidence. This rusty surface is one possible reconstruction."),
    ("16-size", "A common scale",
     "Earth gives the radius estimate a familiar scale. The estimate depends on what the planet is made of."),
    ("17-decision", "Is it worth eight years?",
     "Amara was six when she wrote. She could read the first report at 28 or the second at 36."),
    ("18-repeat", "A second look",
     "The two readings sit beside each other. Follow the dip in band A across the eight-year gap."),
    ("21-reply", "A recording from the pier",
     "Listen for the tap on the railing. The year Amara records her message determines what it sounds like."),
    ("22-shore", "What Lumen kept",
     "Two controls at the pier let you stay with the sound or retrace the letters."),
    ("22b-tide", "Watch the tide",
     "The sound player keeps the date of the recording, even after a later update from the harbour."),
    ("22d-letter", "When Lumen writes",
     "Follow the letter down the chart to Earth. The year at the top of the screen stays put during the replay."),
    ("22e-return", "When her reply arrives",
     "Amara was 36 when she recorded this. She’s 47 on Earth when Lumen hears it."),
]
SINGLE = {"16-size", "22b-tide", "22d-letter", "22e-return"}


def picture(path: Path, label: str, files: Optional[dict]) -> str:
    png = path.read_bytes()
    if (png[:8] != b"\x89PNG\r\n\x1a\n" or len(png) < 24 or
            unpack(">II", png[16:24]) != (1440, 810)):
        raise ValueError(f"Expected a 1440 × 810 PNG at {path}")
    if files is None:
        return "data:image/png;base64," + b64encode(png).decode("ascii")
    name = label + "-" + path.name
    files[name] = png
    return name


def compare(folder: Path, output: Path, web: bool):
    run = loads((folder / "review.json").read_text(encoding="utf-8"))
    if (run["width"], run["height"], run["route"], run["release"]) != (1440, 810, "ross-128-b", "r001"):
        raise ValueError("Use the 1440 × 810 Ross 128 b run from r001")
    if run["issues"]:
        raise ValueError("Check the reported scene issues before sharing")
    slides = []
    files = {} if web else None
    for frame, title, note in PAIRS:
        if frame not in run["frames"]:
            raise ValueError(f"No record of {frame} in the review")
        filename = frame + ".png"
        slides.append({
            "title": title, "note": note,
            "before": None if frame in SINGLE else picture(ORIGINAL / filename, "original", files),
            "after": picture(folder / filename, "current", files),
        })
    template = Path(__file__).with_name("review.html").read_text(encoding="utf-8")
    if web:
        output.mkdir()
        for name, png in files.items():
            (output / name).write_bytes(png)
        output = output / "index.html"
    with output.open("x", encoding="utf-8", newline="\n") as page:
        page.write(template.replace("__CAPTURES__", dumps(slides).replace("<", "\\u003c")))
    print(f"{len(slides)} scenes · {output} · {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="The 1440 subdirectory of REVIEW_DIR")
    parser.add_argument("output", type=Path, help="New .html file outside the game")
    parser.add_argument("--web", action="store_true", help="Output a new folder with separate PNGs")
    args = parser.parse_args()
    compare(args.folder, args.output, args.web)
