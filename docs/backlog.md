# Development backlog · The Light We Sent

**M0–M10 and local M11 preparation complete.** [Play First Light locally](../README.md#run-locally) or read the [verified handoff](verification.md). The [human playtest](playtest.md) is still open. The live Azure demo is deferred until deployment is requested. See the [acceptance plan](first-light.md) and [build brief](build-brief.md).

## First playable encounter

- [x] **M0 · Reproducible local project** — Start here. Inspect the repository, set up the client, lock dependencies and document install, dev, test, typecheck and build commands. Add a small local fixture and offline asset policy. **Exit** A clean checkout builds and renders locally without cloud credentials.
- [x] **M1 · Time, evidence and Earth** — Requires M0. Implement the 12-light-year timeline, signal intersections, versioned evidence and pier event as deterministic functions. **Exit** Tests cover 2260 contact, 2272/2280 Earth receipt, 2284/2292 replies, the 2288 bulletin, moving receivers and a single shared endpoint.
- [x] **M2 · One complete decision** — Requires M1. Connect the Middle trace, whale drawing, sound choice, follow-up preview, signal replay and two pier variants on one route. Include a first-use offer, manual replay and a save on send. **Exit** Both branches reach a personal reply, survive reload and pass the [reference walkthrough](first-light.md#reference-walkthrough). Record the first visual comparison and continue.

## Complete First Light

- [x] **M3 · Visual foundation and opening** — Requires M2. Use the [planet and sky spec](planet-generation.md). Build the title, Lumen sprite, Earth and Venus transition from [board 01](visuals/README.md). Add keyboard focus, text layers and reduced motion. **Exit** A new player can reach the map through the two reference observations.
- [x] **M4 · Data and navigation** — Requires M3. Package a small attributed release for three real destinations. Validate units, stable IDs, licensing and manifest compatibility. Bundle a small attributed Gaia sample and test Find home. Implement route previews, travel, signal history and actual interception dates. **Exit** Three distinct selections produce correct dates. No network is needed during play.
- [x] **M5 · Investigation and Atlas** — Requires M4. Implement manual folding, the gapped example, all three spectral exercises, four visually distinct environments, size comparison and reversible model layers. **Exit** Mistaken periods get useful feedback. The Middle contradiction, labelled reconstruction and unresolved finding are playable. Pass S3.
- [x] **M6 · Correspondence and Earth** — Requires M5. Complete the three memory choices, all attachments, reply variants, letter history, dated Earth bulletin and optional leads. **Exit** Pass S1–S5 and all 18 route, window and memory combinations with exactly one personal response per send.
- [x] **M7 · Guide and personal notes** — Requires M6. Complete all [concept entries](field-guide.md), first-use preferences, sample-linked help, search, pins and annotations. **Exit** Pass L1–L5, including a full playthrough with help skipped.
- [x] **M8 · Persistence and recovery** — Requires M7. Verify atomic writes, export/import, pinned releases, missing assets, incompatible versions and duplicate actions. **Exit** Old saves retain dates, notes and evidence. Publish a synthetic sample save without personal data.
- [x] **M9 · Playable handoff** — Requires M8. Review sprites, audio, pacing, focus, contrast and both desktop sizes against the boards. Exercise the mobile feasibility checks. Run the full suite, document launch instructions, screenshots, credits, actual evidence and limitations. **Exit** First Light can be completed locally. Identify any unperformed human tests. Stop here for playtesting.

## Extension · local work and deployment preparation

- [x] **M10 · Local lakehouse** — After M9. Rebuild the curated game release with PySpark and Delta. Verify idempotent snapshots, corrections, quality checks and reproducibility. Add a measured MLflow baseline where appropriate.
- [x] **M11a · Infrastructure design** — Validate the Azure foundation and Unity Catalog roles against provider schemas and mocked plans.
- [x] **M11b · Data jobs and publication rehearsal** — Validate the Databricks bundle offline. Check package eligibility, replacement conflicts, rollback and cost queries without connecting to Azure.
- [x] **M11c · Save service rehearsal** — Test authenticated campaign writes, conflict handling, retry and recovery against local PostgreSQL.
- [ ] **M11 · Live Azure demo** — Deferred until deployment is requested. Verify identity, live Lakeflow processing, publication, rollback, cost reporting and managed Lakebase in a real workspace. Follow [the platform plan](architecture.md#delivery-and-verification).

## Session handoff

Keep the next task current. Append one row per meaningful checkpoint. If interrupted, record the exact failing check and how to resume. Avoid personal data and secrets.

| Checkpoint | Evidence or command results | Remaining work | Resume at |
| --- | --- | --- | --- |
| Pre-production | Design documents and reference boards only | Implementation and playtesting | M0 |
| M0 | Clean index checkout, npm ci, build, one unit test, Chromium local-only smoke passed | Implement the signal clock and evidence model | M1 |
| M1 | Typecheck and 9 tests pass including both 12 ly timelines, moving receiver, reception boundary and spectra | Build the first playable exchange | M2 |
| M2 | Build and 9 unit tests pass. Three Chromium tests cover both timelines with reload, signal replay, sound captions, drawing and bulletin. See [visual review](checkpoints.md) | Add the Earth and Venus opening before the encounter | M3 |
| M3 | Build, 9 unit and 4 Chromium tests pass. Keyboard opening, reduced motion, image recall and mobile framing checked | Replace the map training stop with three sourced systems and a common star field | M4 |
| M4 | Release checks, build, 14 unit and 7 Chromium tests pass. See [sources and clocks](release.md) | Finish the instruments, real calibration exercise and reversible planet models | M5 |
| M5 | Release checks, build, 18 unit and 8 Chromium tests pass including S3, archived Kepler, gapped CAL-01 and a camera reload. S3 passed after separating the terrain worker | Complete correspondence and exercise 18 combinations | M6 |
| M6 | Build and 22 unit tests pass. All 18 route, window and memory combinations in Chromium plus S1 to S5 checks passed | Finish the offline guide and per-journey notes | M7 |
| M7 | Build, 24 unit tests and 9 Chromium checks including L1–L5 passed. See [keyboard and guide review](checkpoints.md) | Protect atomic writes, validate backups and cache the release offline | M8 |
| M8 | Release checks, build, 27 unit and 11 targeted Chromium tests passed. [Offline play and recovery](checkpoints.md) include a [sample save](examples/meridian.json) | Review playability, visuals and accessibility, run the full suite and prepare the local handoff | M9 |
| M9 review | 28 unit tests, targeted Chromium checks, renderer comparison, 24 scenes at each desktop size and on a touch viewport. Eight first-pass Firefox and WebKit checks per engine. Broken then valid cache replacement preserved queued mail. See [the log](checkpoints.md) | Clean checkout regression suite, package and evidence | M9 handoff |
| M9 handoff | [e97af51](https://github.com/bryantkhoo/the-light-we-sent/commit/e97af510cf0e91b3c5eb16fa25b96cb920e30f99) · fresh build and 28 unit, 60 Chromium, 12 Firefox and 12 WebKit tests passed. [Screens, dates, M8 upgrade and ZIP check](verification.md) | Human comprehension, pacing, listening and physical device trials | Stop for playtesting |
| Score | Six movements rendered with Web Audio. Two new composition tests and four Chromium sound checks passed. [Listening and controls](art-direction.md#sound) | Human listening and device balance | Story and motion |
| Correspondence and crossing | 31 unit tests and seven Chromium checks passed, including opening, moving Gaia viewpoint, reduced motion, three arrivals, keyboard and an offline upgrade from M9 with two journeys | Recheck full episode at all screen sizes | Instruments and Atlas |
| Instruments and Atlas | 34 unit checks and 10 targeted browser checks passed, including manual Kepler spacing, preserved anchors, comparison switching, real coastline, orbit timing and the Atlas layers | First visual pass found a sound label mismatch and desktop overflow at 1440 × 810. Changes pending regression tests | Signal, pier and final visual pass |
| Signal and pier | Build 6b9c5a75db119c54 passed 34 unit and 65 Chromium tests. [Five sizes, screenshots, new sound and M9 saves](playtest-revision.md). The preview returned all 17 resources with matching hashes. | Cross-engine follow-up and human listening | Local science lake |
| Browser follow-up | 18 WebKit and 20 distinct Firefox checks passed. Firefox audio ran against a local stereo device. [Revised handoff](playtest-revision.md) | Native Safari, physical phones and human tests | M10 |
| M10 | [Measured rebuild](lakehouse-run.md). Four exact output files from real Delta, 6,488 survey profiles, Gaia, Kepler and TESS. Seven Python tests, two idempotent replays, two MLflow candidates, nine independent SQL checks per program. | Experimental estimates withheld. The public data archives can change. | M11 local preparation only |
| M11a | [Terraform checks](../infra/README.md) passed in both roots with seven mocked plan tests. | Resource creation, access denial and cost controls need a real subscription to verify. | M11b offline |
| M11b | [Offline rehearsal](../lakehouse/databricks/README.md). Both targets passed strict CLI checks. Twelve lake and release tests, a billing SQL test and the two-snapshot rehearsal passed. | Managed Auto Loader, serverless expectations, identity and live billing remain deployment checks. | M11c PostgreSQL |
| M11c | [Save rehearsal](../service/README.md). Eight tests passed on both PostgreSQL 16.2 and 17.12. Verified HTTP import, duplicate advance, replay and a 2292 arrival. Both Ross 128 b timelines, user isolation, interrupted mail and two-device conflicts passed. | No deployed identity, browser sync, token renewal or managed Lakebase. | Playtesting and optional live checks after authorization |
| M10 backup | [Private archive and restore](lakehouse-run.md#verified-portable-lake) covered all 32 Delta versions, both SQL databases and the local release. Three damaged-input trials stopped the export. The checked copy repacked byte for byte. | Regenerate the MLflow store after moving machines. | Playtest review |
| Letter replay | [The years between us](playtest-revision.md#the-years-between-us). Build `3fbda40f7f23aad9` passed 37 unit checks. The date control tracked the ship within one pixel across 14 widths. After correcting a phone label, a six-width test confirmed the image, label and dates stay separate. | Run final acceptance from the packaged files. | Verify the local handoff |
| M11c browser exchange | [Browser to PostgreSQL and back](../service/README.md#check-a-journey-from-browser-to-postgresql-and-back) passed on build `3fbda40f7f23aad9`. Two readings, the reconstruction and the letter survived. Repeating the import and advance requests kept one campaign. The original note stayed in the original browser slot. | This is an optional local file transfer test. Live sign-in and sync are outside the rehearsal. | Packaged playtest |
