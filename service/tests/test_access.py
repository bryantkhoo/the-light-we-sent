import time
from types import SimpleNamespace
from uuid import uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from journeys.api import configured
from journeys.auth import Entra


def test_scoped_player_tokens(monkeypatch):
    tenant, audience, player = uuid4(), uuid4(), uuid4()
    policy = Entra(tenant, audience)
    test_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public = SimpleNamespace(key=test_key.public_key())
    monkeypatch.setattr(policy.keys, "get_signing_key_from_jwt", lambda _: public)
    now = int(time.time())
    valid = dict(
        iat=now - 1,
        exp=now + 300,
        iss=policy.issuer,
        tid=str(tenant),
        aud=str(audience),
        sub="local-test",
        oid=str(player),
        scp="campaigns.play",
    )

    def token(**override):
        return jwt.encode({**valid, **override}, test_key, algorithm="RS256")

    assert policy(token()) == player
    for bad in [
        token(aud="another API"),
        token(tid=str(uuid4())),
        token(iss="wrong issuer"),
        token(exp=now - 10),
        token(scp="read"),
        token(oid="anonymous"),
        "malformed",
    ]:
        assert policy(bad) is None
    monkeypatch.setenv("CAMPAIGN_DSN", "dbname=demo sslmode=disable")
    with pytest.raises(ValueError, match="TLS"):
        configured()


def test_request_boundaries_and_private_errors(api):
    client = api.client
    route = "/v1/campaigns"
    assert client.post(route, content="text").status_code == 415
    headers = {"Content-Type": "application/json"}
    assert client.post(route, content=b"x" * 65537, headers=headers).status_code == 413
    assert client.post(route, content=b'{"x":NaN}', headers=headers).status_code == 400
    assert client.post(route, content=b'{"x":1e999}', headers=headers).status_code == 400
    extra = client.post(route, json={"request_id": str(uuid4()), "notes": "test keepsake"})
    assert extra.status_code == 422 and "keepsake" not in extra.text
    assert "no-store" in extra.headers["cache-control"]
