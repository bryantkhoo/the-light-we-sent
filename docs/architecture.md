# The Light We Sent · Technical architecture

**First Light runs locally.** The browser loads the [r001 dataset](release.md), simulates the mission, and saves each journey in IndexedDB. A [local PySpark and Delta lakehouse](../lakehouse/README.md) can regenerate the science data and build a separate research survey. See [the actual M10 results](lakehouse-run.md). The diagram describes the future Azure target with managed Delta and Lakebase. No Azure infrastructure has been deployed.

**Design constraint.** A player must be able to investigate a planet, advance the clock and read a letter while Databricks jobs and SQL warehouses are stopped. A failed catalogue refresh must leave current campaigns playable.

[System boundaries](#system-boundaries) · [Local development](#local-development) · [Data engineering](#building-the-universe) · [ML and simulation](#models-and-simulations) · [Publishing](#release-contract) · [Saves](#campaigns-and-lakebase) · [Operations](#deployment-and-operations) · [Verification](#delivery-and-verification)

## System boundaries

```mermaid
flowchart TD
    Src["NASA Exoplanet Archive · Gaia · Kepler · TESS"] --> Land["ADLS Gen2 landing files"]
    Story["Authored letters and scenario definitions"] --> Pack
    subgraph lake["Azure Databricks · Lakeflow Jobs · Unity Catalog"]
        Ingest["Auto Loader and FITS readers"] --> B["Bronze · source snapshots"]
        B --> S["Silver · validated observations"]
        S --> G["Gold · planet profiles, star tiles, puzzles"]
        S --> ML["Optional MLflow training and batch inference"]
        ML --> G
        S --> Sim["Seeded scenario tests"]
        Sim --> G
        G --> Pack["Validate and package release"]
        G --> SQL["On-demand SQL and AI/BI dashboards"]
        Events["Minimised gameplay events"] --> SQL
    end
    Land --> Ingest
    Pack --> Blob["Azure Blob Storage · immutable game releases"]
    Blob --> Game["Browser · renderer, instruments, clock, Atlas"]
    Game <-->|Authenticated saves| API["FastAPI game service"]
    API <--> DB["Lakebase PostgreSQL · campaigns and letters"]
    DB -.->|Optional scheduled export| Events
```

Bronze, Silver and Gold are Delta tables backed by ADLS Gen2. Unity Catalog governs access to the analytical tables, volumes and registered models. Publish only approved game files into a separate serving container. The browser never needs access to the lakehouse, a SQL warehouse or database credentials.

| Responsibility | Owner | When it runs |
| --- | --- | --- |
| Reconcile scientific records, prepare puzzles and publish a release | Lakeflow Jobs and Spark | On changed inputs or an explicit rebuild |
| Render orbits, align curves, schedule messages and record choices | Browser game engine | During play, including offline play with cached assets |
| Authenticate players and commit cloud saves | FastAPI and Lakebase | On sign-in, load and save |
| Explore quality, model accuracy, costs and optional playtest results | Databricks SQL and AI/BI | During analysis sessions |

### One discovery from telescope to letter

1. A job downloads a Kepler light curve. Bronze records its archive ID, file digest and original time reference. Silver masks bad samples and normalises the valid flux while preserving gaps.
2. Gold selects a usable sequence with several dips, an accepted trial-period range and a reference to the source. An unrelated star can appear as a labelled calibration exercise.
3. The publisher exports a compact series. The browser folds it as the player adjusts the period. The chart updates at interaction speed without a round trip to Spark.
4. The Atlas records a **candidate period**. An authored atmosphere exercise uses a separate simulated spectrum. Neither observation establishes a surface ocean.
5. Lumen can attach a reconstruction to Amara's letter. The game records the evidence IDs, chosen wording and delivery time in one save. A later NASA correction can update a new release without rewriting that letter.

## Local development

First Light implements the client path. A designer can [run the episode](../README.md#run-locally) without Spark. The development server is bound to loopback. Production files can be served by any local static server at its web root. Use a dedicated origin for First Light since its service worker controls that origin.

```mermaid
flowchart LR
    raw["Reviewed catalogue and FITS extracts"] --> checked["Local release checks"]
    story["Authored story and simulations"] --> checked
    checked --> build["Vite build with local art and fonts"]
    build --> server["Local static server"]
    server --> sw["Integrity-checked offline copy"]
    sw --> game["Browser · React and Canvas"]
    game <--> state["One deterministic campaign clock"]
    game --> worker["Terrain worker"]
    state <--> save["IndexedDB · one record per journey"]
    save <--> backup["Local JSON backups"]
```

The worker caches assets only. The browser replays the rules to validate a loaded save. Each write checks the previous revision in one IndexedDB transaction. The transaction publishes a report, its dated attachments and the new scene together. If two tabs diverge, the player can load the newer record or preserve the other journey as a separate copy. [Recovery and import](gameplay.md#local-saves-in-first-light) cover cases where storage is unavailable.

M10 reproduced the shipped release locally. The [Databricks jobs](../lakehouse/databricks/README.md) and [Terraform design](../infra/README.md) support local rehearsal. The live part of M11 requires explicit deployment direction.

| Layer | Local implementation | Azure target |
| --- | --- | --- |
| Client | React, TypeScript, Vite, layered sprites and software-rendered globes | Static web hosting, proposed Azure Static Web Apps |
| Game assets | Pinned JSON, binary star records, six illustrations and generated audio | Versioned Azure Blob objects |
| Game state | IndexedDB first, then FastAPI and PostgreSQL via Docker Compose | Authenticated FastAPI service and Lakebase |
| Processing | Python, local PySpark, open-source Delta Lake on disk | Azure Databricks compute and ADLS Gen2 |
| Orchestration | Python entry points and fixture tests | Lakeflow Jobs and Spark Declarative Pipelines |
| Exploration | DuckDB over exported Parquet, local MLflow | Databricks SQL, managed MLflow and Unity Catalog |
| Internal tools | Local reports | AI/BI dashboards and optional Databricks Apps research console |

**Client path.** The game bundles three destinations, the CAL-01 practice curve, an observational Kepler exercise, simulated spectra, correspondence and attribution. The web build caches its assets on first load. Export before clearing browser storage. Private notes are included in the backup.

**Data path.** Keep transformations as functions of input DataFrames. Map logical table names to local Delta paths or Unity Catalog tables in adapters. Run a tiny input snapshot through ingestion, validation, transformation and export. Compare stable IDs, null handling and numeric tolerances against the fixture contract.

**Service path.** The [optional FastAPI service](../service/README.md) runs against a local PostgreSQL database, either embedded for tests or via Docker Compose. It uses the TypeScript game engine in a private Node.js process. It has no connection to browser saves unless someone explicitly prepares and imports a separate copy. Cloud-only tests cover Auto Loader checkpoints, managed expectations, permissions and job identity. Databricks Connect uses remote compute and is unnecessary for offline work.

## Building the universe

### Sources and cadence

| Source | Ingestion strategy | Change policy |
| --- | --- | --- |
| NASA composite planetary parameters | Manual Python TAP query to a dated CSV snapshot | Compare content and schema with the last complete snapshot |
| Gaia | Select nearby stars and required columns from a named release | Rebuild affected star tiles when the release or selection changes |
| Kepler and TESS | Download selected FITS products by observation ID | Reprocess new products or revised quality masks |
| Authored content | Versioned dialogue, chapter constraints and simulated spectra | A story-only change can reuse validated scientific tables |

Each landing record includes source URL, query or product ID, retrieval time, checksum, source release and attribution. Auto Loader watches newly landed files. A Python reader extracts arrays and quality flags from FITS files. The bundle uses one binary-file stream over the landing tree with its own checkpoint and an available-now trigger. Identical snapshots can arrive at different paths, so deduplicate by source and content before updating current records.

### Table contracts

Proposed Unity Catalog namespace is `ark.<schema>.<table>`. The [science specification](science.md) defines equations, units and evidence labels.

| Table | Row grain | Key responsibility |
| --- | --- | --- |
| `bronze.source_files` | One source product and digest | Preserve retrieval metadata and raw file pointer |
| `bronze.nasa_exoplanets` | One source row per snapshot | Preserve original fields and reported uncertainties |
| `silver.planets` | One canonical planet | Resolve aliases, mass provenance, units and host identity |
| `silver.observation_history` | One property revision per object and source | Retain prior values, limits, citations and validity intervals |
| `silver.stars` | One resolved stellar source | Store coordinate epoch, distance method and match confidence |
| `silver.light_curves` | One ordered segment per product | Keep timestamps, normalised flux, quality flags and gaps |
| `silver.rejected_observations` | One rejected input and reason | Support inspection and reprocessing |
| `gold.planet_profiles` | One planet per release | Expose gravity, distance, evidence status and provenance |
| `gold.star_map` | One star per release and detail level | Compute Cartesian position and spatial tile |
| `gold.discovery_missions` | One eligible puzzle and target | Specify evidence, tolerance, prerequisites and fallback |
| `operations.asset_releases` | One release attempt | Track input versions, checks, output manifest and publication status |

**Quality rules.** Missing mass stays unknown and can become a research opportunity. Quarantine a negative radius. Keep ambiguous Gaia matches out of the spatial index. Never infer a retraction from an incomplete fetch. Stop publication if required columns disappear, puzzle references break or a chapter lacks enough eligible targets.

**Updates.** Resolve duplicate source rows before a Delta MERGE. Append a revision only when a property changes. Use Change Data Feed where enabled to rebuild affected profiles, tiles and puzzles. If the feed has expired, rebuild from a complete snapshot. Delta time travel supports investigation within retention limits. Preserve release files separately for long-lived saves.

### Lakeflow job dependencies

```mermaid
flowchart LR
    A["Check sources"] --> B["Land changed products"]
    B --> C["Validate Bronze and Silver"]
    C --> D["Profiles and positions"]
    C --> E["Light curves and puzzles"]
    C --> F["Evaluate need for ML refresh"]
    F --> G["Approved estimates or unknowns"]
    D --> H["Assemble Gold and test chapter routes"]
    E --> H
    G --> H
    H --> I["Stage and validate assets"]
    I --> J["Publish manifest and update current release"]
```

Run independent source tasks concurrently. Pass snapshot IDs to downstream tasks. Retry transient fetch failures with limits. Repair failed tasks against the same inputs. When sources, story, pipeline and approved model versions are unchanged, skip publication. A failed run leaves the last good manifest active.

## Models and simulations

First Light can ship with no trained model. Introduce each experiment only when its output can be evaluated independently of the game.

| Experiment | Training or test design | Output |
| --- | --- | --- |
| Estimate missing mass | Compare a mass–radius baseline with tree models. Exclude radius-derived labels and mass-derived inputs. Split by host star. | Batch estimates with uncertainty and model version, alongside the original value |
| Classify transit candidates | Hold out entire stars. Compare periodicity features against historical dispositions. Track precision and recall by noise level. | Optional post-puzzle comparison of Lumen's interpretation with the player's |
| Test campaign reachability | Vary route, noise seed, optional observation windows and message dates. Check every route has a defensible conclusion. | Coverage report and reproducible cases for writers to inspect |

Track training snapshots, code versions, parameters, metrics and artifacts in MLflow. Register a model in Unity Catalog after review. Pin a specific approved version for batch inference. If a candidate regresses, keep the compatible approved version or leave estimates unknown. Never overwrite reported science with a prediction.

For distributed simulation, partition independent scenarios by route and seed. Aggregate counts and keep failing examples instead of storing every clock tick. Benchmark Python against Spark before scaling. Inspect shuffle, skew and task duration in Spark UI. A small catalogue alone is unlikely to justify a cluster.

## Release contract

**Local implementation.** M10 rebuilds `planets.json`, `stars.json`, `kepler.json` and `manifest.json` from pinned table versions. These filenames and the [44-byte star records](release.md) match the game. `provenance.json` accompanies the immutable local copy. The story and simulated traces remain versioned TypeScript. The portable DuckDB file and HTML observatory only read the research export. Batch estimates stay in MLflow. The separate files below describe a possible larger release.

Each release lives under an immutable prefix such as `releases/r001/`. The following names are proposed interfaces between data engineering and the game.

| File | Producer | Reader |
| --- | --- | --- |
| `planets.json` | Gold profiles with stable IDs and property-level evidence | Orbit and Atlas |
| `stars/<tile>.bin` | Star map exporter with documented byte order, scale and ID index | Map renderer loading nearby tiles on demand |
| `missions.json` | Chapter eligibility checks and authored rules | Campaign director |
| `observations/<id>.json` | Validated curves and separately labelled synthetic spectra | Scientific instruments |
| `predictions.json` | Optional batch inference | Estimated properties in the Atlas |
| `story.json` | Versioned dialogue and relationship conditions | Inbox and internal monologue |
| `manifest.json` | Release job | Loader and save compatibility checks |

Example evidence record for a synthetic exercise, with illustrative values only.

```json
{
  "evidence_id": "demo-spectrum-07",
  "target_id": "fixture-world-3",
  "property": "water_vapour_feature",
  "value": "possible",
  "status": "simulated",
  "source_id": "authored-spectrum-v1",
  "permits_ocean_claim": false
}
```

1. Stage assets under a new release ID. Validate file schemas, asset hashes, attribution, references and playable routes. Test that the smallest supported client can load the bundle.
2. Write the manifest last. Include source snapshots, Delta versions, schema and engine compatibility, story and generator versions, optional model versions, asset sizes and digests.
3. Update a small `current.json` pointer conditionally to avoid concurrent publishers overwriting each other. Give this pointer a short cache lifetime. Cache immutable assets by version.
4. Resolve the pointer only for a new campaign. An existing save requests its pinned manifest. Roll back new starts by restoring the previous pointer. On a missing release, preserve the save and offer a retry or explicit migration.

## Campaigns and Lakebase

The [tested local schema](../service/migrations/001_campaigns.sql) uses PostgreSQL transactions. Lakebase is the proposed managed database. Keep the scientific archive in the lakehouse. A campaign stores references to the selected observations and its own changing state. Each table includes the player ID in its keys and enforces row-level security. Notebook content remains local. There is no analytics outbox in this version.

| Relation | Identity | Contents |
| --- | --- | --- |
| `campaigns` | campaign ID | Owner, revision, release ID, seed, story and simulation versions, location, clocks and route |
| `evidence` | campaign ID, evidence ID and revision | Snapshot of the trace, interpretation, status and prior evidence link |
| `letters` | campaign ID and letter ID | Sender, recipient, recording time, emission, delivery, status and attachment |
| `actions` | campaign ID and client action ID | Committed choice, resulting revision and remembered callback |
| `event_outbox` (future) | event ID | Optional minimal analytics event and export status |

### Sending a letter

1. Preview the delivery date using the [clock rules](science.md). Reading or composing advances no time. A letter to stationary Earth from 12 light-years away takes 12 years.
2. In the optional service, submit the action ID, expected revision and a typed choice. Derive ownership from the authenticated session. Rebuild the letter from the verified campaign, its story version, evidence and draft controls. Reject client-supplied wording or dates.
3. In one transaction, check for a prior receipt, guard the campaign revision, record the choice, enqueue the letter and update the save. Retry of the same action returns the original receipt. A conflicting revision requires reloading before choosing again.
4. On time advancement, process arrivals once in time order with a stable ID tie-breaker. Recompute outstanding Earth-to-Lumen interceptions after route changes. In-game years can pass in seconds. No wall-clock scheduler sends messages.
5. Use equivalent IndexedDB transactions offline. For the first cloud version use explicit import into a new campaign. Avoid silently merging two diverged histories.

### From play back to the lakehouse

If playtest analytics are enabled, export a minimal set of events on a schedule, deduplicate on event ID and acknowledge only after durable ingestion. Keep private letters, free text and account details out of analytics. Aggregate completion by release, time spent on puzzles and choices to observe again. Use these results to tune later releases.

The game reads Gold data from release files. A Lakebase synced table could later serve a searchable online catalogue if measured demand justifies a second copy. Static publication already handles the normal read path.

## Deployment and operations

| Tool | Responsibility |
| --- | --- |
| Terraform with AzureRM and Databricks providers | Separate environment configuration, resource groups, ADLS, release storage, workspace, access connector, managed identities, Unity Catalog locations and grants, budgets and monitoring |
| Databricks Declarative Automation Bundles | Jobs, pipeline definitions, Python artifacts, dependencies, run identities and environment parameters |
| Application deployment | Build static client and publish compatible engine versions. Deploy FastAPI separately, for example on Azure Container Apps. Apply versioned PostgreSQL migrations before enabling cloud saves. |
| GitHub Actions | Run fixtures and contract tests, validate Terraform and bundles, review plans and promote a tested release through development and demo environments |

The [two Terraform roots](../infra/README.md) separate Azure resources from workspace permissions. In the demo design, the publisher sees one approved package table, its own log and a service credential limited to the release account. It cannot query the raw catalogue. Each environment uses separate state and identities. The local plan checks use provider mocks.

Keep Azure credentials out of the repository. Use workload identity federation for CI where supported. Give ingestion write access to landing and Bronze, transformation jobs access to their input and output schemas, and the publisher read access to approved packages plus write access to the serving container. Restrict public access to intended game assets. Keep the API database role separate from analytics and migrations.

### Costs and observability

- Size the first job from the [local run](lakehouse-run.md). The two programs shared 89.35 MB of original inputs. The Delta tables took 17.28 MB locally. The four flight data files totalled 471 KB. The compressed playtest with art, code, fonts and a sample save took 13.12 MB. The research catalogues stay off the player download path.
- Keep jobs manual until the live workload and cost are known. Start SQL warehouses for analysis and enable auto-stop. Batch predictions avoid a persistent serving endpoint. Evaluate Lakebase autoscaling, idle costs, connection behaviour and cold-start latency in the chosen region.
- Estimate monthly compute by summing DBUs consumed times the applicable rate for each workload. Add VM charges for classic compute, database and application hosting, storage, network and monitoring. For illustration, 20 job DBUs at USD 0.45 and 20 SQL DBUs at USD 0.70 total USD 23 before other services. Verify regional rates using [Azure pricing](https://azure.microsoft.com/en-us/pricing/details/databricks/). This example is not a monthly cap.
- Tag runs by environment and release. Reconcile Databricks billing system tables with Azure Cost Management. Track cost per successful publication, idle spend and bytes downloaded per session. Configure budget alerts separately from compute limits.
- In an on-demand Mission Control dashboard, show source age, rejected rows, unmatched hosts, puzzle coverage, last good release and failed tasks. Link anomalous releases to run IDs and Unity Catalog lineage. Preserve record-level sources in exported evidence.

## Delivery and verification

| Stage | Learning objective | Exit test |
| --- | --- | --- |
| 1 · Offline First Light | Game and data contracts | Complete two routes with no Azure credentials. Reopen a save mid-journey without duplicate mail. |
| 2 · Local data build | Delta, PySpark and quality checks | Replay an identical snapshot with no duplicate facts. A corrected measurement creates one historical revision. |
| 3 · Azure lakehouse | Terraform, Unity Catalog, Lakeflow and release automation | Compare local and cloud records, deny unauthorised reads and inject a bad source file. The previous release stays playable. |
| 4 · Cloud saves | FastAPI, Lakebase and transactions | Retry a send, submit conflicting revisions and load on another device. One letter survives and another user cannot read it. |
| 5 · Scale experiments | MLflow, Spark, SQL and cost reporting | Reproduce a held-out evaluation, compare local and distributed runs, and report measured cost per release. |

React, Canvas and a terrain worker render the local episode. The [measured rebuild](lakehouse-run.md) and [PostgreSQL transfer](../service/README.md#check-a-journey-from-browser-to-postgresql-and-back) cover the local parts of this table. Region, public hosting, identity and service sizing still need a measured demo workload.

## Runtime state for the signature mechanics

| Data | Stable key | Restore behaviour |
| --- | --- | --- |
| Signal | campaign, message ID | Keep origin, emission, route version and receipt. Derive the ring from time. Replays are read-only. |
| Observation layer | campaign, target, revision | Keep evidence IDs, status, missing regions, model seed and preceding revision. Select the correct historical layer on reload. |
| Earth event | story version, event ID | Keep the authored local occurrence, its outbound message and separately recorded receipt. Advance the Earth timeline even without player mail. |
| Learning preferences | local profile, concept ID | Store offered topics, opt-out and accessibility preferences independently of campaign reset. |
| Personal notebook | campaign, note ID | Store annotations and pins locally with evidence links. Keep original evidence immutable. Exclude notes from analytics. |

Bundle the offline guide and concept IDs with a compatible story release. Persist event processing, cursor and queued mail atomically. At equal timestamps apply dated changes on Earth before selecting the reply variant, then order independent events by stable ID. Store an authored response at Earth receipt. Expose its contents only on arrival at Lumen. Preview and guide code operate on a copy of the state and cannot write receipt records.

A save export includes personal notes only with a clear disclosure. Keep user preferences separate from imported saves. The offline game derives a view of known information for UI, guide, searches and accessibility text. Do not expose undiscovered story through those views.

### Planet and sky exports

Build [planet render profiles](planet-generation.md) from Gold properties and references. Include the profile in the planet export. For each offline route, select stars using distances and apparent brightness at the destination. Include a margin outside the camera view, preserve stable source IDs, publish catalogue epoch and document omissions. Cache the Sun separately. Derive camera-relative directions in the browser. Keep any artistic background layer separate from selectable sources.
