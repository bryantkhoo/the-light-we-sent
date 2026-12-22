# First Light · playtest revision

A playthrough starts in 2200. The dates belong to the story. Reading, moving a dial, playing an orbit and reopening Amara’s letter cost no mission time.

[![Lumen and the night side of Earth](screenshots/revision/01-title.png)](screenshots/revision/01-title.png)

## What to try

1. Select **Enable sound**. The six pieces share a short melody. Listen for the quick plucked part on the crossing and its slower answer at the pier. Adjust the music and effects separately in Settings.
2. Pick out the ocean, clouds and thin blue air on Earth. Compare Venus directly or hide a trace. Pin two destinations to compare first delivery dates. Stop the crossing and look back at the Sun as the year changes.
3. Pick the first and last dips in the Kepler light curve. Four dips span three intervals. Predict where the next dip would fall and compare the two gas patterns at your destination. A missing band leaves a different kind of uncertainty from a clear one.
4. Scrub the orbit in the Atlas. The planet moves faster when it passes closer to its star. Try **Compare size** to see the difference between apparent size in the camera and physical radius on a common scale.
5. Try two journeys to Ross 128 b. Ask for the sound of the ocean in both. Send the first letter immediately, then spend eight years on another reading in the second. Compare the recording dates, Amara’s replies and the railing. **Watch the tide** keeps a later bulletin separate from the first recording.
6. After a reply, choose **Replay the years**. Follow a letter from Earth to Lumen and back. At each end compare the replay year, the year of the light reaching the ship and Amara’s age. The top bar stays on the actual date of the journey.

| The question | First look at the measurements |
| --- | --- |
| [![Amara’s drawing and letter](screenshots/revision/09-whale.png)](screenshots/revision/09-whale.png) | [![Four dips in the real Kepler curve](screenshots/revision/12-kepler.png)](screenshots/revision/12-kepler.png) |
| **A common scale** | **The shore after the reply** |
| [![The Earth and Ross 128 b side by side](screenshots/revision/16-size.png)](screenshots/revision/16-size.png) | [![The harbour and its dated attachment](screenshots/revision/22b-tide.png)](screenshots/revision/22b-tide.png) |

## The score

<img src="screenshots/revision/score.jpg" width="300" alt="Lumen at sunrise on the cover of First Light">

Listen to the first few bars of **Blue edge**, then jump to **The iron rail**. The same four notes return more slowly at the pier.

| Start in the suite | Movement | Where to hear it |
| --- | --- | --- |
| 0:00 | Blue edge | Earth, Venus and the departure map |
| 0:41 | Eleven thousand rains | The crossing, arrival and a letter travelling home |
| 1:10 | A second shadow | The photometer, Kepler curve and spectrum |
| 1:45 | A whale in the post | Amara’s letter and the draft |
| 2:30 | Eight summers | The choice between sending and observing again |
| 3:13 | The iron rail | The Atlas and the shore |

