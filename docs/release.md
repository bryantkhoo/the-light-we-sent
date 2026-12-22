# First Light · release r001

Play is local. The [input manifest](../src/data/r001/manifest.json) records the TAP endpoints, query strings, UTC retrieval, credits and hashes. Three [composite rows](../src/data/r001/planets.json) and 7,346 stars are packed into the client. The campaign pins the selected ID, release, model and story. There is no live archive request. Source links open only if a reader chooses one.

## What determines a flight

| Target | Gaia DR3 host | Distance in ly | Arrive | Drawing received | Send first report | Earth sees it | Earliest return |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Proxima Cen b | 5853498713190525696 | 4.24646 | 2221.23 | 2252.25 | 2252.25 | 2256.49 | 2260.74 |
| Ross 128 b | 3796072592206250624 | 11.00743 | 2255.04 | 2259.01 | 2259.01 | 2270.01 | 2281.02 |
| GJ 876 b | 2603090003484152064 | 15.23823 | 2276.19 | 2260 | 2276.19 | 2291.43 | 2306.67 |

The game uses fixed stellar positions at J2016.0, one Earth-centred clock and a cruise speed of 0.2 c. The station is the host star as a proxy for the system. Distances come from 1,000 divided by parallax in milliarcseconds, then multiplied by 3.26156. This high signal-to-noise approximation does not correct zero points or account for proper motion, dust, binary motion or uncertainty in the flight path. The separate archive distance from TICv8 stays in the source table. The first letter can leave after arrival and reception. Waiting adds eight Earth years to the report and return. Message ages refer to recording.

