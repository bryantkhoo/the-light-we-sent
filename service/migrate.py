"""Run only as the schema owner. The API never receives this connection string."""

import hashlib
import os
from pathlib import Path

import psycopg

MIGRATIONS = Path(__file__).with_name("migrations")


def apply(dsn: str) -> list[str]:
    applied = []
    with psycopg.connect(dsn, connect_timeout=8) as con:
        con.execute("SELECT pg_advisory_xact_lock(2200, 2248)")
        con.execute("CREATE SCHEMA IF NOT EXISTS tlws")
        con.execute(
            """CREATE TABLE IF NOT EXISTS tlws.migrations (
                name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz DEFAULT now()
            )"""
        )
        previous = dict(
            con.execute("SELECT name, checksum FROM tlws.migrations ORDER BY name").fetchall()
        )
        paths = sorted(MIGRATIONS.glob("[0-9][0-9][0-9]_*.sql"))
        if not paths or list(previous) != [p.name for p in paths[: len(previous)]]:
            raise RuntimeError("Migration sequence differs from the database")
        for path in paths:
            sql = path.read_text()
            checksum = hashlib.sha256(sql.encode()).hexdigest()
            if path.name in previous:
                if previous[path.name] != checksum:
                    raise RuntimeError("Previously applied migration changed")
                continue
            con.execute(sql)
            con.execute(
                "INSERT INTO tlws.migrations(name, checksum) VALUES (%s, %s)", (path.name, checksum)
            )
            applied.append(path.name)
    return applied


if __name__ == "__main__":
    print("Applied", apply(os.environ["MIGRATION_DSN"]))