[Render the suite](../README.md#listen-without-playing) to hear one pass of each movement with 3.2-second crossfades. Times are rounded to the nearest second. In the game the [score](../src/art/music.ts) follows the scene. You can stay with a reading as long as you like.

## The years between us

Start the replay from the shore or Mail. The upper clock stays on your journey. The lower year moves along the chart. Watch the drawing catch the probe, then follow the dashed line back to Earth. **Why two dates?** explains how a birthday on Earth can pass long before Lumen sees it.

<details>
<summary>Check the six possible timelines after playing</summary>

| Lumen sends the second reading | Lumen receives Amara’s reply |
| --- | --- |
| [![A letter leaves Ross 128 b in 2267.01](screenshots/revision/22d-letter.png)](screenshots/revision/22d-letter.png) | [![The recording of Amara at 36 arrives when she is 47 on Earth](screenshots/revision/22e-return.png)](screenshots/revision/22e-return.png) |

Each cell shows Amara’s age on Earth when the event occurs. The reply keeps the age at which she recorded it, even after the return journey. The model assumes she replies immediately.

| Destination | Reads the first letter | Lumen receives her reply | Reads after one more observation | Lumen receives the later reply |
| --- | --- | --- | --- | --- |
| Proxima Cen b | 14 in 2256.49 | 18 in 2260.74 | 22 in 2264.49 | 26 in 2268.74 |
| Ross 128 b | 28 in 2270.01 | 39 in 2281.02 | 36 in 2278.01 | 47 in 2289.02 |
| GJ 876 b | 49 in 2291.43 | 64 in 2306.67 | 57 in 2299.43 | 72 in 2314.67 |

For GJ 876 b the drawing catches Lumen in 2260, before arrival in 2276.19. If you write immediately, the harbour bulletin reaches Lumen in 2291.24, just before Amara gets your letter in 2291.43. The replay briefly holds the bulletin so both events are legible. [How the graph works](science.md#reading-the-letter-replay).

</details>

## Compatibility

New journeys use `first-light-2`. Older saves keep their original wording. The release `r001`, numeric clock and drawing date are unchanged. A revised letter cannot rewrite an old keepsake. Help, captions, keyboard access, reduced motion, the sample journey and offline storage still work without audio.

## Checks on build `2aabe766ff024bca`

On 22 December 2026 the downloaded game passed **67 Chromium tests** in 22 minutes and 39 seconds. None were skipped, retried or flaky. The install, data checks, TypeScript and 37 unit tests also passed.

- All 18 combinations of destination, reply and observation window reached the expected outcome. A real five-minute reading pause left the clock alone. The tests covered help declined, help replayed during a draft, both pier recordings and the letter replay.
- The [accessibility checks](../e2e/accessibility.spec.ts) covered the guide, instruments, keepsakes and replay. A keyboard-only journey at 200% equivalent ran from launch to save and resume.
- [28 views](../e2e/viewport.spec.ts) at each of 1280 × 720, 1366 × 768, 1440 × 810, 1920 × 1080 and 390 × 844 passed the checks for focus, layout, control sizes and sampled text contrast. The narrow screen used touch emulation. A separate 15-width check from 320 to 1920 pixels verified the gap between **Watch the tide** and **Replay the years** or their vertical stacking.
- Two saved journeys survived the [M9 upgrade](../e2e/upgrade.spec.ts) and continued offline. The optional [PostgreSQL transfer](../e2e/transfer.spec.ts) kept the private note in the original browser save and returned the reply to a separate slot.
- Firefox and WebKit each passed three additional checks on the current game. Both exercised replay, reduced motion and the dated pier. Firefox also covered all 28 views at 1280 × 720 and WebKit at 390 × 844.
- A clean build of [2184bbe](https://github.com/bryantkhoo/the-light-we-sent/commit/2184bbeaa91c8644be4884c63cfa09c4e3832bf3) produced the same 20-file ZIP, 13,124,267 bytes. SHA-256 `fbb71259f3bf3af3e860ae6bf9b4621d7cc5b19b29af35d243daaee0351db893`. The preview also served all 17 assets with matching integrity hashes.

Physical phones, native Safari, screen-reader users, human listening and [player comprehension](playtest.md) remain open. The comparison tool includes the ending.

## Test the download

From a checkout with the [game dependencies and Chromium installed](../README.md#verify), extract a trusted playtest ZIP. Use Python 3 on macOS or Linux. The regular tests use the production build on port 4180. Set `FIRST_LIGHT_KIT` to run the local static server, update tests and sample imports against the extracted files instead.

```sh
trial=$(mktemp -d)
python3 -m zipfile -e ../First-Light.zip "$trial"
FIRST_LIGHT_KIT="$trial/First-Light" npm run test:browser -- e2e/start.spec.ts e2e/motion.spec.ts
```

To include an offline upgrade from M9, build the old revision in a separate directory. Port 4182 must be free. The second command group runs the full screenshot and timing checks. The reading test waits five real minutes.

```sh
previous=$(mktemp -d)
git archive e330bad7f09f2b9816231bf751cf7dfbd6b19cd3 | tar -x -C "$previous"
(cd "$previous" && npm ci && npm run build)
FIRST_LIGHT_KIT="$trial/First-Light" PREVIOUS_DIST="$previous/dist" \
  REAL_DWELL=1 CHECK_PIXELS=1 EXTRA_SIZES=1 REVIEW_DIR="$trial/review" \
  PLAYWRIGHT_JSON_OUTPUT_NAME="$trial/results.json" \
  npm run test:browser -- --fully-parallel --reporter=list,json
```

The [PostgreSQL transfer](../service/README.md#check-a-journey-from-browser-to-postgresql-and-back) is a separate opt-in test. To include it in the same run, install the service test dependencies and run `export TLWS_TRANSFER_PYTHON="$PWD/service/.venv/bin/python"` before the full suite.

### Compare the two editions

Use the 1440 × 810 captures from the test above. The [comparison tool](../scripts/compare.py) pairs thirteen original M9 screenshots with the same moments in a fresh game and includes four more views of size, tide and replay. Each PNG keeps its original pixels. The screenshots use the Ross 128 b route, the sound question and a second observation.

```sh
python3 scripts/compare.py "$trial/review/1440" "$trial/First-Light-Review.html"
node scripts/check-review.mjs "$trial/First-Light-Review.html"
```

Open the HTML file and choose **Compare**. Drag the divider or focus it with Tab and use the arrow keys. For longer passages choose **Side by side**. On a phone the original appears above the newer version. The standalone file embeds all 30 images and works offline. For a local web server, `python3 scripts/compare.py --web "$trial/review/1440" "$trial/screens"` creates a new folder with a small index and separate images. Both versions stay outside the game download.

The [viewer check](../scripts/check-review.mjs) decodes the images, matches the frame counts, tests keyboard and pointer movement and checks all four views at twelve widths. It accepts the standalone file or a loopback URL ending in a slash.

## Checks on build `6b9c5a75db119c54`

- TypeScript, release checks and 34 unit tests passed. Chromium passed all 65 tests. The full run included the 18 route, memory and observation combinations, a five-minute real-time pause, sound and captions, keyboard-only play, refusal of help, offline reload, concurrent saves and upgrade from M9 (`e330bad`).
- The 1280 × 720 accessibility scan included the pier. The visual run checked 25 frames at each of 1280 × 720, 1366 × 768, 1440 × 810, 1920 × 1080 and 390 × 844. It reported no unexpected scrolling, undersized touch targets or sampled text contrast failures after adjusting star masks, captions, the sound label and vertical spacing. The phone run used touch emulation. It allows vertical scrolling.
- The production preview served all 17 cached resources with matching integrity hashes. The opening, letter, Kepler, size and tide screenshots come from this 1280 × 720 run. See [the earlier verification log](verification.md) for the commands. For the upgrade run substitute `e330bad` for the previous checkout and set `PREVIOUS_DIST` to its build directory.
- Playwright WebKit passed 18 targeted journeys and interactions. Firefox passed the 17 non-audio checks. The score needed a working audio device in this headless environment. With a local 48 kHz stereo output, Firefox passed the score test and both pier recordings. These checks verify scheduling, levels and playback controls.
- Automated tests cannot establish whether a real player understands the science, enjoys the pacing or finds the mix comfortable. Native Safari, a physical phone, assistive technology users and human listening sessions remain open. See the [playtest questions](playtest.md).
