# First Light · playable episode and acceptance plan

**Playtest question.** Does a scientific observation feel different when someone is waiting for the answer? First Light follows one trip through a pinned release and an authored mail thread. The proposed 30–45 minutes remains a pacing hypothesis.

[Play locally](../README.md#run-locally) · [Verification, dates and screenshots](verification.md) · [Human playtest sheet](playtest.md)

## Playable sequence

1. **Wake up.** Meet Lumen over Earth. Identify an atmospheric feature and create the first Atlas entry.
2. **Calibrate.** Visit one other Solar System world. Switch from cinematic exploration to instrument view and back.
3. **Choose.** Compare three real stellar destinations. Preview travel time and communication delay. Commit to a route.
4. **Listen.** Receive Amara's question and save the whale drawing. Pick a response that can be recalled later.
5. **Investigate.** Align a light curve in an archival exercise. Compare a clearly simulated spectrum against reference bands. Record what the data supports.
6. **Decide.** Send the available evidence now or spend a further observation window. Preview how the delivery date changes.
7. **Return a message.** Read the resulting letter after advancing mission time. End with a personal reflection and one optional lead.

## Acceptance checks

The checkboxes track repeatable software checks and visual inspection. Understanding the science and caring about Amara still need human feedback.

- [x] A fresh local session can finish using only bundled observations and no cloud credentials.
- [x] Two routes yield different observations while both satisfy the chapter objective.
- [x] Keyboard and pointer users can inspect the same data. Closing an instrument keeps the selected target.
- [x] Players can complete the chapter with an inconclusive finding. No path requires treating water vapour as proof of an ocean.
- [x] Reading a letter for five minutes costs zero mission time. A committed observation advances the clock exactly as previewed.
- [x] The stationary and moving signal examples in [scientific data](science.md) pass. Saving and reopening never duplicates a letter.
- [x] Changing the reply changes a later callback. The whale drawing remains accessible after the ending.
- [x] A new build preserves an existing campaign’s measurements and queued mail for both supported data releases. The [M8 to M9 upgrade](../e2e/upgrade.spec.ts) uses two production builds and the [failure rehearsal](../e2e/update.spec.ts) uses controlled build markers. A future catalogue will need a new compatibility test.

## Production order

The [visual references](visuals/README.md) guided the orbit, instrument and reply screens. The synthetic exchange came first, followed by the [local catalogue](release.md). The final review covered desktop play and a phone feasibility pass. Hold here for player feedback.

During playtests, ask what the player discovered, what remains unknown and when their reply arrives. Record where a player pursues a second lead without prompting.

## Test plan for the first implementation

The [build brief](build-brief.md) defines the implementation boundary. Use the [playtest sheet](playtest.md) to observe a new player. The times below describe possible human pacing, independent of test execution time.

| Approximate player time | Checkpoint | Observe |
| --- | --- | --- |
| 0–5 minutes | Earth and Venus | Does the player find the atmospheric limb and compare references? |
| 5–10 | Map and crossing | Can the player predict how the route changes message dates? |
| 10–15 | Amara's drawing | Which personal response do they remember? |
| 15–25 | Curve and spectrum | Can the player identify an alias or missing measurement? |
| 25–35 | Observation window and reply | Can the player distinguish sending, receipt and return? |
| 35–45 | Coda and Atlas | Does the player revisit the drawing or pursue the lead? |

These are pacing hypotheses. Allow the player to finish early. Never insert a timer to meet them.

### Reference walkthrough

Use the synthetic [12-light-year test](science.md#shared-clock-test) with the Middle exercise and the sound memory. Reach the target in 2260. Mark days 1, 5 and 9 on the teaching curve. Check that two days produces a contradictory sample and four days aligns all three dips. Inspect the first spectrum and choose to observe again.

The world clock becomes 2268. The initial feature weakens. Send both traces, reload before receipt, and advance. Earth receives the letter in 2280. The sound recording arrives in 2292. Replay its caption. Reopen the Atlas and verify the drawing, both traces and the original source labels are intact.

Repeat from a separate save and send immediately. Expect Earth receipt in 2272 and the reply in 2284. The reply must never refer to a second trace on this path.

### Coverage matrix

Run all 18 combinations of Near, Middle and Far exercises, send now or observe again, and promise, sound or drawing. Use computed dates for each actual route. Check the following invariants for every combination.

- One outgoing report receipt, one personal response, one remembered attachment and no duplicate Atlas entry after reload.
- The second trace appears only after spending the observation window. Waiting advances both delivery and return by eight years while Lumen is stationary.
- Uncertainty is always an available conclusion. No response calls an ocean confirmed.
- A pause or cancelled preview leaves committed dates, evidence and the window untouched.
- The next lead remains optional. Exiting and resuming preserves the last committed scene.

### Failure and usability checks

Test an incomplete release, a missing source link, an invalid save version, a rejected storage write and a double activation of Send. Verify recoverability without overwriting an existing campaign. Complete a keyboard-only run with reduced motion, inspect both chart tables and play the sound route muted. Check desktop layouts at 1280 × 720 and 1440 × 810. Record a separate mobile feasibility result for mail and evidence.

### Evidence to keep

Record the build revision, release, seed, route, chosen memory, expected and actual dates, test command and result. Capture a screenshot of the first view, an instrument, the time comparison and the reply. Distinguish automated checks, observed browser behaviour and human playtest feedback.

## Signature and learning acceptance tests

| ID | Exercise | Required observation |
| --- | --- | --- |
| S1 | Replay the 2248 drawing at emission, halfway and contact | Radius 0, 6 and 12 light-years in 2248, 2254 and 2260. One receipt even after skipping and reopening. |
| S2 | Preview a 2260 report and move the probe after sending | Earth arrival stays 2272. No incoming content appears until it reaches the probe. |
| S3 | Inspect a destination, complete an unrelated calibration, then record the Middle follow-up | No transferred period. The weak feature fades. Both traces remain available and the landscape remains labelled. |
| S4 | Play both eight-year choices from the same 12-light-year save | Pier changes in 2276 regardless. The early reply arrives before the 2288 bulletin. The later reply arrives after it. Replay preserves original captions and artwork. |
| S5 | Ignore the personal letter while advancing a test clock | The pier change and bulletin still occur. No duplicate after reload or reference in the guide before receipt. |
| S6 | Open **Replay the years** from the shore and from Mail. Step through the dated stops, rewind, then reopen a letter. | The ages follow the original recording and reception dates. The light reaching Lumen agrees with the ship’s position. No pending bulletin appears. All captions get at least 4.5 seconds during continuous play. The saved journey is unchanged. |
| L1 | Complete the episode with all demonstrations declined | No explanation blocks progress. Commit dates, sources and uncertainty remain visible. |
| L2 | Dismiss one offer, reload, revisit the same tool on another target and start another campaign | No repeated invitation. Guide remains available. Manual reset enables first-use offers again. |
| L3 | Use Explain this on the eight-year preview, replay a lesson and close it | Same selection, focus, unsent draft, time, available window and evidence as before. |
| L4 | Search “dip” offline, pin an entry, add a note and reload | Reopen from Notes, edit and remove the annotation without changing the source or another campaign. |
| L5 | Test keyboard navigation, 200% zoom, captions and reduced motion | Read the samples and dates, finish a walkthrough, exit and resume with the keyboard alone. |
| L6 | Press ? or choose **Why two dates?** in the replay. Close the lesson and try reduced motion. | The age lesson pauses playback without changing the selected year. Manual controls still reach every stop. The model label stays clear of both the planet and the date controls. |

Ask a first-time player what they think a dip means, then invite them to find out more. Ask a returning player to locate a note without triggering a walkthrough. Record observed comprehension separately from automated results.

## Planet and sky checks

- [x] Compare at least four distinct environments across Earth, Venus and the three destinations. Confirm target identity survives a reload and repeated orbit changes. Look for distinct landforms or cloud structures even in greyscale.
- [x] In Compare size, a two-Earth-radius disc has twice Earth's diameter. An unknown radius never turns into a measured value. Surface reconstructions stay labelled.
- [x] Look home from the [Proxima reference](planet-generation.md#looking-home-from-proxima-centauri). The Sun is in Cassiopeia and Earth is unresolved. Changing the seed cannot move measured stars. At home use the local Sun view, avoiding a zero-distance projection.
- [x] Compare two positions in the same system and one in another system. Check that nearby stars shift more than distant ones for equal transverse observer displacement. A missing distance cannot yield a spurious nearby star.
- [x] Open the optional guide and return to the original camera with the same time, evidence and pending mail.
