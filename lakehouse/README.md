# First Light · science lake

The player sees three planets. The research build lets you investigate the catalogue they came from. Both builds run locally. No part of this project needs a running cluster to serve a player.

| Program | What goes in | What comes out |
| --- | --- | --- |
| `flight` | The three reviewed NASA composite rows, the selected Gaia DR3 field and one Kepler Q0 product | Exact reader-compatible `r001` files. Only this program can update a local release. |
| `survey` | Every row and column of NASA `pscomppars`, the Gaia selection, Kepler and two TESS Sector 1 light curves | Research profiles, a local MLflow experiment and an interactive observatory. This program cannot publish to the game. |

For the separate Azure preparation and offline Blob rehearsal, see [the Databricks job guide](databricks/README.md).

## Run it

Use a POSIX machine or WSL with [uv](https://docs.astral.sh/uv/), Python 3.12 and a JDK supported by Spark 4 (17 or 21). Allow several gigabytes for development dependencies. From the repository root, keep the data directory outside Git. The commands below leave the packaged game unchanged.

```bash
cd lakehouse
uv sync --locked --extra local --extra test
source .venv/bin/activate
export TLWS_LAKE="$HOME/first-light-lake"
tlws-lake jars
pytest -q
flight=$(tlws-lake collect flight)
tlws-lake build "$flight" --publish-local r001
tlws-lake verify "$flight"
tlws-lake current
survey=$(tlws-lake collect survey)
tlws-lake build "$survey"
tlws-lake verify "$survey"
tlws-lake train "$survey"
tlws-lake report "$survey"
```

`jars` downloads two checksum-pinned Maven artifacts. Only installation, `jars` and archive collection need the internet. The tests generate their own observations. Set `TLWS_JARS` to reuse a verified jar directory. The environment variable `TLWS_SPARK_UI=true` enables a local Spark UI for a build. Use one writer per data root. The CLI serialises local builds with a file lock.

Open `$TLWS_LAKE/reports/$survey/observatory.html`. In the same directory, open `first-light.duckdb` with DuckDB or read the seven Parquet files. [Try these queries](src/tlws_lake/queries.sql). To rerun the export, choose a new directory with `--out`. The export protects any queries or tables you added to the existing DuckDB file.

To test the exported survey offline and make the derived-data ZIP, return to the repository root. The browser test uses the game’s npm dependencies and Playwright Chromium. Set `CHROMIUM_PATH` for a system Chromium.

```bash
node scripts/check-observatory.mjs "$TLWS_LAKE/reports/$survey/observatory.html"
python scripts/pack-science.py "$TLWS_LAKE" "$survey" ../Observatory.zip
```

## Trace one letter

The [Why is Amara 47? notebook](../notebooks/why-47.ipynb) uses the same PySpark and Delta installation as the pipeline. It reads a completed flight snapshot. No browser save or MLflow installation step is needed. The [worked example](../docs/lakehouse-run.md#from-a-star-to-a-birthday) includes a spoiler for the Ross 128 b route.

Set `TLWS_LAKE` to the lake root, such as the top-level `First-Light-Lake` directory extracted from the private backup. Use the local environment above and point `TLWS_JARS` to your pinned jars if you keep them elsewhere. Open the notebook with a Python kernel in this environment. To launch a local JupyterLab with the project dependencies from `lakehouse/`, run

```sh
uv run --locked --extra local --with jupyterlab jupyter lab --ip 127.0.0.1 --notebook-dir=..
```

Leave `catalog` empty. Check the snapshot ID against `index.json` in a restored copy or `tlws-lake current` in a new build. Run the cells in order. The last code cell stops the local Spark session. Change `extra_years` to explore another delay without running the pipeline again.

For a future managed run, use a Databricks notebook with the project wheel and an existing Spark session. Supply an explicit catalog and completed flight snapshot. The reader needs `USE CATALOG`, `USE SCHEMA` and `SELECT` on the corresponding objects. The tables are `operations.snapshots`, `bronze.source_files`, `silver.stars`, `gold.planet_profiles` and `gold.discovery_missions`. The notebook is outside the job bundle. Only the local path has been exercised.

## Inspect the pipeline

1. [Collect](src/tlws_lake/landing.py) streams bounded HTTPS responses from the two TAP services and MAST. The survey runs separate count queries. Every CSV row must have the expected width. Identifiers remain strings. The original files live at `landing/<source>/<sha256>/`. Receipts record query, size, digest, UTC time, credit and terms. Content determines snapshot identity. A duplicate fetch reuses its receipt.
2. [Bronze](src/tlws_lake/bronze.py) indexes the files, original scientific fields and line numbers. The complete NASA response stays in landing. [FITS extraction](src/tlws_lake/extract.py) verifies every HDU checksum and checks target, release, time reference and flux units before extracting samples. Different missions use different reference dates and quality columns.
3. [Silver](src/tlws_lake/silver.py) links reviewed aliases to stable archive IDs, retains property-level errors, limits and sources, and quarantines invalid or ambiguous inputs. A missing value is unknown. An interval closes only when a later accepted revision changes that field. The [Delta merge](src/tlws_lake/store.py) commits both sides of the change together. A missing row never retracts a measurement. Curves preserve source indices and mask flagged or nonfinite samples. Relative flux divides valid observations by the segment median.
4. [Gold](src/tlws_lake/gold.py) derives positions in parsecs, two map detail levels, angular size, gravity and evidence status. It skips point gravity for minimum masses or limits. The closest three systems are not selected automatically. Three reviewed planet and host pairs must agree with the game. A second implementation checks all six possible report timelines and the Kepler period. Simulated spectra cannot justify an ocean claim.
5. [Operations](src/tlws_lake/pipeline.py) records the exact Delta versions after the chapter checks. Read only completed snapshots. Interrupted writes can be repaired against the original snapshot. Re-running a completed build uses its saved versions. The current implementation rebuilds the small selection when inputs change. Change Data Feed is enabled and exercised for revision auditing. Incremental tile rebuilds are a later optimisation.
6. [The writer](src/tlws_lake/assets.py) serialises the three profiles, star positions and original Kepler samples from the pinned tables. It compares all four hashes to the [reader contract](src/tlws_lake/flight.json). The catalogues retain the historical reader’s format and retrieval metadata. New story text is versioned separately. [Publication](src/tlws_lake/publish.py) verifies the staged files and writes the reader manifest last. `provenance.json` adds Delta versions and sizes. Only a checked prefix can replace `current.json`. The browser still ships the approved data at build time.

## Reproduce an earlier run

Archive order can vary. The small [row index](src/tlws_lake/order.json) stores ordinal ranks, without observations. For `flight` it can restore the original CSV order **only if every byte then matches the historical checksum**. If NASA changes the values, use the original files, or use `survey` to study newer data. The browser does not depend on live retrieval.

Place copies of `pscomppars.csv`, `gaia-dr3.csv` and the original MAST filenames together for `tlws-lake collect flight --inputs /path/to/files`. For survey replays also include both TESS files and pass `--nasa-count` and `--gaia-count` from the original census. A replay supplied from disk records the import time. The pinned release keeps its original retrieval times. Run `tlws-lake build` against the printed snapshot ID to recover from an interrupted job.

For a pointer rehearsal, build the same approved data under a second immutable prefix with `--publish-local rehearsal`. Check `tlws-lake current`, then use `tlws-lake rollback --generation 2` if the current generation is 2. The pointer history is independent of the browser and never migrates an existing save. For a new scientific revision, review and version the game reader and use a separate data root. Rebuilding the same approved ID with different values is prohibited.

The game verifies the shared contract with `npm run verify:data`. If an intentional change to the authoring inputs makes it stale, review `scripts/flight.ts`, run `npm run lake:contract` and inspect the diff. The generated file contains reader settings, joins, source receipts, simulations and acceptance values. The writer never uses precomputed measurements from the browser.

### Private backup with original downloads

The smaller research ZIP omits the original files. For a local copy that can verify a build without going back to the archives, finish both programs, create both reports and stop other writers. With the local environment active, run these commands from the repository root. Use a fresh filename outside the data root and the repository.

```bash
tlws-lake report "$flight"
python scripts/pack-lake.py "$TLWS_LAKE" "$HOME/First-Light-Lake.zip"
```

Skip the report command if the flight report already exists. The [backup tool](../scripts/pack-lake.py) checks the receipts, report files, nine data checks per snapshot and current release. It keeps the committed Delta history from version zero, including files superseded by later commits. It requires the complete local log and data files. Do this before vacuuming a table or pruning the log. Machine-specific MLflow paths and executable models stay in the original environment. The metrics, residuals and predictions are JSON.

Extract into a new folder and follow [START HERE](../scripts/lake-start.txt). Keep this private copy out of source control and web hosting. The two IDs in `index.json` select the survey and the approved flight. Restoring this archive does not change the game or start an Azure job.

## Evaluation

[The experiment](src/tlws_lake/experiment.py) uses log radius alone. It excludes calculated radii, derived masses, minimum masses and limits. Host IDs assign all siblings to the same split. Fit a power law and a random forest on training hosts. Calibrate the 90% prediction intervals with the maximum absolute log residual per independent calibration host. Evaluate on the held-out hosts once. The experiment records the data and code digests, settings, fitted models, residuals, estimates and metrics in a local SQLite-backed MLflow store. The JSON summary sits under `mlflow/<snapshot>.json`. Load only trusted model artifacts.

No experimental result is promoted. The calibration exercise is unrelated to any destination. TESS records stay in the research report. [Measured results, caveats and evidence](../docs/lakehouse-run.md).

## Sources and rights

See [the game credits](../public/credits.txt) and [source and licence details](../docs/release.md#permissions-and-attribution). This noncommercial prototype uses [NASA Exoplanet Archive](https://doi.org/10.26133/NEA13), [Gaia DR3](https://doi.org/10.1051/0004-6361/202243940) from ESA/Gaia/DPAC under [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/), and public NASA Kepler and TESS products from [MAST at STScI](https://archive.stsci.edu/publishing/mission-acknowledgements). Funding for TESS is provided by the NASA Explorer Program. Changes to the Gaia selection include filtering, ordering, projection and visual mapping. Credits and terms travel with the receipts. No endorsement is implied.
