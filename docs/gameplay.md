# Game design

## A question worth following

The player chooses a route among three stars. Each offers a different question about light passing through an atmosphere. The closest offers the earliest chance of an answer. Amara’s drawing is waiting at the destination or reaches Lumen after arrival. The choice of route changes what the player can tell her and when.

| Step | Player action | Result |
| --- | --- | --- |
| Explore | Compare targets by distance, available instruments and unresolved questions | Select a destination and preview elapsed time |
| Detect | Pick a repeating dip or a suspicious spectral feature | Open the relevant instrument |
| Investigate | Align observed dips or compare molecular bands | See agreement, noise and alternative explanations |
| Discover | Record a claim and identify an uncertainty | Update the illustration and evidence in the Atlas |
| Decide | Spend another observation window or report now | Compare likely evidence gains with delivery dates |
| Transmit | Choose wording and attach an entry | Queue a letter and mark which memory it references |
| Reflect | Read a later reply or Lumen's note | Follow a new lead or continue the campaign |

## Two instruments

**Transit photometer.** Drag the trial period or use arrow keys to fold a brightness series. Mark the recurring dip. Show how a half-period can mix flat intervals and dips. Offer a hint on request after a mismatch. Accept a candidate period within the fixture's tolerance and let the player flag ambiguity. A recurring dip alone cannot confirm a planet.

**Spectrometer.** Overlay reference bands on a noisy spectrum. Highlight matched and missing features. Spend an observation window to improve signal quality or record an inconclusive result. Water vapour alone cannot establish a surface ocean. A fictional close-up image must carry a reconstruction label.

After the first successful use, offer automatic alignment for familiar patterns. Keep manual inspection available for anomalies.

## Campaign rules

1. Pin a catalogue release, story version, simulation version and seed at campaign creation.
2. Each chapter declares required evidence, instrument access and a minimum number of eligible targets. Evaluate these against available records before offering the chapter.
3. Rank eligible leads by relevance to the player's letters and recent discoveries. Offer meaningful alternatives. Use a tested reference observation if the release lacks a suitable puzzle.
4. Advance when the player submits a supported finding or explains why evidence is insufficient and proposes a measurement. Never require a particular planet to contain water.
5. Persist evidence IDs, message choices and outstanding questions. An old save keeps its original observations after a release update.

## Time and progression

Reading, inspecting charts and considering choices pause the clock. Committing to travel or another observation advances it by the displayed interval. Process crossed events in timestamp order. Collect mail in the inbox and allow replay.

Start with time and one optional follow-up observation as the first chapter's constraints. Later tests can add energy for instruments and materials for probes. Unlock tools through demonstrated knowledge. Keep the whale drawing, scientific findings and unanswered questions together in the Atlas.

A good stopping point closes one question and reveals another. Let the player save there without taking the next trip.

## First Light rules

The [First Light episode](first-light.md) follows one expedition to its first answer. Start a new journey to choose another destination. The main route uses the [r001 release](release.md). The separate Meridian fixture keeps the same test clock and both reply variants available at `/?practice`.

### What the player learns to do

1. **Look.** At Earth, move the focus across the sunlit limb. Mark the thin illuminated band. Lumen records a reference image and asks whether it can identify the gases by colour alone.
2. **Compare.** At Venus, compare two labelled atmospheric reference spectra. Select the band where Venus absorbs more light. Hiding and restoring either line is an optional aid. Both lines must be visible when answering. This unlocks the spectrometer. The map opens after the comparison.
3. **Choose.** Compare three systems. Show one research question, available observations and elapsed years for each. Let the player pin two stars and toggle between them before committing.
4. **Interpret.** At the destination, open Amara's letter, save the drawing and pick what to remember. Complete the archive calibration, then investigate the selected world. Keep the calibration star's name visible.
5. **Answer.** Spend the window or send now. Attach one finding, choose a personal line and confirm the delivery year. Advancing to Amara’s response processes any intervening bulletin first.

### State transitions

| State | Input and condition | Persistent effect | Next |
| --- | --- | --- | --- |
| HOME | Mark atmospheric limb | Earth reference | CALIBRATE |
| CALIBRATE | Compare labelled samples | Spectrometer unlocked | MAP |
| MAP | Confirm eligible route | Store route, advance clock, collect intercepted messages | ARRIVAL |
| ARRIVAL | Open letter and choose a memory | Store drawing and memory key | CURVE |
| CURVE | Submit candidate period or supported ambiguity | Archive exercise result | SPECTRUM |
| SPECTRUM | Mark bands or missing coverage and record interpretation | Observation 1 | DECIDE |
| DECIDE | Confirm follow-up if window remains | Advance eight years, expose second trace, consume window | REVIEW |
| REVIEW | Compare traces and record revised interpretation | Observation 2 linked to first | COMPOSE |
| DECIDE | Select send now | Draft using observation 1 | COMPOSE |
| COMPOSE | Confirm valid attachment and reply | Enqueue one letter and record action ID | IN_TRANSIT |
| IN_TRANSIT | Advance to reply | Process Earth receipt and later incoming response | CODA |
| CODA | Open response | Record callback, unlock optional lead and save | ATLAS |

