# First Light · M9 verification

**First playable handoff.** See the [later revisions and current playtest](playtest-revision.md) for changes after M9. The [game revision](https://github.com/bryantkhoo/the-light-we-sent/commit/e97af510cf0e91b3c5eb16fa25b96cb920e30f99) is `e97af510cf0e91b3c5eb16fa25b96cb920e30f99`. The handoff adds documentation, captures, stronger browser checks and fixes to keep data and packaging consistent across line endings. The rebuilt game and archive remained byte-identical on Linux. The episode ends after one personal reply and an optional lead. At M9 the client used only the bundled files and local saves.

## What ran

A fresh local clone on 22 December 2026 UTC installed the lockfile, verified the data, typechecked, passed **28 unit tests**, built and passed **60 Chromium tests** in one run. No skipped tests or retries. The browser tests use a production build on loopback.

| Environment | Scope |
| --- | --- |
| Node 24.22.3, npm 11.19.1, Debian 13 | Release, unit, build and type checks |
| Chromium 156.0.8078.79 | Full suite, real-time reading, Web Audio, offline updates, 18 campaigns, five viewport reviews |
| Firefox 162.0.1 and Playwright WebKit 27.2 | Twelve targeted checks per engine. Fresh start, both practice branches, S3, a complete drawing route on each system, an offline route with reloads and four Atlas checks |
| Python 3.12.14 | Build ZIP, check its contents, extract, serve over loopback and stop the server for the offline check |

The [release notes](release.md) document the pinned r001, practice-1, Gaia, NASA and Kepler inputs. The real route data and teaching exercises have different roles. All atmospheric spectra, imagined surfaces and people in the letters are fictional.

### Reproduce

Use [the normal setup](../README.md#run-locally) or the shell commands below. The review directory belongs outside the repository. The five-minute check waits in real time only with `REAL_DWELL=1`. Without it the same check advances the browser test clock.

```sh
npm ci
npm run typecheck
npm test
npm run build
npx playwright install chromium
node scripts/scene-review.mjs /tmp/first-light/rendering
REAL_DWELL=1 CHECK_PIXELS=1 EXTRA_SIZES=1 REVIEW_DIR=/tmp/first-light \
  PLAYWRIGHT_JSON_OUTPUT_NAME=/tmp/first-light/results.json \
  npm run test:browser -- --reporter=list,json
python3 scripts/pack.py ../First-Light.zip
```

We set `CHROMIUM_PATH=/usr/bin/chromium` for the installed Chromium. Leave that variable unset for Playwright downloads. Run the additional checks for each engine in a separate invocation.

```sh
unset CHROMIUM_PATH
npx playwright install firefox webkit
for browser in firefox webkit
do
  npm run test:browser -- --browser="$browser" --workers=1 \
    e2e/start.spec.ts e2e/fixture.spec.ts e2e/investigate.spec.ts \
    e2e/offline.spec.ts e2e/matrix.spec.ts e2e/worlds.spec.ts \
    -g 'walkthrough|S3|warm local|loads locally|wait/drawing|World · drag|Atlas · the terrain' || exit 1
done
```

The additional [M8 to M9 test](../e2e/upgrade.spec.ts) needs a separate production build of [M8](https://github.com/bryantkhoo/the-light-we-sent/commit/760f7ef52e84d20592bc2d26d6fe3611b1bb4457). From the repository root, after the current build, use a temporary directory and keep port 4182 free.

```sh
previous=$(mktemp -d)
git archive 760f7ef52e84d20592bc2d26d6fe3611b1bb4457 | tar -x -C "$previous"
(cd "$previous" && npm ci && npm run build)
PREVIOUS_DIST="$previous/dist" npm run test:browser -- e2e/upgrade.spec.ts
```

Use the [playtest sheet](playtest.md) to record how a first-time player understands the observations, what the decision costs and which details they remember. The remaining sections include story spoilers.

## In the game

| Lumen’s journey | Observations and replies |
| --- | --- |
| [![Lumen at sunrise](screenshots/01-title.png)](screenshots/01-title.png) | [![Kepler light curve and its folded samples](screenshots/12-kepler.png)](screenshots/12-kepler.png) |
| [![The drawing received from Earth](screenshots/09-whale.png)](screenshots/09-whale.png) | [![A simulated reading beside the reconstruction](screenshots/14-world.png)](screenshots/14-world.png) |
| [![The two delivery dates](screenshots/17-decision.png)](screenshots/17-decision.png) | [![Amara’s dated reply with the pier and captions](screenshots/21-reply.png)](screenshots/21-reply.png) |

These frames show a **1440 × 810** journey to Ross 128 b with seed `1545885195`. Lumen asks to hear the ocean and takes a second observation. These are browser captures. The [visual studies](visuals/README.md) remain a separate design library.

- Follow the blue rim of [Earth](screenshots/02-earth.png) to the clouds of [Venus](screenshots/03-venus.png) and [choose a star](screenshots/05-map.png).
- [Find home](screenshots/08-home.png) and [follow the drawing](screenshots/10-intercept.png) on its way to the ship.
- Compare [the second spectrum](screenshots/18-repeat.png) with the earlier reading and [return to the shore](screenshots/22-shore.png).
- [Reopen Amara’s drawing on a narrow screen](screenshots/phone-mail.png). The phone capture uses seed `679537750`.

The other two routes show a [fractured shell on Proxima Cen b](screenshots/proxima.png) and [storms on GJ 876 b](screenshots/gj-876.png). These 1280 × 720 captures use seeds `2367624286` and `3178306702`. The game draws a single world at a time. Catalogue estimates set the scale in Compare size, and stellar properties influence the lighting. The ice, basalt and storms illustrate possible scenes.

## Mission and learning checks

| Checks | Evidence |
| --- | --- |
| S1 · Signal replay | [Clock tests](../tests/clock.test.ts) and [both walkthroughs](../e2e/fixture.spec.ts) measured the practice wave at 0, 6 and 12 light-years in 2248, 2254 and 2260. Reload, scrub and replay produced one drawing. |
| S2 · Moving observer | After departure from a 12-light-year station, Earth receipt stays 2272 while the return signal intercepts the moving probe in 2290. The ship knows only received events. [Route tests](../e2e/travel.spec.ts) check that no private content appears during previews. |
| S3 · Evidence revision | The [instrument journey](../e2e/investigate.spec.ts) marks a missing sample and preserves a suspended selection. The real star has a 2.47-day candidate. Ross 128 b retains its 9.8658-day catalogue period. The weak mark fades and both readings remain accessible. The first reconstruction can be reproduced pixel for pixel. |
| S4–S5 · Earth history | [Forked decisions](../tests/story.test.ts) and the two walkthroughs compare iron and timber recordings. The pier changes in 2276 even without a report. Its bulletin reaches a stationary probe in 2288. Immediate receipt and return are 2272 and 2284. Waiting yields 2280 and 2292. |
| Reading and preview | In [the timed check](../e2e/reading.spec.ts), reading an open letter for **300.33 seconds** left the complete saved record unchanged in 2260. Cancelling the wait and editing a draft spent no time. Browser fullscreen entry and exit and keyboard return paths passed. |
| L1–L4 · Guide | [Guide checks](../e2e/guide.spec.ts) exercised the eleven lessons, an entire route with offers off, dismissal across journeys, reset, replay over a pending choice and draft, offline search, pinning and annotation changes in one journey only. |
| L5 · Access | [Keyboard-only walkthrough](../e2e/keyboard.spec.ts) at 640 × 360 CSS pixels and device scale 2, a 200% desktop zoom proxy. Reduced motion, lesson exit, all three numeric tables, captions, save and resume passed. [axe-core](../e2e/accessibility.spec.ts) reported no violations across 27 stops using the selected WCAG A and AA rules. This covers automated rules only. |
| Sound | [Web Audio checks](../e2e/audio.spec.ts) observed actual playback, changing sound midway through captions, stopping when covered, replay and a no-audio fallback. [Signal checks](../tests/waves.test.ts) verified 13 s at 22,050 Hz, two swells, digital headroom and strong 970 and 2,031 Hz components in the iron variant only. |
| Planets and sky | [Catalogue tests](../tests/catalogue.test.ts) verify parallax, stable identifiers, the direction of the Sun in Cassiopeia from Proxima, and larger angular shifts for nearer stars. [Geometry tests](../tests/worlds.test.ts) include a double-radius disc and unknown radius. [Interactive checks](../e2e/worlds.spec.ts) verified the actual disc ratios, dragging, layer changes, origin of the orbit period, preserved view and reload on every route. |

## Route matrix

[The browser matrix](../e2e/matrix.spec.ts) launches each combination from the title. All use **r001**. Each cell with three dates gives **Lumen sends / Earth receives and records / Lumen receives**, in Earth years. Amara’s age and rail describe the recording. We used full precision for comparisons, then rounded for this table. Seeds vary on a fresh run. They affect the illustration and leave the dates unchanged.

Near is Proxima Cen b, Middle is Ross 128 b and Far is GJ 876 b. For distance `d` in light-years, the first possible report is sent at `max(2200 + 5d, 2248 + d)`. On the far route the drawing catches Lumen in flight. Waiting adds eight years before sending. Each leg of the exchange then takes `d` years while the vessel stays at the system.

| Route | Memory | Choice | Seed | Expected dates | Saved dates | Age · rail |
| --- | --- | --- | ---: | --- | --- | --- |
| Near | promise | now | 3567426061 | 2252.25 / 2256.49 / 2260.74 | 2252.25 / 2256.49 / 2260.74 | 14 · iron |
| Near | sound | now | 402736710 | 2252.25 / 2256.49 / 2260.74 | 2252.25 / 2256.49 / 2260.74 | 14 · iron |
| Near | drawing | now | 3736800720 | 2252.25 / 2256.49 / 2260.74 | 2252.25 / 2256.49 / 2260.74 | 14 · iron |
| Near | promise | wait | 4132155178 | 2260.25 / 2264.49 / 2268.74 | 2260.25 / 2264.49 / 2268.74 | 22 · iron |
| Near | sound | wait | 423668616 | 2260.25 / 2264.49 / 2268.74 | 2260.25 / 2264.49 / 2268.74 | 22 · iron |
| Near | drawing | wait | 751280848 | 2260.25 / 2264.49 / 2268.74 | 2260.25 / 2264.49 / 2268.74 | 22 · iron |
| Middle | promise | now | 1530315434 | 2259.01 / 2270.01 / 2281.02 | 2259.01 / 2270.01 / 2281.02 | 28 · iron |
| Middle | sound | now | 3318939464 | 2259.01 / 2270.01 / 2281.02 | 2259.01 / 2270.01 / 2281.02 | 28 · iron |
| Middle | drawing | now | 4248133123 | 2259.01 / 2270.01 / 2281.02 | 2259.01 / 2270.01 / 2281.02 | 28 · iron |
| Middle | promise | wait | 2692962146 | 2267.01 / 2278.01 / 2289.02 | 2267.01 / 2278.01 / 2289.02 | 36 · timber |
| Middle | sound | wait | 1396949216 | 2267.01 / 2278.01 / 2289.02 | 2267.01 / 2278.01 / 2289.02 | 36 · timber |
| Middle | drawing | wait | 2179293718 | 2267.01 / 2278.01 / 2289.02 | 2267.01 / 2278.01 / 2289.02 | 36 · timber |
| Far | promise | now | 1412561013 | 2276.19 / 2291.43 / 2306.67 | 2276.19 / 2291.43 / 2306.67 | 49 · timber |
| Far | sound | now | 3182365153 | 2276.19 / 2291.43 / 2306.67 | 2276.19 / 2291.43 / 2306.67 | 49 · timber |
| Far | drawing | now | 3384643282 | 2276.19 / 2291.43 / 2306.67 | 2276.19 / 2291.43 / 2306.67 | 49 · timber |
| Far | promise | wait | 1945431186 | 2284.19 / 2299.43 / 2314.67 | 2284.19 / 2299.43 / 2314.67 | 57 · timber |
| Far | sound | wait | 2370906966 | 2284.19 / 2299.43 / 2314.67 | 2284.19 / 2299.43 / 2314.67 | 57 · timber |
| Far | drawing | wait | 4134780678 | 2284.19 / 2299.43 / 2314.67 | 2284.19 / 2299.43 / 2314.67 | 57 · timber |

Every route retained one outgoing report, one personal answer and the original drawing after reopening. The number of attached readings follows the choice. An attached reconstruction keeps the camera angle chosen at Send. The lead is optional. The near sound paths also test a deliberately inconclusive result.

## Visual and accessibility review

One 1920 × 1080 capture showed the last instant of the crossing while the arrival was still being saved. We made the tests wait for the next scene before checking the arrival, second observation, reply and shore. We ran all five viewport reviews again on the same build. The table uses that second set of journeys. The screenshots above come from the initial run.

The axe-core test runs at 1280 × 720. We also ran the same 27 checks at the other four sizes by changing the test viewport in a disposable copy. The phone pass enabled mobile and touch emulation. Across the five runs, axe-core flagged no violations of the selected rules.

[The review route](../e2e/viewport.spec.ts) used one set of interactions per viewport. A still-frame [contrast check](../e2e/contrast.ts) compared visible text with the actual pixels behind it after removing the glyphs. It samples sufficiently solid strokes on visible, enabled text, excluding SVG, hidden content and offscreen regions. The thresholds were 4.5∶1 for regular text and 3∶1 at 24 px or larger. All sampled strokes passed. The count is the number of sampled background positions across the frames. Manual accessibility testing remains open.

| Viewport | Ross seed | Frames | Stroke samples |
| --- | ---: | ---: | ---: |
| 390 × 844 | 3942527824 | 24 | 84,270 |
| 1280 × 720 | 710923412 | 24 | 115,789 |
| 1366 × 768 | 2286799360 | 24 | 123,254 |
| 1440 × 810 | 2064075486 | 24 | 142,478 |
| 1920 × 1080 | 2599933702 | 24 | 236,186 |

Both reference desktop sizes preserve the probe silhouette, contrast of instrument marks and the dates on the letter. We reviewed Earth’s thin rim, Venus’s cloud deck and the three generated globes in greyscale. Fractured ice, impact basins and banded storms remain distinguishable. The 390 × 844 route used touch emulation. The full sound route, including evidence tables, date comparison, attachment and mail, completed with 44 px or larger measured controls. Long readings scroll vertically. The phone curve uses alternating day labels. The Kepler graph and long tables still warrant a real phone trial.

[The renderer comparison](../scripts/scene-review.mjs) sampled 80 requestAnimationFrame intervals after warm-up in headless Chromium on an Intel Xeon Platinum 8573C with a four-CPU quota. The sunrise trials keep the same camera, sky, lettering and probe at 1440 × 810. The Atlas trial rotates the actual model and checks its 180° angle after reload. Timing depends on the host and is an estimate of frame delivery.

| Scene | World buffer | Mean fps | Median interval, ms | 95th percentile, ms |
| --- | --- | ---: | ---: | ---: |
| Layered sunrise | 480 × 270 | 58.5 | 16.7 | 16.7 |
| 3D sunrise | 480 × 270 | 60.0 | 16.7 | 16.7 |
| Layered sunrise | 640 × 360 | 60.0 | 16.7 | 16.7 |
| 3D sunrise | 640 × 360 | 60.0 | 16.7 | 16.7 |
| Atlas rotation | 256 × 256 | 47.5 | 16.7 | 33.4 |

The fixed sunrise keeps the brightest city pixels stable and preserves the cloud silhouettes at both scales. The moving sphere makes sparse bright points more conspicuous as they cross the grid. Layered art was a good fit for the two authored opening views. Generating terrain once and reprojecting the sphere makes multiple viewpoints practical for a new world. The Atlas uses a 350 ms change to the stippled evidence model with a shared centre and radius. A drag cancels the fade. Reduced motion shows the next layer immediately.

## Durability and the playtest build

- [Offline checks](../e2e/offline.spec.ts) finished a journey with network access turned off before Begin, reopened notes, loaded credits and reloaded during investigation, after sending and after the ending. They also removed an image, the catalogue and a cache dependency to exercise recovery.
- [Save checks](../e2e/storage.spec.ts) covered failed writes, double activation, conflicting or matching edits in two tabs, denied storage, unsupported versions and export. [Replay validation](../tests/backup.test.ts) reconstructed more than 900 intermediate snapshots. Imported data receive a new campaign ID. Existing backups retain their pins.
- [Update rehearsal](../e2e/update.spec.ts) changed the static build on a test server. An intentional integrity mismatch left the original cache playable. The valid replacement waited for the old client to leave. The earlier practice-1 report then arrived once at 2292 with both readings intact. This tests an actual service worker replacement with simulated build markers.
- [M8 to M9](../e2e/upgrade.spec.ts) replaced the real 16-asset build `8d2ad6e0cd657197` with the 17-asset build `027729fb8548accc` on the same local origin. The r001 Ross 128 b save retained its private test note, two readings, attached reconstruction at 15° and pending report. The practice-1 Meridian save retained its own separate report. Both complete snapshots matched after the update. With the network disabled the answers arrived once each, at 2289.02 and 2292 respectively. This check ran in addition to the 60-test suite above. We still need to retest compatibility when the science catalogue changes.
- The [ZIP builder](../scripts/pack.py) checked the static assets against the worker manifest. We verified the ZIP, compared its extracted files byte for byte with the built game, then followed its [local launch instructions](../scripts/start-here.txt). After stopping the server the game reloaded, delivered the Meridian reply, reopened the drawing and started a fresh Earth and Venus journey. The sample [save](examples/meridian.json) contains no player annotations.

We reproduced all four r001 files byte for byte from the original CSV and FITS inputs. A checkout with `core.autocrlf=true` on Linux built the identical ZIP. A separate packaging check kept Windows-style line endings intact in a test worker and rejected a modified credits file. No native Windows run was performed. The tested ZIP has SHA-256 `c9180115f890ab3b9b0a8dfebe50456c47a2f357e809a572c33a27010bfadbfd`.

## Still to test with people

The 30–45 minute duration, emotional impact and scientific understanding are hypotheses. We have no volunteer sessions, manual screen-reader evaluation, listening panel, real-device phone results or native Safari run. Playwright WebKit exercises the engine on Linux. Hardware and browser settings can change audio output, performance and storage retention. Export before clearing site data. See [the playtest sheet](playtest.md) for a first session.
