# Scientific data and simulation

## Evidence contract

Each claim carries a value, unit, status, source record, release and uncertainty when available. Retain original references and upper or lower limits. Unknown values stay empty. Only display precision supported by the input.

| Status | Example | Display rule |
| --- | --- | --- |
| Reported | Catalogue orbital period | Link the source and identify the published method |
| Calculated | Distance in light-years | Show formula and inputs |
| Estimated | Mass inferred from a mass–radius model | Identify model and uncertainty |
| Simulated | Atmosphere assigned to a fictional encounter | Label as a scenario throughout play |
| Unknown | Surface water without supporting evidence | Identify a possible next observation |

Carry estimated or simulated ancestry into derived values. Keep the measured record intact. Label imagined surfaces as reconstructions, including in letters and Atlas thumbnails.

## Inputs and transformations

| Source | Working subset | Transformation |
| --- | --- | --- |
| [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) | Composite parameters, references and errors | Group hosts, retain mass provenance and validate units |
| [Gaia](https://gea.esac.esa.int/archive/) | Nearby sources with reliable distance estimates | Cross-match identifiers, check coordinate epochs and build a spatial index |
| [Kepler](https://archive.stsci.edu/missions-and-data/kepler) and [TESS](https://archive.stsci.edu/missions-and-data/tess) | Selected light curves | Apply quality masks, preserve gaps, normalise flux and validate candidate periods |
| Authored scenarios | Synthetic spectra and fictional correspondence | Version the assumptions, noise seed and expected interpretations |

Start with a small curated extract. Verify attribution and redistribution terms for each release. Use the correct observation for its host. Present an unrelated training curve as a separate calibration exercise.

## Calculation checks

- Light-years ≈ parsecs × 3.26156. One parsec should display about 3.26 light-years.
- Earth-relative surface gravity = Earth-relative mass divided by squared Earth-relative radius. Two Earth masses and two Earth radii give 0.5 g. Reject nonpositive radii. Flag minimum masses and modelled masses.
- Convert right ascension and declination to radians. With distance d, coordinates are (d cos δ cos α, d cos δ sin α, d sin δ). Check that the vector length recovers d.
- Equilibrium temperature is a model quantity. Atmospheric effects can change surface temperature substantially. Neither a temperature range nor a spectral match establishes habitability.

## Travel and mail

For the prototype use an Earth-centred frame with fixed stellar positions. Express distance in light-years and time in years. Assume constant cruise speed below light speed with instantaneous course changes. Ignore acceleration and relativistic clock differences in this approximation. Track player time separately.

Travel duration is path length divided by cruise speed. For a message sent to stationary Earth, add Lumen's distance at emission to the send year. For mail from Earth, solve for the first point on Lumen's itinerary where elapsed years since emission equal distance from Earth. Recompute pending interceptions when the route changes.

Test a probe starting 12 light-years away and receding at 0.2 light-years per year. A new Earth signal reaches it in 15 years, at 15 light-years. An immediate reply arrives on Earth 30 years after the original send. Also test the [stationary example](narrative.md).

Use full precision for scheduling and round only for display. Deliver each event once, including after saving and reloading during a journey.

## Source contracts for the first release

Use a frozen extract for a campaign. Record retrieval UTC, upstream release, table or product ID, query, licence or attribution notes, checksum and parser version in the source manifest. Retain enough information to reproduce a displayed number after an upstream correction. The [architecture](architecture.md) describes storage and publication.

| Source field | Canonical output | Handling |
| --- | --- | --- |
| NASA pscomppars pl_name, hostname | planet_id, host_id, display_name | Resolve names through a versioned alias table. Reject unresolved collisions. |
| pl_orbper, pl_orbpererr1, pl_orbpererr2 | period_days, upper_delta, lower_delta | Preserve signed errors and limit flags. Positive periods only. |
| pl_rade, pl_bmasse, pl_bmassprov | radius_earth, mass_earth, mass_method | Distinguish mass, minimum mass and mass–radius relation. Keep estimates out of measured training labels. |
| pl_eqt, pl_insol | equilibrium_k, insolation_earth | Retain reference links and modelling assumptions when available. |
| sy_dist, ra, dec | distance_pc, ra_deg, dec_deg | Preserve frame, epoch and distance citation. Use the host position for an unresolved system. |
| Gaia DR3 source_id, ra, dec, parallax, parallax_error | source_id_text, position, parallax_mas, error_mas | Export large IDs as strings. Preserve negative parallaxes as measurements. |
| Kepler or TESS TIME, PDCSAP_FLUX, PDCSAP_FLUX_ERR | time_days, relative_flux, relative_error | Preserve target, quarter or sector, cadence, units, TIMESYS and BJD reference from headers. |
| SAP_QUALITY or QUALITY | quality_bits, valid | Apply a documented mission-specific mask and retain rejected indices. |

A composite planet row can mix references. Keep references per property. Prefer a reliable catalogue cross-ID. If absent, propagate coordinates to a common epoch before positional matching. Flag crowded or ambiguous matches for review. Never silently use the nearest star. A Gaia distance override must identify the chosen estimator and source. Use an approved distance estimate for uncertain parallaxes.

### Evidence lineage

Require a stable evidence ID, target ID, property, status and source ID. A numeric claim also carries a unit, available error bounds and limit direction. A calculation lists input IDs and formula version. A scenario references its generator version and seed. Use explicit null for absent quantities. A zero is a measured or calculated number.

For a teaching example with radius 2 Earth radii and mass 2 Earth masses, gravity is 0.5 Earth gravities. If the mass is modelled, display “Estimated gravity · 0.5 g” and expose the calculation. If the only input is minimum mass, omit the point estimate in First Light. A simulated ancestor always keeps the simulation label.

## Instrument fixtures

All values in this section are synthetic regression examples. They do not describe a named exoplanet. Curated real puzzles require independent validation and a source citation.

### Calibration curve

Divide valid flux samples by their segment's positive median. Divide errors by the same factor. Retain time offsets from a documented epoch and sort by time. Do not interpolate across a gap. Preserve an unbinned series for validation if the displayed chart is downsampled.

| Day | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Relative flux | 1 | .99 | 1 | 1 | 1 | .99 | 1 | 1 | 1 | .99 | 1 |

For period P and epoch 1, phase is the fractional part of (day − 1) / P. Use floor division so phase stays in [0,1) before the epoch. Days 1, 5 and 9 coincide at P = 4. Days 3 and 7 contradict the two-day interpretation. At eight days the second dip lies halfway around the cycle.

Accept 4.00 ± 0.02 days for this fixture when the three dip centres fall within 0.011 cycles of zero using circular distance. Marking days 3 and 7 as missing permits an unresolved two-day versus four-day interpretation. In the gapped exercise, ask for another midpoint sample. Three dips alone cannot rule out eclipsing binaries.

### Atmospheric comparison

Use three teaching bands A, B and C. The water template covers A and B. An alternative template covers A and C. Values below are illustrative feature depths divided by local noise. A dash means unobserved. These are unitless exercises, not laboratory line positions.

| Route | First A / B / C | Follow-up A / B / C | Supported language |
| --- | --- | --- | --- |
| Near | 4 / — / 1 | 5 / 4 / 1 | Compatible with the water template |
| Middle | 4 / 1 / 1 | 1 / 1 / 1 | Initial feature did not repeat |
| Far | 4 / 3 / — | 5 / — / 1 | A repeats, B still needs confirmation |

For the exercise highlight features at or above 3. A stricter claim needs two covered matching bands on a trace. Missing bands never count as exclusions. Retain earlier evidence when a subsequent band is missing. This threshold is a game rule. Real identification requires a physical retrieval model and uncertainty analysis. No result unlocks “confirmed ocean”.

## Shared clock test

Use a fictional stationary destination at 12 light-years and a launch at Earth year 2200. Lumen cruises at 0.2 c for 60 Earth years. Amara is born in 2242 and sends the drawing on her sixth birthday in 2248. At emission Lumen is 9.6 light-years away. Light gains 0.8 light-years per year. Interception takes 12 years, exactly at arrival in 2260.

| Action | Send year | Earth receipt | Amara at receipt | Earliest return to Lumen |
| --- | --- | --- | --- | --- |
| Send first trace | 2260 | 2272 | 30 | 2284 |
| Wait eight years | 2268 | 2280 | 38 | 2292 |
| Extended campaign test, wait 60 years | 2320 | 2332 | 90 | 2344 |

Assume instantaneous replies and a stationary receiver after arrival. Use birthday-aligned dates in this test. Production birthdays use calendar dates. If a signal intersects a route exactly at arrival, process it once at the shared endpoint. For any other route, solve each segment in turn and reject intersections outside that segment.

### Release checks

Test missing time references, all-masked curves, zero median flux, unresolved host aliases, large integer IDs and absent error bounds. Reject invalid assets with an actionable record ID. Compare exported values and provenance with their source rows. Validate each route and each allowed letter attachment before publication.

## Signal geometry

A signal leaves the sender's position at the instant of transmission. In the simplified Earth frame, at year t its radius in light-years equals t minus the emission year. Before emission there is no wave. At emission the radius is zero. Freeze the origin even when Lumen moves on.

For a recipient moving in three dimensions, find the earliest time when the distance from the frozen origin to the recipient equals the radius. Check each segment in order. With speed below light speed, distance minus radius decreases, so bisection on a bracketed crossing is sufficient. Treat a shared endpoint as one event. Compare full-precision positions before rounding the date. Future route changes can revise unreceived estimates only.

The visible ring is a slice through a sphere. Use a plane containing the signal origin and the relevant route segment, or mark a schematic map as such. A crossing on a projected sky chart alone cannot deliver a letter. Distinguish predicted receipt from an acknowledgement travelling back. After arrival, a replay may reveal the original emission date. A replay never re-enqueues a signal.

**Check the return path.** A letter emitted at 12 light-years in 2260 reaches Earth in 2272 even if the vessel leaves immediately. The response may then need a new moving-target calculation. Include this explanation in the [field guide](field-guide.md) under Go deeper.

### Reading the letter replay

Time runs left to right in Earth years. Height is distance from Earth in light-years. On these radial routes, Lumen rises at 0.2 light-years per year until arrival and stays level in orbit. Light from Earth rises at 1 and the outgoing letter falls at 1. Each ray ends at the exact encounter. The graph scales each axis independently, so a ray need not look like a 45-degree diagonal.

At year `t` and radial distance `d(t)`, Lumen receives light that left Earth at `t − d(t)`. The age at Earth uses `floor(t − 2242)`. For example, at the practice destination in 2284 Lumen can read a letter written in 2272 by a 30-year-old Amara. On Earth she is already 42. This age is a calculation. The replay cannot reveal a later unreceived letter.

## Evidence and visual detail

Store article or observation IDs separately from illustration seeds. A displayed layer lists the exact target, input evidence IDs, status, observation time and unavailable properties. A new observation can supersede a previous interpretation without invalidating the old record. A player's notes cannot promote a simulated claim into a reported measurement. Every visual reconstruction remains speculative, even at full resolution.
