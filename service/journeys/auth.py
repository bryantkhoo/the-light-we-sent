"""Accept delegated tokens for one Entra tenant and one API audience."""

from uuid import UUID

import jwt


class Entra:
    def __init__(self, tenant: UUID, audience: UUID):
        self.tenant = str(tenant)
        self.audience = str(audience)
        base = "https://login.microsoftonline.com/" + self.tenant
        self.issuer = base + "/v2.0"
        self.keys = jwt.PyJWKClient(base + "/discovery/v2.0/keys", timeout=4)

    def __call__(self, token: str) -> UUID | None:
        try:
            key = self.keys.get_signing_key_from_jwt(token).key
            claims = jwt.decode(
                token,
                key,
                algorithms=["RS256"],
                audience=self.audience,
                issuer=self.issuer,
                options={"require": ["exp", "iat", "sub", "tid", "oid", "scp"]},
            )
            scopes = claims["scp"]
            if (
                claims["tid"] == self.tenant
                and isinstance(scopes, str)
                and "campaigns.play" in scopes.split()
                and isinstance(claims["oid"], str)
            ):
                return UUID(claims["oid"])
        except (jwt.PyJWTError, ValueError, TypeError):
            return None
        return None