Opening the Atlas, editing an unsent draft, reading help or cancelling a preview never advances time. Back from COMPOSE returns to DECIDE before the window is spent and REVIEW afterwards. Revisiting REVIEW never charges time again. Resume at the last committed state with instrument selections restored. If persistence fails, preserve the draft and retry the same action ID.

### Returning to a scene

Escape closes a dialog or returns to the preceding choice. It cancels a course preview or the confirmation to spend eight years, and returns a reviewed letter to editing. At an instrument it goes back to orbit. In other scenes it opens Settings. The browser can reserve the first Escape for leaving fullscreen. Where a preview replaces its trigger, focus moves to a safe action, such as Cancel or Edit. Reopening and closing the Guide restores the previous control.

The E key acts only on a displayed observation shortcut. Waiting for a signal requires an explicit choice. Settings → Single-key shortcuts can turn off E and ? together. The Guide lists the controls under its topic index. A device preference for reduced motion takes effect immediately and overrides the game switch.

Signal playback pauses behind a dialog. Changing sound during a captioned recording keeps the same place in the recording. Opening another view stops the recording so a replay from the Atlas can play alone. The soundtrack starts on request. With sound off or unavailable, the player can read the complete description or play the timed captions.

### Local saves in First Light

A turn that sends a message, advances the clock or commits a reading waits for a successful write. The browser commits a single record with the campaign ID, revision and complete outcome. A retry uses that same revision and report ID. Across tabs, keep a conflicting draft as a new journey or reload the newer revision. If storage is disabled, players can explicitly continue in memory and export a backup before leaving.

Settings lists journeys and provides local JSON import and export. The [sample backup](examples/meridian.json) starts after the eight-year wait. The reader checks the selected release, evidence, dates and message history against a deterministic replay. A valid import gets its own ID. Invalid or incompatible local records remain untouched and can be exported. Keep the matching game files for unsupported versions. First Light reads version 1 with the released `r001` or `practice-1` snapshots, stories `first-light-1` and `first-light-2` and clock `radial-1`. The reader cannot reconstruct data missing from intermediate development builds.

### Photometer exercise

