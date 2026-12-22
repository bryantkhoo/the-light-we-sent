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
