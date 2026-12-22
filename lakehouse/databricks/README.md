# From archive to approved release

The [bundle](../databricks.yml) has two isolated targets, `dev` and `demo`. Neither target has a schedule. The browser already has the reviewed science data. It never calls these jobs.

## How a build works

| Step | Identity and input | Output or stop condition |
| --- | --- | --- |
| Collect | `ingest` takes `flight` or `survey` from the parent build | Files under `/Volumes/<catalog>/intake/archives`. A receipt in `bronze.batches` binds the parent run ID to the exact files. Repair uses that batch. |
| Inventory | [Auto Loader](../src/tlws_lake/jobs.py) reads binary files with a bounded `availableNow` trigger | One stream for the entire landing tree. Its checkpoint and schema directory are separate from the data. Spark computes each digest from the file contents. A size, source or path mismatch stops the run. |
| Check | The ingest job reads the CSVs and FITS files, then runs the [Lakeflow SQL pipeline](quality.sql) | `quality.checked_files` joins Bronze receipts to the inventory. Missing files, duplicates, empty products and mismatched hashes fail the update. |
| Transform | `transform` reads the receipt and the materialized view with no access to the raw volume | The [same Python functions](../src/tlws_lake/pipeline.py) build Silver and Gold. `operations.snapshots` pins the versions that passed the checks. A repeat of a completed snapshot reuses them. |
| Prepare | `transform` reads the pinned versions | `flight` must reproduce every game file before writing `approved.packages`. `survey` cannot create a package. With `train=yes` it records two research baselines in the MLflow experiment. |
| Release | The separate `publish` identity can read the package and its own log | [A manual release job](release.py) stages or changes a private Blob pointer. It has no direct access to the Gold tables, raw downloads or player saves. |

The [Terraform design](../../infra/README.md) provides the volumes, the cluster policy and the role boundaries. The first build uses one small worker and driver on each active classic job cluster. One serverless, triggered pipeline checks the receipts. These limits suit the measured survey. Revisit the driver memory and file inventory strategy before increasing the source caps or telescope selection.

## Test locally

Use the [lake setup](../README.md#run-it) with Python 3.12, JDK 17 or 21 and the verified Delta jars. Add the Databricks CLI (tested on 1.33.0) and Node.js. From `lakehouse/` run

```sh
uv sync --locked --extra local --extra publisher --extra test
source .venv/bin/activate
npm install --prefix .venv/blob --no-audit --no-fund azurite@3.35.0
export PATH="$PWD/.venv/blob/node_modules/.bin:$PATH"
uv build --wheel --out-dir dist
python tests/check_bundle.py
ruff check .
pytest -q
```

[The validation script](../tests/check_bundle.py) checks the wheel against the source and runs `databricks bundle validate --strict` for both targets. It passes the CLI an isolated home, generated identifiers and a loopback server representing the current user and a workspace folder. It checks the resolved run identities, delegation, policy, dependencies, manual triggers and timeouts. It cannot verify real ACLs, runtime libraries, region features or a running pipeline.

The tests run the inventory projection, the pipeline SELECT and every expectation against local Spark. They check repaired batches, malformed products, conflicting releases and an injected failure. The [Blob tests](../tests/test_blobs.py) use the Azure SDK with Azurite in memory. They skip if Azurite or the SDK is absent. The emulator uses a new disposable local key on each run. Only the Azure job uses a Unity Catalog service credential.

### Rehearse with your two completed builds

From the earlier local build, keep `TLWS_LAKE` set and use the two printed hashes. [This test](../tests/rehearse.py) copies the Delta tables to a temporary directory, checks the original files read-only, runs the job handoff, publishes both test prefixes to Azurite and records the research experiment in a temporary MLflow store. Allow space for the copy.

```sh
TLWS_FLIGHT="$flight" TLWS_SURVEY="$survey" pytest -q -s tests/rehearse.py
```

The rehearsal with the recorded [M10 survey](../../docs/lakehouse-run.md) reproduced all four hashes. It explicitly refused the survey as a release. It logged seven publication attempts including two failures, returned to `r001` at generation 3, and reused the completed MLflow run on the second pass.

## Future workspace review

Use only after deployment approval. Keep separate state, a matching workspace profile and the `bundle_variables` output of that workspace's governance root. Map each output key to `BUNDLE_VAR_<key>`. Check that the workspace host, application IDs and catalog all match the same environment. Grant each run identity read access to the relevant notebook and wheel files under the protected project directory. Only trusted deployers should be able to change job definitions, notebooks or artifacts. Check effective run permissions separately, especially the ability to run a release.

- Use the outer **build** job. Its parameters are `program=flight` or `program=survey`, and `train=no` by default. Only a survey can train. Repair the same run to resume a batch. Recheck the raw digests if the inventory is inconsistent. Changing a measurement requires a new reviewed recipe. Never delete checkpoints to bypass an expectation.
- Before a publication, compare local and managed counts, version pins, file hashes, source terms and in-browser results. Review an exact snapshot, prefix and current pointer. Keep rollback versions and manifests for active saves. Keep the default release job inaccessible to unauthorised users.
- The **release** job requires `snapshot` and `prefix`. Use `action=stage` first. Staging writes immutable files, provenance and finally the verified manifest. It leaves the pointer alone. A separate `action=promote` needs the current `generation`, starting at 0. It also checks the actual Blob ETag. A stale generation or modified object blocks publication.
- To roll back, select `action=rollback` with the **previous** prefix, the snapshot belonging to that prefix, and the **current** generation. The job verifies the old bytes again. Rollback increments the generation. If a run is interrupted between storage and logging, read `current.json`, verify the staged objects and reconcile `publication.attempts` before retrying. The Delta log and Blob change are separate transactions.
- The browser ships a pinned data release. Publishing data in this rehearsal never replaces a game, migrates a save or exposes a container publicly. Hosting, live upgrade tests and an authenticated save client need a separate review.

## Investigate cost and failure

[The SQL query](cost.sql) accepts a workspace ID and a half-open UTC date range. Run it with a finance or platform identity allowed to read the billing system tables. It prices Azure DBUs at the effective USD list rate when each usage row started. Retractions and restatements count with their original sign. Missing prices leave the total blank. Include untagged resources in reconciliation. The result excludes VM, storage, networking, application, database and monitoring charges. Compare against Azure Cost Management and the actual contract.

For failed intake, inspect the job and pipeline history plus `bronze.batches` and `bronze.arrivals`. For failures after intake, check `operations.failures` and the latest successful `operations.snapshots`. For a failed switch, check `publication.attempts` and the current Blob. Monitor cost per successful release, including failed attempts. No cloud usage or spend was measured in this rehearsal.
