# Planets and the sky around them

**Pre-production specification.** Each destination should be recognisable by its silhouette, material, illumination and sky. Two planets orbiting the same star share a stellar neighbourhood. Travelling to another star changes the observer's position. The game uses a common sky catalogue and individual models for each world.

[Planet studies](visuals/04-worlds.png) · [Worked sky chart](visuals/05-home.svg) · [Science rules](science.md) · [Rendering direction](art-direction.md)

## A single encounter

1. Frame one planet in orbit. Leave enough space for the local starfield. Use a stable star orientation when switching between exploration and instruments.
2. Select **Find home**. Rotate the sky toward the Sun. Mark its direction and give the light-travel time. If the planet blocks it, show the off-screen bearing or offer the unobstructed map. Do not draw a star through terrain.
3. Offer **Compare skies** using the same orientation at the Solar System and at the destination. Highlight one nearby star and a distant one. Only the optional guide explains the apparent shift.
4. Offer **Solar System diagram** as a separate labelled view. Show the light emission year and a scale legend. Return to the original camera without changing the clock or reading a queued letter.

## What controls the planet

| Input | Use | Limit |
| --- | --- | --- |
| Reported radius and uncertainty | Disc size on a common scale | Unknown radius gets an unresolved outline or an explicit estimate |
| Mass method, mass and radius | Gravity and density, broad composition candidates | A minimum mass cannot establish density. Similar densities can hide different interiors. |
| Stellar radius, temperature and separation | Apparent stellar diameter, warm or cool light, shadow direction | Map temperature to a restrained artistic palette. Use a scenario for unknown geometry. |
| Incident energy and equilibrium temperature | Weight plausible thermal treatments | Surface conditions also depend on atmosphere and heat transport |
| Period, eccentricity, orientation and epoch | Orbital path and phase when constrained | An inclination alone cannot locate a planet in the sky |
| Spectrum or upper limit | Annotate observed features and plausible haze | No colour, clouds or oceans follow uniquely from water vapour |
| Confirmed companions, rings or moons | Include supported bodies with their own evidence | Other decorative bodies need a simulated scenario label |

In exploration the camera adjusts distance so the world is readable. **Compare size** locks pixels per Earth radius across all selected bodies. A two-Earth-radius object has twice the diameter and four times the disc area of Earth. Show uncertainty bounds. **System map** defaults to marked, enlarged bodies and a distance scale. When switching to true scale, keep small selectable markers separate from physical discs. Never invent a measured size to fill a missing value.

## Twelve art studies

The [four-column sheet](visuals/04-worlds.png) is for comparing materials. Each square has its own framing. These are imagined alternatives, neither a system layout nor a scientific classification. Rows read from left to right.

| Study | Surface recipe | What to inspect |
| --- | --- | --- |
| 1 · Volcanic | Hot fissures in dark plates | A sunlit rim and emissive cracks remain distinct |
| 2 · Ice | Ridged fractures in a pale shell | Blue shadows separate neighbouring plates |
| 3 · Ocean | Low relief under reflective water and a storm | Weather moves independently of the surface |
| 4 · Desert | Wind streaks across eroded relief | Long shadows reveal scale |
| 5 · Airless rock | Overlapping craters and hard terminator | No atmospheric halo |
| 6 · Haze | Opaque rolling cloud decks | Surface features stay hidden |
| 7 · Temperate reconstruction | Islands, water masks and broken clouds | Green is an artistic choice and cannot indicate life |
| 8 · Locked-world scenario | Persistent heating gradient | Permanent day and night require an explicit rotation assumption |
| 9 · Banded giant | Latitude bands warped by vortices | No hard ground edge |
| 10 · Ice giant | Cyan haze, tilted wisps | A smooth atmosphere contrasts with cracked surface ice |
| 11 · Hot giant | Stretched atmospheric streaks and warm limb | Intense colour is stylised |
| 12 · Ringed giant | Tilted bands with front and back occlusion | Rings cast a consistent shadow |

For First Light demonstrate at least four distinguishable environments across Earth, Venus and three destination encounters. Select an appropriate mix of sources and illustrative scenarios before release. Never distort a catalogue measurement to meet the variety target. Save additional studies for later destinations.

## Reproducible generation