Use the [calibration fixture](science.md#instrument-fixtures) for the first puzzle. Its walkthrough is optional. The player chooses two dips to propose a separation. A dial folds all samples into one cycle. Its range is 1–10 days with 0.1-day steps and a separate fine step of 0.01 day. Mark which cycles the samples came from. Keep gaps visible.

- At half the true period the dips overlap, but normal samples also occur at that phase. Highlight one contradictory sample when the player requests a hint.
- At twice the period the folded view shows two dips. Let the player halve the trial period in one action.
- Accept the fixture's candidate period with three aligned events and no contradictory midpoint samples. A deliberately gapped variant also accepts a marked gap and a request for another cycle. For a mismatch, mark the conflicting sample and let the player request an explanation.
- Offer hints and an annotated example through the guide only on request. No hint costs time. After one completed exercise allow assisted alignment, leaving interpretation to the player.

### Spectrometer exercise

Selecting a band toggles the matching region on the observation and the reference. Players can mark a match, mismatch or missing coverage. A missing region has no measured depth. The second trace appears beside the first so a player can say what changed.

| Route fixture | First evidence | After the optional window | New question |
| --- | --- | --- | --- |
| Near | One shared band, second obscured | A second compatible band appears | Could a different molecule fit? |
| Middle | One feature above noise | Feature weakens below the teaching threshold | Did the first reading capture noise? |
| Far | Two candidate features | One repeats, one region is missing | Which wavelength should we revisit? |

These are authored exercises mapped to three real destinations during release preparation. Each route also needs distinct source evidence such as its host distance. The map previews the observational challenge while withholding the second trace.

### Why spend eight years?

The window represents waiting for a suitable geometry and collecting repeated samples. Eight years is an adjustable story value, independent of the real planet's period. Display both timelines and warn that an extra observation might weaken a claim. Early replies preserve the original reading. Later replies can include a comparison. Both unlock a personal response and one scientific lead. Never award extra points for certainty.

### Replay and progression

For each chapter, filter by available evidence before ranking. Break ties with a stable hash of seed, chapter ID and target ID. Save the offered IDs in order. Opening the map repeatedly cannot reroll a mission. If a target is ineligible, use a reviewed substitute or an explicitly named archive exercise. Block release if the three First Light routes cannot be assembled.

The first playthrough rewards a new ability, a personal keepsake and a finding the player can explain. The second should offer a different scientific puzzle and a different piece of family history. Test whether players reopen the drawing or investigate the new lead without a reward prompt.

## How the three mechanics meet in one decision

**Follow a message.** From the map or the inbox, choose a received signal and step through emission, travel and arrival. On the route map compare a prospective outgoing reply with one sent after the extra window. The preview is reversible. Its dates, the inbox and the actual journey share the [signal calculation](science.md#signal-geometry). Before reception, show no message content or sender identity.

**Build a view of the world.** Keep a layer history per destination. Each layer names its evidence and what remains uncertain.

| Player action | Visible result | Limit |
| --- | --- | --- |
| Select a catalogue target | Point of light with distance and host | No visible terrain |
| Inspect its own catalogue record | Dotted orbit if supported, otherwise a position marker and an unknown field | A practice curve never populates a different target |
| Examine the simulated atmosphere | Stippled model, marks at sampled regions and gaps elsewhere | A shared feature stays ambiguous |
| Record a finding, even an inconclusive one | Optional imagined landscape beside the trace | Keep Reconstruction on screen and preserve the unresolved questions |
| Reobserve | Compare versions. Dim the Middle route's weak feature and keep its earlier trace selectable. | Extra time can reduce confidence. Never erase a prior observation. |

**Hear Earth change.** An independent dated event alters the old pier in Amara's town. The player's choice changes which pier she knows at recording. The event has its own incoming bulletin, separate from her personal letter. Keep it in the chronological log when a fast-forward crosses it. The [story example](narrative.md#the-pier) defines what is safe to reveal.

At any point the player can open [Guide or Notes](field-guide.md). Help is a separate view over paused state. Completing an explanation awards no advantage. Only observations change the Atlas evidence. A guide demonstration never consumes a live attempt or observation.

### Implemented archive stop

The r001 journey moves from CAL-01 to a separate real Kepler record. Players can align it by hand or request an interval computed from the dimming events. They choose a possible transit or ask for more cycles, then return to orbit before observing the destination. The synthetic 12-light-year regression route keeps its original shorter sequence. After a real route's simulated reading, the Atlas opens on the new revision before the date comparison or draft. Returning to orbit from an instrument keeps its selections. No additional time passes at these stops.

## First Light playtest revision

- The Earth sights identify atmosphere, cloud and ocean. Venus accepts a direct comparison. Pinning two stars compares first-report dates, including the wait for initial contact.
- The crossing can be paused, replayed or scrubbed. It uses Earth time and the light travel time back to the Sun. Only Skip crossing or Enter orbit commits the journey.
- In Kepler, pick two numbered dips. The instrument divides their time separation by the number of intervening cycles, then tests the trial spacing against all four centres. The two picks persist. The dial and automatic alignment remain available. A fifth dip is a prediction beyond these data.
- The spectrometer keeps both template comparisons while you switch between them. It stores the active one on exit and the selected reference in the evidence record. Two readings below the threshold count as a match when the reference expects a clear band. Missing coverage is a separate answer.
- Orbit is available in the Atlas without having to open Sources. The orbit and signal players preview one cycle or one light crossing. The outward report plays its projection once, except with reduced motion. These players never advance mission time.
- After the letter closes, **Watch the tide** opens a wider view. An iron-rail letter can be compared with the timber only once the 2276 bulletin has reached the ship. The new view never borrows a recording from the earlier date. The original reply stays in Mail.
- After a reply, choose **Replay the years** at the shore or in Mail. The separate replay starts when six-year-old Amara sends her drawing. Choose an event, use Previous and Next, or drag the year. Left and Right move one year. Play compresses the trip into 18 seconds of travel and holds at closely spaced events so each caption has at least 4.5 seconds. Hiding the tab, opening the Guide or selecting a date pauses playback. Reduced motion keeps all manual controls.
- The replay reads the original journey. A drawing caught at the instant of sending shares a stop with the outgoing letter. A bulletin appears only after actual receipt. The distance chart has no action that writes to the campaign. Escape returns focus to the control that opened it. Saved journeys and screen reader landmarks use the same descriptive stage names.
