# Local development and Azure Databricks

The game should run from a published data release on a laptop. A scheduled Azure job can produce the same release at larger scale. This is a design proposal. No resources have been provisioned.

## Data flow

```text
NASA / Gaia / telescope files
  → raw snapshots and source manifest
  → Bronze → Silver → Gold Delta tables
  → validate puzzles and generate a versioned release
  → local assets or Azure Blob Storage → browser
                                            ↕
                                 local save or game API
                                            ↕
                                  PostgreSQL / Lakebase
```

Start with static files and a local save. Consider React, TypeScript and Three.js for the browser. Add a FastAPI service and transactional storage when cross-device saves justify them. Keep credentials out of browser assets.

## Learning roadmap

| Deliverable | Local exercise | Azure Databricks exercise |
| --- | --- | --- |
| Source history | Python download with checksum and retrieval time | Lakeflow Jobs, ADLS Gen2, Auto Loader for new landed files |
| Reliable catalogue | PySpark and Delta Lake, duplicate and unit tests | Declarative pipelines, expectations, quarantine and Unity Catalog lineage |
| Atlas and puzzle set | Transform coordinates and prepare validated time series | Spark joins, query plans, SQL dashboards and profiling |
| Optional estimates | MLflow comparison against a simple baseline | Register a model, evaluate on held-out stars and run batch inference |
| Release | Generate JSON, binary star tiles and test fixtures | Publish immutable blobs after quality checks and monitor job cost |
| Optional persistent play | PostgreSQL for correspondence and save state | Lakebase for transactions and a separate analytics ingestion job |

The lakehouse stores analytical history. Lakebase is optional operational storage. Normal play should not start a SQL warehouse or require an inference endpoint.

## Reproducible releases

Write a manifest with release ID, source versions, attribution, file hashes, schema version, generator version, model versions and compatible narrative versions. Publish the manifest last. Retain immutable assets referenced by saves, independently of Delta history retention.

A save records the manifest ID, seed, story version, location, clock, pending mail, choices and evidence references. Reopening it after a catalogue refresh must reproduce the same observations. On a missing release, explain which version is required and preserve the save.

## Deployment and cost controls

Use Terraform for Azure resources, identity, storage permissions and workspace configuration. Use Databricks bundles for jobs and pipelines. Keep local tests independent of remote compute. Test managed permissions, runtime compatibility and deployment separately in Azure.

Start with weekly source checks. Process changes only. Refresh Gaia on relevant releases and train models only after a meaningful input change. Use terminating jobs, warehouse auto-stop, budget alerts and run-level cost tracking. Alerts do not cap spend. Check regional rates and service availability before deploying. Keep the first playtest free of Azure dependencies.
