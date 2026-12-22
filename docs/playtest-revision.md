# First Light · playtest revision

A playthrough starts in 2200. The dates belong to the story. Reading, moving a dial, playing an orbit and reopening Amara’s letter cost no mission time.

[![Lumen and the night side of Earth](screenshots/revision/01-title.png)](screenshots/revision/01-title.png)

## What to try

1. Select **Enable sound**. The six pieces share a short melody. Listen for the quick plucked part on the crossing and its slower answer at the pier. Adjust the music and effects separately in Settings.
2. Pick out the ocean, clouds and thin blue air on Earth. Compare Venus directly or hide a trace. Pin two destinations to compare first delivery dates. Stop the crossing and look back at the Sun as the year changes.
3. Pick the first and last dips in the Kepler light curve. Four dips span three intervals. Predict where the next dip would fall and compare the two gas patterns at your destination. A missing band leaves a different kind of uncertainty from a clear one.
4. Scrub the orbit in the Atlas. The planet moves faster when it passes closer to its star. Try **Compare size** to see the difference between apparent size in the camera and physical radius on a common scale.
5. Try two journeys to Ross 128 b. Ask for the sound of the ocean in both. Send the first letter immediately, then spend eight years on another reading in the second. Compare the recording dates, Amara’s replies and the railing. **Watch the tide** keeps a later bulletin separate from the first recording.

| The question | First look at the measurements |
| --- | --- |
| [![Amara’s drawing and letter](screenshots/revision/09-whale.png)](screenshots/revision/09-whale.png) | [![Four dips in the real Kepler curve](screenshots/revision/12-kepler.png)](screenshots/revision/12-kepler.png) |
| **A common scale** | **The shore after the reply** |
| [![The Earth and Ross 128 b side by side](screenshots/revision/16-size.png)](screenshots/revision/16-size.png) | [![The harbour and its dated attachment](screenshots/revision/22b-tide.png)](screenshots/revision/22b-tide.png) |

## Compatibility

New journeys use `first-light-2`. Older saves keep their original wording. The release `r001`, numeric clock and drawing date are unchanged. A revised letter cannot rewrite an old keepsake. Help, captions, keyboard access, reduced motion, the sample journey and offline storage still work without audio.

## Checks on build `6b9c5a75db119c54`

- TypeScript, release checks and 34 unit tests passed. Chromium passed all 65 tests. The full run included the 18 route, memory and observation combinations, a five-minute real-time pause, sound and captions, keyboard-only play, refusal of help, offline reload, concurrent saves and upgrade from M9 (`e330bad`).
- The 1280 × 720 accessibility scan included the pier. The visual run checked 25 frames at each of 1280 × 720, 1366 × 768, 1440 × 810, 1920 × 1080 and 390 × 844. It reported no unexpected scrolling, undersized touch targets or sampled text contrast failures after adjusting star masks, captions, the sound label and vertical spacing. The phone run used touch emulation. It allows vertical scrolling.
- The production preview served all 17 cached resources with matching integrity hashes. The screenshots above come from the 1280 × 720 run. See [the earlier verification log](verification.md) for the commands. For the upgrade run substitute `e330bad` for the previous checkout and set `PREVIOUS_DIST` to its build directory.
- Playwright WebKit passed 18 targeted journeys and interactions. Firefox passed the 17 non-audio checks. The score needed a working audio device in this headless environment. With a local 48 kHz stereo output, Firefox passed the score test and both pier recordings. These checks verify scheduling, levels and playback controls.
- Automated tests cannot establish whether a real player understands the science, enjoys the pacing or finds the mix comfortable. Native Safari, a physical phone, assistive technology users and human listening sessions remain open. See the [playtest questions](playtest.md).
