"""Loopback-only demonstration and integration fixture. Discard the local database after exit."""

import os
import secrets
import tempfile
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

import psycopg
import uvicorn
from psycopg import sql
from psycopg.conninfo import make_conninfo

import migrate
from journeys.api import create_app


def prepare(admin):
    secret = secrets.token_urlsafe(32)
    with psycopg.connect(admin, connect_timeout=5) as db:
        db.execute("CREATE ROLE tlws_api NOLOGIN")
        db.execute(
            sql.SQL("CREATE ROLE tlws_local LOGIN PASSWORD {} IN ROLE tlws_api").format(
                sql.Literal(secret)
            )
        )
    migrate.apply(admin)
    return make_conninfo(admin, user="tlws_local", password=secret)


@contextmanager
def isolated_database():
    # The test database accepts Unix-socket connections from this private temp directory only.
    with tempfile.TemporaryDirectory(prefix=".pg-", dir=Path(__file__).resolve().parent) as folder:
        temp = Path(folder)
        data = temp / "postgres"
        data.mkdir(mode=0o700)
        provided_runtime = "XDG_RUNTIME_DIR" in os.environ
        os.environ.setdefault("XDG_RUNTIME_DIR", str(temp))
        try:
            import pgserver
        finally:
            if not provided_runtime:
                os.environ.pop("XDG_RUNTIME_DIR", None)

        server = pgserver.get_server(data, cleanup_mode="stop")
        try:
            admin = server.get_uri()
            yield admin, prepare(admin)
        finally:
            server.cleanup()


@contextmanager
def local_database():
    # Compose is optional. Only accept the loopback port of the disposable demonstration container.
    if "TLWS_COMPOSE_PASSWORD" in os.environ:
        admin = make_conninfo(
            host="127.0.0.1",
            port=55432,
            dbname="first_light_demo",
            user="postgres",
            password=os.environ["TLWS_COMPOSE_PASSWORD"],
        )
        yield admin, prepare(admin)
    else:
        with isolated_database() as db:
            yield db


def main():
    token = secrets.token_urlsafe(32)
    player = uuid4()

    def session(value):
        return player if secrets.compare_digest(value.encode(), token.encode()) else None

    with local_database() as (_, dsn):
        print("One local player. The session ends when this process stops.", flush=True)
        print("Enter this token in your local client only:", token, flush=True)
        uvicorn.run(create_app(dsn, session), host="127.0.0.1", port=8048, access_log=False)


if __name__ == "__main__":
    main()
