"""Resolve study links for a copy outside the source checkout."""

import re
from pathlib import Path
from urllib.parse import urljoin

REPO = Path(__file__).resolve().parents[1]
BASE = "https://github.com/bryantkhoo/the-light-we-sent/blob/main/lakehouse/"
NOTEBOOK = REPO / "notebooks/why-47.ipynb"


def study_guide():
    local = {"../notebooks/why-47.ipynb": NOTEBOOK.name, "../public/credits.txt": "credits.txt"}

    def target(match):
        link = match[1]
        return "](" + local.get(link, urljoin(BASE, link)) + ")"

    doc = (REPO / "lakehouse/README.md").read_text(encoding="utf-8")
    return re.sub(r"\]\(([^)]+)\)", target, doc).encode("utf-8")
