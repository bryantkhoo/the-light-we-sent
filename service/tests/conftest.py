"""Real PostgreSQL, real Node worker. All seeds and access tokens belong to this test process."""

import secrets
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from demo import local_database
from journeys.api import create_app


@pytest.fixture(scope="session")
def postgres():
    with local_database() as (admin, player):
        yield SimpleNamespace(admin=admin, player=player)


@pytest.fixture
def api(postgres):
    tokens = {secrets.token_urlsafe(): uuid4() for _ in range(2)}
    first, other = tokens.keys()
    with TestClient(create_app(postgres.player, tokens.get)) as client:
        client.headers["Authorization"] = f"Bearer {first}"
        yield SimpleNamespace(
            client=client,
            owner=tokens[first],
            other=tokens[other],
            second={"Authorization": f"Bearer {other}"},
            postgres=postgres,
            tokens=tokens,
        )
