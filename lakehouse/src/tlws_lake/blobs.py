"""Release publication on Azure Block Blobs. Authentication lives in the job, outside this adapter."""

import re
from dataclasses import dataclass

from .publish import Conflict


@dataclass
class Blobs:
    container: object

    @classmethod
    def connect(cls, account, credential):
        from azure.storage.blob import ContainerClient

        if not re.fullmatch("[a-z0-9]{3,24}", account):
            raise ValueError("Invalid release account")
        if credential is None:
            raise ValueError("A service credential is required")
        return cls(
            ContainerClient(
                account_url=f"https://{account}.blob.core.windows.net",
                container_name="releases",
                credential=credential,
            )
        )

    def get(self, key):
        from azure.core.exceptions import ResourceNotFoundError

        try:
            download = self.container.download_blob(key)
            # The condition for our next write must be from the very same download.
            return download.readall(), download.properties.etag
        except ResourceNotFoundError as exc:
            if exc.error_code != "BlobNotFound":
                raise
            return None, None

    def put(self, key, data, expected=None):
        from azure.core import MatchConditions
        from azure.core.exceptions import ResourceExistsError, ResourceModifiedError
        from azure.storage.blob import ContentSettings

        pointer = key == "current.json"
        if expected is not None and not pointer:
            raise Conflict("Only current.json may be replaced")
        options = (
            {"etag": expected, "match_condition": MatchConditions.IfNotModified, "overwrite": True}
            if expected is not None
            else {"overwrite": False}
        )
        settings = ContentSettings(
            content_type="application/json",
            cache_control="no-cache" if pointer else "private, max-age=31536000, immutable",
        )
        try:
            self.container.upload_blob(key, data, content_settings=settings, **options)
        except (ResourceExistsError, ResourceModifiedError) as exc:
            raise Conflict(key) from exc
