# First Light implementation log

## M2 · The encounter at Meridian

Use `/?practice` for the synthetic 12-light-year scenario. The training star CAL-01 is separate from Meridian b. The date of the harbour work is fixed in the shared clock. Play the same timeline with a window spent or saved. The walkthrough in `e2e/fixture.spec.ts` covers a manual dial change, a cancelled wait, reception, reload, captions, archived traces and the deferred bulletin.

Visual review at 1280 × 720 used Chromium. Compared the upright probe and spare bracketed action with board 01, the drawing and harbour with board 02, and the chart inks with board 03. The title and whale are deliberately larger on a short screen. The wave replay is scaled in light-years. The harbour is one original illustration with two railing layers and a synthesised shore recording. A first pass showed markers offset vertically below the dips and a clipped last row on the signal screen. The chart hit areas and diagram height were adjusted.

### Original assets

The three generated background and paper assets in `public/art` are original image generation outputs created for the episode. The drawing is fictional. Lumen, the title, star particles, rail layers, instruments and audio are authored in code. The studies in `docs/visuals` remain visual references only. IBM Plex Mono is bundled from Fontsource under the SIL Open Font License.

## M3 · First light at Earth and Venus

Added two original generated orbit backgrounds with independent Lumen, focus and stipple layers. The reference bands are game values measured in multiples of a noise level. Their shapes illustrate an exercise. Neither is an observed planetary spectrum.

Chromium at 1280 × 720 showed the glow inside the selector, each exchange in the open sky and both reference lines on the dark instrument layer. At 390 × 844 a first check exposed horizontal scrolling and overlap with Lumen. After reframing, Wake and the selection view had zero horizontal and vertical overflow. The reduced-motion keyboard test tries the ocean or cloud region first, marks the edge, hides one reference, leaves and restores the instrument and opens Earth's clean image from the Atlas. M4 replaces the temporary training route on the map.

## M4 · A sky shared by three journeys

The [release notes](release.md) include attribution, permissions, data format and route calculations. Chromium checks use real bundled IDs, including the long Gaia integers. All three routes can be previewed, cancelled and flown. In the automated tests Proxima and Ross wait for their signals and GJ 876 receives one in transit. No names appear before reception. At 1440 × 810 the revised Proxima chart and unresolved Earth explanation fit together. The two-observer chart switches without advancing time. The synthetic Meridian walkthrough stays available at `/?practice`.

## M5 · Instrument and Atlas

Use the two readings on Ross 128 b for the S3 walkthrough. The first exercise can be left ambiguous by choosing two dips and a striped gap. The real Kepler segment has its own target and product, plus a separate archive entry. Recording a possible transit never changes a destination period. Opening the instrument after returning to orbit retains the current selections. The comparison template and marks now travel with each dated spectrum.

After the reading, choose Evidence, Reconstruction or Compare size. Inspecting a source unlocks the dotted orbit. The chart table, camera angle and dated Atlas revisions survive log navigation. In Chromium the S3 test captures the first reconstruction, spends eight years, observes a weaker mark, then returns to a pixel-identical first reconstruction. It also verifies the saved camera after reload. A no-data region is hatched and never filled with a measured zero.

The software globe uses sphere coordinates, procedural relief, latitude currents and separate weather. Terrain creation runs on a worker with a local fallback. We compared two seeds each for the three fictional environments, a 1280 × 720 reference-size instrument run and the wireframe transition. The terrain seed can change a fracture or cloud, never a measured source coordinate. See [the data notes](release.md).

## M6 · Who receives the answer

The remaining content includes three choices, a marked simulation, a synthesised tide recording and a second original generated drawing made as a later response to the first. The launch line names the archive Lumen carries. Source traces are always attached. Players can word the claim cautiously, vary a personal line and add an explicitly imagined view. A sent image retains its reading and camera angle. The dated Earth story, edited lines, reply variant and keepsakes persist.

The Chromium matrix in `e2e/matrix.spec.ts` plays 18 fresh journeys through the opening and instruments. It verifies projected and actual years, attachment and rail, chronological bulletin position, one report, one personal reply, a reload, an Atlas camera change that leaves the attachment unchanged and an optional next observation. The unit suite also forks the same 12-light-year decision twice, tries duplicate actions and checks the later family handover independently. The personal recordings and all family history are fiction.

