"""Fetch the two Delta libraries before an offline local Spark build."""

from pathlib import Path

from .config import checksum
from .landing import fetch

VERSION = "4.0.0"
LIBRARIES = {
    "delta-spark_2.13": "538511702aae0ef6973a6a70af3d4543c9009f8edbed786a00737e2d3cd7f04e",
    "delta-storage": "9bdb9fb450f1e119eba53feb427f331b0d09072d26485b8273883ad72c9a2e1d",
}


def libraries(dest: Path, download=False):
    paths = []
    for artifact, sha in LIBRARIES.items():
        path = dest.resolve() / f"{artifact}-{VERSION}.jar"
        if not path.is_file() and download:
            path.parent.mkdir(parents=True, exist_ok=True)
            fetch(
                {
                    "id": artifact,
                    "endpoint": f"https://repo.maven.apache.org/maven2/io/delta/{artifact}/{VERSION}/{path.name}",
                },
                path,
            )
        if not path.is_file() or checksum(path) != sha:
            raise ValueError(f"Missing or unexpected {path.name}. Run tlws-lake jars before building.")
        paths.append(str(path))
    return paths