The star map is a rotated Hammer projection of bearings from the Solar System. Find home uses a 16° gnomonic field, north up and east left, aimed opposite the chosen host. It recalculates the field from three-dimensional coordinates. The Sun uses approximate absolute visual magnitude +4.83. Gaia sources use the catalogue G band and inverse-square distance adjustment. A 480-pixel chart has enlarged markers and compressed brightness. The sample differs from the small pre-production SVG because the game adds two fields and includes fainter stars. Treat absent stars as unobserved here. The plane of the orbit diagram, scale of symbols and phase angles are schematic. Its approximate orbit sizes follow [JPL](https://ssd.jpl.nasa.gov/planets/approx_pos.html).

## Local art and sound

The [credits and licences](../public/credits.txt) ship with the static build. Read them from Settings → Credits and data, including offline. Six original OpenAI image generation outputs in `public/art` supply the opening sky, Earth, Venus, the harbour and two paper drawings. The visual boards remain separate. Code draws the probe, lettering, planetary surfaces, changing railing, sky marks and instruments. The chimes, score and 13-second pier recordings use Web Audio. No recordings or voices of real people are included. IBM Plex Mono is bundled via Fontsource. The text file includes its SIL Open Font License and the MIT licence for React, React DOM and Scheduler.

The comparison bands for Earth and Venus, CAL-01 and both spectra for each destination are authored teaching values. The Meridian journey is entirely synthetic. The three catalogue routes, selected star fields and Kepler observations have real sources. The narration, camera, terrain, tilt and cloud patterns are artistic choices.

## Reproducing the extract

[Use the local lakehouse](../lakehouse/README.md) for a complete reproduction, including checksum validation, original FITS time references, player-facing asset hashes and immutable staging. The older single-file converters below remain available for source audits.

Use the versioned local files for repeatable play. The converters write UTF-8 with LF line endings so the same inputs yield the same bytes across platforms. Git preserves those endings on checkout. For extraction we used Python 3.12.14. To audit the pipeline with new downloads, issue each manifest query to its endpoint using GET parameters `REQUEST=doQuery`, `LANG=ADQL`, `FORMAT=csv` and `QUERY`. Keep CSV responses outside Git. Record their actual UTC retrieval times. The archive changes over time. A different checksum calls for review.

```bash
python3 scripts/catalogue.py raw/planets.csv raw/gaia.csv raw/review \
  --nasa-time 2026-12-22T15:01:41Z --gaia-time 2026-12-22T15:01:20Z
npm run verify:data
```

The example times reproduce the checked-in release from its two original responses. The converter requires a fresh output directory. The verification command checks the checked-in extract. Compare refreshed fields, sources, unit labels, cross-IDs, filters, assignments and computed timelines before introducing another release.

The star payload contains base64 chunks of 44-byte little-endian records. Each holds the unsigned 64-bit source ID, three float64 values for right ascension and declination in degrees and parallax in mas, then three float32 values for parallax error in mas, mean G and BP−RP. An absent colour uses NaN on disk and null in memory. IDs become decimal strings before use. The UI never casts them to JavaScript numbers. The compressed binary representation retains the full-precision astrometry used by the clock. The script rejects an unknown host mapping. The reader also validates distance quality, units, citations, supported versions and the presence of all three routes.

## Permissions and attribution

**Noncommercial prototype.** The selected Gaia records and derived charts are used under [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/). Changes include selection, packing, coordinate projection, approximate colours, magnitude adjustment and display scaling. See [Gaia licence](https://www.cosmos.esa.int/web/gaia-users/license) and [ESA archive terms](https://www.cosmos.esa.int/web/esdc/terms-and-conditions). ESA requires a licence request before commercial use. Nothing here implies agency endorsement.

This work has made use of data from the European Space Agency (ESA) mission [Gaia](https://www.cosmos.esa.int/gaia), processed by the Gaia Data Processing and Analysis Consortium ([DPAC](https://www.cosmos.esa.int/web/gaia/dpac/consortium)). Funding for the DPAC has been provided by national institutions, in particular the institutions participating in the Gaia Multilateral Agreement. See Gaia Collaboration [2016](https://doi.org/10.1051/0004-6361/201629272) and [2023](https://doi.org/10.1051/0004-6361/202243940).

This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program. [Composite Parameters](https://doi.org/10.26133/NEA13) · [Christiansen et al. 2025](https://doi.org/10.3847/PSJ/ade3c2) · [acknowledgement instructions](https://exoplanetarchive.ipac.caltech.edu/docs/acknowledge.html).

The small factual extract includes references per property. Main sources include Suárez Mascareño et al. 2025, Bonfils et al. 2018, Rivera et al. 2010, Rosenthal et al. 2021 and Stassun et al. 2019. The archive supplies only [modelled radii](https://exoplanetarchive.ipac.caltech.edu/docs/pscp_calc.html) for these rows. Both inner routes have minimum masses. No atmospheric feature, topography or ocean was measured for this game.

## Kepler archive exercise

The real calibration star is KIC 11446443, separate from all three destinations. The bundled [Q0 long-cadence product](https://archive.stsci.edu/missions/kepler/lightcurves/0114/011446443/kplr011446443-2009131105131_llc.fits) covers 2–11 May 2009. Only its numerical light curve and necessary metadata are included. Use the named product in the manifest with `python3 scripts/kepler.py raw/q0.fits raw/review --time 2026-12-22T15:01:42Z` after the catalogue conversion. This optional extraction uses Astropy 8.0.3. Play and the test suite use the checked-in values directly.

Times use days after BJD 2454833 in TDB. The client sorts samples, masks nonzero quality flags, retains rejected indices and divides PDCSAP flux and its error by the same positive median. Of 476 cadences, 433 are usable. Four groups of dips below 0.995 have approximate centres at 122.763, 125.236, 127.707 and 130.184 days. Each centre is weighted by the fractional light lost. Points can belong to one group across a single masked reading. No interpolated flux is added. A supported interval needs four consecutive cycles with all centres within 0.032 cycles of the first. The approximately 2.47-day spacing is a teaching result on one segment. Establishing a planet would take further evidence.

This game includes data collected by the Kepler mission and obtained from the MAST data archive at the Space Telescope Science Institute (STScI). Funding to US Institutions for the Kepler mission was provided by the NASA Science Mission Directorate. STScI is operated by the Association of Universities for Research in Astronomy, Inc., under NASA contract NAS5–26555. [Mission acknowledgements](https://archive.stsci.edu/publishing/mission-acknowledgements).