## M7 · Learning, the manual and notes

The field guide is available from the first screen. The short invitation yields to a permanent question mark after the first encounter. Settings → Learning controls future offers. Two steps let the player change a separate diagram, then read the result. The selected sample, route and the letter’s forecast use the actual journey when available. None of the lessons can dispatch a travel, observation or mail action.

We inspected the manual, diagrams, linked notes and two timelines at 1280 × 720 and 640 × 360 CSS pixels. The L5 Chromium test uses a 640 × 360 viewport at device scale 2 as a proxy for 200% desktop zoom. A first pass caught focus moving to a button below the fold. The revised scene leaves focus at the start when the button is off-screen. The next Tab reaches it. The keyboard run now opens all three sample tables, closes the practice lesson, hears no audio, reads captions and resumes at the ending. The L3 and L4 tests exercise a live draft, question mark input in a private note, a separate campaign and deletion without changing the readings. Human comprehension still needs playtesting.

## M8 · Recovery and offline play

The production build verifies the release, prepares the static game and writes a same-origin worker. Settings reports readiness after installation. The worker stores a single complete, integrity-checked build. An interrupted install drops the partial cache. The development server remains a separate, uncached environment. Keep the same hostname and port to retain local browser saves.

Chromium finished a Proxima drawing route with networking disabled from before Begin through three mid-journey reloads and a final Notes check. Browser tests also removed the catalogue chunk, lost a drawing, failed cache installation, aborted Send, activated Send twice, denied IndexedDB, supplied unsupported JSON and raced two tabs with identical and conflicting changes. Retry and recovery paths passed. The save validator round-tripped over 900 intermediate snapshots covering both windows on all three routes.

Download or import [Meridian](examples/meridian.json) in Settings to start at the report in flight. It contains synthetic measurements, a fictional correspondence and no private notes. Recreate it with `node --import tsx scripts/example.ts`. The supported data pins are `r001` and `practice-1`. The reader preserves other or incomplete versions for recovery without merging them into a new story.

## M9 · Review pass

The opening retains the hand-cut title and gold probe against the horizon from board 01. The first letter and the two pier railings keep the paired compositions from board 02. Board 03 informed the separate analysis layer. Boards 04 and 05 remain references for materials and looking home. See the [renderer choices](art-direction.md#first-light-implementation). The probe, UI and all traces remain independent of the six [illustrations](release.md#local-art-and-sound).

The browser review found a few bright pixels behind dates, a short-screen overflow in the photometer and missing visible words in three accessible button names. The corrected screens passed the two desktop and one touch review. Each destination survived a drag, two layer changes and reload with the same pixels and saved angle. In greyscale, the cloud deck, dark sea, fractures, impact rims and broad storms retain distinct shapes.

Captioned playback now turns sound on at the current offset. A covering dialog silences the clip and pauses replay. Both rail variants passed Web Audio checks including the metal resonance, captions and restoration. Controls include single-key opt-out and automatic response to the device motion preference. E only acts at observation prompts. Escape restores the original trigger from the date preview and returns a reviewed draft to editing.

The release rehearsal substituted three local web builds with different HTML markers. An intentional integrity failure left the first cache intact. A valid replacement waited for the original tab to leave. The practice report and two observations survived a disconnected reload under the replacement, and exactly one answer reached the probe. This exercises a static build change and the supported practice pin. A second real catalogue has yet to be released.

## M9 · Playable handoff

[First Light is ready for local play](../README.md#run-locally). The [verification report](verification.md) lists the tested build, screens, all 18 journeys, the timed reading check, the five viewport reviews and the offline ZIP. The [upgrade test](../e2e/upgrade.spec.ts) carried an r001 Ross 128 b journey and a practice-1 Meridian journey from the M8 production client to M9. Both reports were already travelling. Both answers arrived once while offline, with their dates and readings intact.

The next step is a [human playtest](playtest.md). We still need first-time players, physical phones, native Safari, assistive technology and listening feedback. This closes the episode work at M9. The data platform remains outside the build.
