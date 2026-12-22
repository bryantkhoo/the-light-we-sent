# First Light · prototype plan

**Proposed duration** of 30–45 minutes. Test whether a scientific observation feels different when someone is waiting for the answer. Use a small pinned release and an authored mail thread.

## Playable sequence

1. **Wake up.** Meet Lumen over Earth. Identify an atmospheric feature and create the first Atlas entry.
2. **Calibrate.** Visit one other Solar System world. Switch from cinematic exploration to instrument view and back.
3. **Choose.** Compare three real stellar destinations. Preview travel time and communication delay. Commit to a route.
4. **Listen.** Receive Amara's question and save the whale drawing. Pick a response that can be recalled later.
5. **Investigate.** Align a light curve in an archival exercise. Compare a clearly simulated spectrum against reference bands. Record what the data supports.
6. **Decide.** Send the available evidence now or spend a further observation window. Preview how the delivery date changes.
7. **Return a message.** Read the resulting letter after advancing mission time. End with a personal reflection and one optional lead.

## Acceptance checks

- [ ] A fresh local session can finish using only bundled observations and no cloud credentials.
- [ ] Two routes yield different observations while both satisfy the chapter objective.
- [ ] Keyboard and pointer users can inspect the same data. Closing an instrument keeps the selected target.
- [ ] Players can complete the chapter with an inconclusive finding. No path requires treating water vapour as proof of an ocean.
- [ ] Reading a letter for five minutes costs zero mission time. A committed observation advances the clock exactly as previewed.
- [ ] The stationary and moving signal examples in [scientific data](science.md) pass. Saving and reopening never duplicates a letter.
- [ ] Changing the reply changes a later callback. The whale drawing remains accessible after the ending.
- [ ] A new release leaves an existing campaign's measurements and queued mail unchanged.

## Production order

First storyboard the orbit, instrument and reply screens. Then test the observation puzzle and timeline with fixed fixtures. Connect the versioned catalogue once the two choices produce understandable consequences. Evaluate desktop play before expanding to mobile or provisioning Azure.

During playtests, ask what the player discovered, what remains unknown and when their reply arrives. Record where a player pursues a second lead without prompting.

## Test plan for the first implementation

Use the [build brief](build-brief.md) for execution order. These are planned checks. No prototype has passed them yet.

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

- One receipt, one response, one remembered attachment and no duplicate Atlas entry after reload.
- The second trace appears only after spending the observation window. Waiting advances both delivery and return by eight years while Lumen is stationary.
- Uncertainty is always an available conclusion. No response calls an ocean confirmed.
- A pause or cancelled preview leaves committed dates, evidence and the window untouched.
- The next lead remains optional. Exiting and resuming preserves the last committed scene.

### Failure and usability checks

Test an incomplete release, a missing source link, an invalid save version, a rejected storage write and a double activation of Send. Verify recoverability without overwriting an existing campaign. Complete a keyboard-only run with reduced motion, inspect both chart tables and play the sound route muted. Check desktop layouts at 1280 × 720 and 1440 × 810. Record a separate mobile feasibility result for mail and evidence.

### Evidence to keep

Record the build revision, release, seed, route, chosen memory, expected and actual dates, test command and result. Capture a screenshot of the first view, an instrument, the time comparison and the reply. Distinguish automated checks, observed browser behaviour and human playtest feedback.