- Build the local equivalent of the proposed Gold table `ark.gold.planet_render_profiles`. One row per target and release contains stable planet and host IDs, measured values with source IDs, uncertainty, allowed visual families, palette, generator version and supported orbital fields. Preserve nulls.
- Use an explicit authored profile for Earth and Venus. For other worlds derive a repeatable seed from the release, target ID, generator version and campaign seed. Use distinct named streams for relief, craters, clouds and storms. Keep actual measurements and sky positions independent of that seed. Record chosen scenario parameters with the campaign.
- Sample a sphere in object coordinates. Combine broad low-frequency relief, ridged noise and small features. Apply optional masks for ice, lava or water. Use zonal bands and vortices instead of rock geometry for giants. Move clouds with elapsed simulation time. Rotating the camera must never regenerate continents.
- Shade from the host direction, apply atmosphere and ring occlusion, then quantise to the chosen palette with stable dithering. Use a low-resolution world buffer and crisp text above it. Use layered sprites or a software-rendered sphere first. Compare a shader prototype only if rotation and lighting need it.
- Reveal layers through the [evidence history](gameplay.md#how-the-three-mechanics-meet-in-one-decision). Show the source and status of each revealed feature. Contradictory evidence reduces confidence without redrawing unrelated details. Keep “Reconstruction” visible wherever imagined terrain appears.

## Sky data and its limits

| Layer | Source and treatment |
| --- | --- |
| Nearby and bright stars | Select reliable distances and astrometry from [ESA Gaia DR3](https://www.cosmos.esa.int/web/gaia/dr3). The [Gaia Catalogue of Nearby Stars](https://www.cosmos.esa.int/web/gaia/edr3-gcns) is a useful local selection out to 100 pc. Match identifiers across releases before combining. |
| Brightness and colour | [Gaia source fields](https://gea.esac.esa.int/archive/documentation/GDR3/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html) include G magnitude and BP−RP colour. Map to a restrained palette with neutral fallback. Gaia misses some very bright stars. |
| Far Milky Way | A faint, orientation-locked density layer can approximate the distant background on short trips. A sky map observed from Earth cannot reproduce dust and gas from another viewpoint. Label artistic haze and keep it out of instrument data. |
| Local bodies | Use confirmed system membership. Draw precise positions only with sufficient orbital data. Handle the host separately as a local light. Include the Sun explicitly at the Solar System origin. |
| Home system detail | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) can supply dated Solar System vectors for supported intervals. Bundle validated samples for a later accurate diagram. Until then use a labelled schematic with no claims about exact positions. |

### Projection

Convert right ascension, declination and distance into a common Cartesian frame using the [science rules](science.md). Use parsecs throughout this calculation. Subtract Lumen's position from each star position, normalise the difference and rotate it into the camera frame. Clip behind-camera stars and occlude the rest against the planet. Exclude the current host from the background list. Never normalise a zero vector. A source without reliable distance cannot be repositioned as a nearby star.

Approximate the new apparent magnitude by adding `5 log10(new distance / catalogue distance)` to the catalogue magnitude. Halving distance brightens a source by about 1.505 magnitudes. This ignores changes in dust extinction, variability and motion. Pixel intensity and size compress the brightness range for readability. In orbit do not add atmospheric twinkling. Adjust exposure around a bright limb.

For First Light use fixed catalogue positions at a documented epoch, consistent with the travel model. Most distant patterns barely move over short trips. Nearby stars can shift dramatically. Long campaigns would need space motion, light-time corrections, moving companions and uncertainty propagation to claim a dated sky. A seed must never reshuffle the measured stars.

### Looking home from Proxima Centauri

![Calculated view towards the Sun from Proxima Centauri](visuals/05-home.svg)

This is a calculated reference chart from a small Gaia DR3 selection. It uses a stationary observer at the host star's catalogue position as a proxy for the system. The chart is a 16° tangent-plane view, north up and east left. It shows 50 selected sources and the Sun. It is incomplete by design. The symbols are enlarged and the colours approximate.

| Quantity | Result under the fixed-position model |
| --- | --- |
| Proxima source ID | 5853498713190525696 |
| Catalogue coordinates | RA 217.39232°, Dec −62.67608° at reference epoch 2016.0 |
| Direction back to the Sun | RA 37.39232°, Dec +62.67608°, toward Cassiopeia |
| Distance from uncorrected parallax 768.06654 mas | About 1.302 pc or 4.246 light-years |
| Sun's approximate visual magnitude | +0.40 using absolute visual magnitude +4.83 and negligible extinction |
| Separation for 1 AU perpendicular to the sightline | Approximately 0.768 arcseconds, about 0.0064 pixels on a 480-pixel, 16° view |

The observer could see a bright point. Earth's apparent separation is tiny and its reflected light is much fainter. Show a home marker without resolving Earth or claiming to see its oceans. A diagram represents a model. For an apparent view from 2260, the light left home around 2255.75. Do not use a diagram to reveal unreceived events.

**Reproduction.** The following [Gaia Archive](https://gea.esac.esa.int/archive/) query returned 482 rows including Proxima. The cut in sky coordinates was chosen for this chart only. Use high signal-to-noise inverse parallaxes here as an approximation. General releases should follow the distance policy in the science specification.

```sql
SELECT source_id, ra, dec, parallax, phot_g_mean_mag, bp_rp
FROM gaiadr3.gaia_source
WHERE source_id = 5853498713190525696
   OR (ra BETWEEN 5 AND 72 AND dec BETWEEN 44 AND 78
       AND phot_g_mean_mag < 7.5 AND parallax_over_error > 20
       AND parallax > 5)
```

In the SVG use a 1200 × 760 canvas, centre (600, 380), focal length 560 / tan(8°) and four pixels of padding inside the 1120 × 540 plot. Each source marker includes its catalogue ID in a title. Credit ESA/Gaia/DPAC. This work uses data from the European Space Agency mission Gaia processed by the Gaia Data Processing and Analysis Consortium. See [Gaia credits](https://www.cosmos.esa.int/web/gaia-users/credits) and [the DR3 summary](https://doi.org/10.1051/0004-6361/202243940).

## Performance and checks

Start with a small offline star selection per route and cache projected positions while the camera is stationary. Target a 480 × 270 world layer and 30 fps on the recorded desktop test device. Measure frame times during rotation. Lower optional haze and texture work before reducing chart or text quality. Never download the full catalogue in the browser.

Verify identical geometry for equal inputs after reload, changing weather without moving craters, a correctly scaled pair of planets, a safe unknown radius, no duplicate host, one Sun when looking home and a stationary distant background under local camera orbit. Check that the sky and target return unchanged after opening the guide. See [First Light](first-light.md) for acceptance.

## First Light implementation

The r001 [catalogue](release.md) assigns one reviewed family per destination. A reported large mass selects the giant. For the two small candidates, incident light relative to Earth selects cooler ice or warmer basalt as an art prompt. This threshold has no claim to identify geological composition. The host temperature tints the illumination, apparent stellar diameter influences rim falloff, and incident light weights the glow. Radius estimates drive Compare size. Exploration framing adjusts for readability.

The scene stores a family, generation version, input ID, approximate host width and chosen streams for terrain, impacts, weather and storms. A worker samples a 512 × 256 map in object space. The CPU projects the visible hemisphere into a 256-pixel square, shades against an illustrative light, then quantises and dithers. Camera turns change longitude. Weather phase follows observation year. The separate Earth and Venus scenes use authored pixel backgrounds. Their time is compressed into the introductory year. The two practice spectra demonstrate differences without claiming laboratory measurements.

### Atlas scale and orbit

The two globes in Compare size share a pixel scale. Both use the same ratio of sphere diameter to buffer width. The Earth coastline comes from a one-degree land mask sampled from [Natural Earth v5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2), public domain. [The converter](../scripts/land-mask.mjs) checks the input digest. Cloud, ice, colour, rotation and illumination are illustrative. A target without a reconstruction remains a plain disc.

For a bound ellipse use the reported eccentricity and period. An elapsed fraction of one period gives mean anomaly M. Solve E − e sin E = M for eccentric anomaly E by bisection. The centre-relative coordinates are a cos E and b sin E with b = a √(1 − e²). Put the star at the focus at +ae and compute distance as a(1 − e cos E). Dots are equally spaced in time. The view starts at an arbitrary periapsis and compresses a full orbit to nine seconds. Its day counter stays separate from the campaign clock. Neither phase nor inclination at the time of arrival is inferred.
