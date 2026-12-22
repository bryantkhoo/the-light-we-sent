# Game design

## A question worth following

The player opens Amara's drawing while looking at three stars. One has a striking light curve. Another has an uncertain spectrum. The closest offers the earliest chance of an answer. Selecting one changes what the player can tell her and when.

| Step | Player action | Result |
| --- | --- | --- |
| Explore | Compare targets by distance, available instruments and unresolved questions | Select a destination and preview elapsed time |
| Detect | Pick a repeating dip or a suspicious spectral feature | Open the relevant instrument |
| Investigate | Align observed dips or compare molecular bands | See agreement, noise and alternative explanations |
| Discover | Record a claim and identify an uncertainty | Update the illustration and evidence in the Atlas |
| Decide | Spend another observation window or report now | Compare likely evidence gains with delivery dates |
| Transmit | Choose wording and attach an entry | Queue a letter and mark which memory it references |
| Reflect | Read a later reply or Lumen's note | Follow a new lead or continue the campaign |

## Two proposed instruments

**Transit photometer.** Drag the trial period or use arrow keys to fold a brightness series. Mark the recurring dip. Show how a half-period can mix flat intervals and dips. Reveal a hint after a mismatch. Accept a candidate period within the fixture's tolerance and let the player flag ambiguity. A recurring dip alone cannot confirm a planet.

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

The following is a playable design proposal for [First Light](first-light.md). Use the fixed test data below to tune decisions before substituting released observations. The full campaign retains free choice of target. The prototype follows one expedition to its first answer.

### What the player learns to do

1. **Look.** At Earth, move the focus across the sunlit limb. Mark the thin illuminated band. Lumen records a reference image and asks whether it can identify the gases by colour alone.
2. **Compare.** At Venus, compare two labelled atmospheric reference spectra. Toggle a reference line and select the region where the two differ. This unlocks the spectrometer. The map opens after the comparison.
3. **Choose.** Compare three systems. Show one research question, available observations and elapsed years for each. Let the player pin two stars and toggle between them before committing.
4. **Interpret.** At the destination, open Amara's letter, save the drawing and pick what to remember. Complete the archive calibration, then investigate the selected world. Keep the calibration star's name visible.
5. **Answer.** Spend the window or send now. Attach one finding, choose a personal line and confirm the delivery year. Advancing to the next incoming letter closes the episode.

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

### Photometer exercise

Use the [calibration fixture](science.md#instrument-fixtures) for the tutorial. The player chooses two dips to propose a separation. A dial folds all samples into one cycle. Its range is 1–10 days with 0.1-day steps and a separate fine step of 0.01 day. Mark which cycles the samples came from. Keep gaps visible.

- At half the true period the dips overlap, but normal samples also occur at that phase. Highlight one contradictory sample when the player requests a hint.
- At twice the period the folded view shows two dips. Let the player halve the trial period in one action.
- Accept the fixture's candidate period with three aligned events and no contradictory midpoint samples. A deliberately gapped variant also accepts a marked gap and a request for another cycle. Random guesses produce a specific observation to examine.
- Give the first hint on request and an annotated worked example on the next request. No hint costs time. After one completed exercise allow assisted alignment, leaving interpretation to the player.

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
