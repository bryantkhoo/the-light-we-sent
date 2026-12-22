# Databricks notebook source
# The wheel and Blob client are task libraries. Only the publisher receives this credential.
import json

from tlws_lake.blobs import Blobs
from tlws_lake.jobs import workspace
from tlws_lake.release import publish_job

widget = dbutils.widgets.get  # noqa: F821
tables = workspace(widget("catalog"), widget("target"), spark)  # noqa: F821
if widget("credential") != f"{tables.catalog}_blob":
    raise ValueError("Wrong service credential for this catalog")
token_provider = dbutils.credentials.getServiceCredentialsProvider(widget("credential"))  # noqa: F821
store = Blobs.connect(widget("release_account"), token_provider)
with store.container:
    result = publish_job(
        tables, store, widget("action"), widget("prefix"), widget("snapshot"), widget("generation")
    )
print(json.dumps(result))
