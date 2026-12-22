# M10 · local science build

On 22 December 2026 the local PySpark job recreated all four [`r001`](release.md) files from source receipts and Delta records. Every byte matched the client, including the Kepler timestamps and the star IDs. The survey built a separate research catalogue. No paid service ran.

[Rebuild the lake and inspect the source code](../lakehouse/README.md) · [SQL examples](../lakehouse/src/tlws_lake/queries.sql) · [Reader inputs and acceptance hashes](../lakehouse/src/tlws_lake/flight.json)

[![Interactive offline survey of measured planet masses and radii](screenshots/revision/observatory.png)](../lakehouse/README.md)

## From a star to a birthday

[Why is Amara 47?](../notebooks/why-47.ipynb) is a read-only PySpark notebook. Open it after playing the Ross 128 b route. It follows an actual Gaia observation through to the dates in the letter. [Run it locally](../lakehouse/README.md#trace-one-letter).

<details>
<summary>See the calculation for Ross 128 b</summary>

The NASA composite record links the planet to Gaia DR3 `3796072592206250624`. Use the whole ID, without rounding. The NASA archive lists 3.37454 parsecs. The Gaia parallax is 296.3053 ± 0.0302 milliarcseconds. Inverting this precise parallax gives 3.37490 parsecs. The game keeps the archive distance for comparison and uses Gaia for both the map and the flight. At 3.26156 light-years per parsec, the unrounded estimate gives 11.00743 light-years.

Lumen arrives in 2255.04. Amara draws her whale in 2248 and its signal reaches Lumen in 2259.01. Allow one light travel time for each direction and assume Amara replies immediately.

| Choice | Lumen sends | Amara records her reply | Lumen receives it |
| --- | --- | --- | --- |
| Write immediately | 2259.01 | 2270.01 at age 28 | 2281.02 when she is 39 on Earth |
| Observe another eight years | 2267.01 | 2278.01 at age 36 | 2289.02 when she is 47 on Earth |

The notebook reads the table versions recorded in `operations.snapshots`. It checks the input digests against Bronze receipts, joins the cleaned star to the profile and recalculates all 18 dates for the six mission timelines. Vary the extra wait in the last exercise. It cannot change any letter, table or save.

</details>

## Measurement record

| Item | Result |
| --- | --- |
| Flight snapshot | `4d91073b24e2a064fc6524abed7056e9e7ea530c9801677c6d41767f59a11d18` |
| Survey snapshot | `3dff124a14a87102dc05a67db4c36ab09728115b6a50dd0f3f7673a0c3622822` |
| Verified manifest | `fa60f6b5caf94af721e9f540333d0a22fe731c6634e44e4926da5c46a7b52750` |
| Local MLflow run | `d674b9ba95c7468e93266bae8debaa6f` |
| Inputs | NASA `pscomppars`, ESA Gaia DR3, MAST Kepler Q0 DR25, TESS Sector 1 DR42 |
| Runtime | Python 3.12.14, JDK 21, PySpark 4.0.1, Delta 4.0.0. Two worker threads on one machine |
| Fresh builds from local landing | Flight 176 s with publication. Survey 211 s. Timed while other local checks used the host |
| Replays | Flight 58 s, survey 65 s, including JVM restart. Both reused the existing versions. Local pointer stayed at generation 1. |
| On disk | 89,349,570 bytes across both sets of landing objects after sharing identical inputs. 17,281,941 bytes of Delta data, logs and checksums in 14 tables. |
| Portable outputs | 471,279 bytes of game JSON including the manifest. Survey DuckDB 11,022,336 bytes. Zstandard Parquet 6,394,548 bytes. Offline HTML 2,854,336 bytes. |

The survey’s count query and download agreed on **6,488 planets in 704 columns**. The NASA response occupied 83,581,748 bytes. The original stays in landing. Bronze projects identity, method and ten properties with limits, errors and references. Silver recorded 64,880 property rows in the survey and 30 in flight. Missing data remains explicit. Neither real snapshot produced rejected catalogue fields.

Of the 6,488 planets, 278 had an unambiguous link into this **selected** Gaia field. A further 5,849 have a DR3 link outside the selection, 359 lack one and two have ambiguous host matches. The survey did not resolve those by picking the nearest coordinates. Both Gaia responses contained 7,346 identical scientific rows but in different order. The historical row index recreated the original bytes. Sky level 0 has 6,851 guide stars and hosts. Level 1 has all 7,346 usable positions. The counts overlap.

| Product | Samples | Accepted | Median e⁻/s | Days relative to BJD |
| --- | ---: | ---: | ---: | ---: |
| Kepler · KIC 11446443 | 476 | 433 | 406,167.375 | 2454833 |
| TESS · TIC 25155310 | 20,076 | 18,278 | 9,282.109 | 2457000 |
| TESS · TIC 261136679 | 20,076 | 18,264 | 1,464,602.250 | 2457000 |

The quality mask leaves 36,975 usable samples. It preserves all 3,653 excluded samples in the raw and cleaned data. None of these records measures an atmosphere at a story destination. The game’s four Kepler events independently passed the spacing check at 2.47 days and a phase tolerance of 0.032. Both the immediate and eight-year delay calculations agreed with the TypeScript reader for every route.

## Mass from radius

The experiment used 1,600 planets with reported radii and reported masses and no one-sided limits. A stable split assigned 927 hosts (1,154 planets) to training, 196 (226) to calibration and 179 (220) to testing. The model never saw another planet from a held-out host during training. The target was log₁₀ mass in Earth units. Each interval uses one calibration score per host, taking its largest absolute residual across planets.

| Candidate | Log RMSE | Median error factor | Host coverage | Planet coverage | Divide and multiply estimate by |
| --- | ---: | ---: | ---: | ---: | ---: |
| Power law | 0.4509 | 1.65 | 89.39% | 91.36% | 7.13 |
| Random forest | 0.4517 | 1.82 | 87.71% | 90.00% | 5.64 |

For an estimated ten Earth masses, the first interval covers approximately 1.4 to 71 Earth masses. That is too wide to justify a confident change to gravity or artwork. These are descriptive results from one split, subject to discovery bias and measurement uncertainty. Neither candidate is approved. Predictions for 24 missing masses with usable radii are confined to the research experiment. Seven more missing masses lack usable radii.

## Failures and recovery exercised

- Six offline Python tests covered file identity, incomplete counts, schema drift, damaged FITS, unsafe reference schemes, clocks, model exclusions and publication. Synthetic publication tests interrupted a write, raced two publishers, verified stale-generation rejection, rolled back and refused a damaged previous copy.
- A seventh test ran synthetic NASA, Gaia, Kepler and TESS products through real Spark and Delta. It quarantined a negative radius and ambiguous identities, preserved a missing mass and a negative parallax, retained flagged samples, and withheld the unreliable position from the map.
- A corrected fixture period changed from 5.0 to 5.5 days. History moved from 40 to 41 rows with 40 open intervals. The previous table version still had 40 rows. Change Data Feed showed one update preimage, one update postimage and one insert. Replays of both snapshots kept 41 rows.
- Delta-rs and DuckDB read the pinned versions independently. All nine consistency checks passed on both builds. All seven example queries ran. A clean locked install built a wheel including the contracts and report templates.
- Chromium opened the survey, disabled networking and exercised all five views at 1440 × 900 and 390 × 844. The offline report contains rounded plot data. Use Parquet, DuckDB or Delta for quantitative work.

## Verified portable lake

A [private backup](../lakehouse/README.md#private-backup-with-original-downloads) held 128 files in 38,366,586 compressed bytes. It contained seven original downloads across the two receipts, the committed Delta history, both SQL workspaces, the release pointer and files, model evaluation JSON, the PySpark notebook and source credits. The smaller research ZIP held 117 files in 26,064,291 compressed bytes and omitted the archive downloads. Both copies include local notebook and credit links. The original MLflow database and Python model binaries remain local.

An independent extraction passed the file digest list and all nine data checks on each snapshot. The reader opened all 32 versions across 14 tables and verified the files each version referenced. Twelve uncommitted Parquet parts containing zero rows were excluded. The seven example queries ran on both restored DuckDB files and all four flight assets matched `r001`. Repacking the extraction produced the same archive digest with the same Python environment. An unrelated file stayed out of the new archive. Separate trials with a shortened Gaia input, query file and planet asset each stopped before a ZIP could be written.

A second test started Spark against the extracted copy. Both snapshots reported `reused: true`. Repeating publication to the local `r001` prefix kept the pointer at generation 1. The original checksum list still passed. The notebook ran against the restored Delta tables. It read five tables and checked both timelines for all three routes. A second execution used the smaller ZIP, a local in-memory Spark catalog and five external tables pointing at the extracted Delta logs. Its versioned reads by table name gave the same dates. The caller’s Spark session stayed open. This covered the two reader paths locally. The JupyterLab command also resolved the project, PySpark and kernel in a clean environment.

Retraining in a fresh MLflow store created a different run ID. With that one field excluded, the summary matched the original. For each model the complete JSON of settings, 220 held-out errors and 24 estimates was byte-identical. This checks reproducibility with the same numerical libraries. It does not establish accuracy on a new sample.

See [the platform plan](architecture.md). Live access control, costs and Azure services remain untested.
