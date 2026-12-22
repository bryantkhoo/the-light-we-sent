# Product brief

## Agreed direction

**The Light We Sent** is a hopeful science adventure for players who enjoy exploring unfamiliar places, solving observational puzzles and getting to know people through letters. Players can learn the science as they go.

- Humans send Lumen to preserve the possibility of a future for humanity. Earth is still inhabited. Lumen carries biological and cultural archives.
- Lumen has an internal monologue, curiosity and emotional understanding from the opening scene. Player decisions shape what Lumen remembers and how those feelings develop.
- An authored campaign provides direction. Players choose which systems to investigate and which evidence to pursue.
- Time is central. A question from a six-year-old can take generations to answer. The correspondence should leave the player hopeful.
- Cinematic pixel art frames exploration. A spare digital observatory appears during investigation.
- Design for a fullscreen desktop browser first. Evaluate mobile after testing legibility and touch interactions.
- Use real astronomical data and make Azure Databricks a practical learning platform. Keep the game playable locally without a deployed workspace.

## Player experience

A promising world should give the player a reason to stop. Its measurements should give them a question to answer. A person back home should give them a reason to care about the answer.

The first playtest should tell us whether players can explain a discovery, distinguish a measurement from an imagined world and predict who might receive their reply. Watch whether they voluntarily pursue another lead after finishing the chapter.

## Open decisions

| Question | Working proposal | How to decide |
| --- | --- | --- |
| How long should a chapter take? | Test a 30–45 minute first experience | Record where players lose interest or feel rushed |
| How much time should an extra observation cost? | Preview two possible delivery dates before committing | Ask players to explain the trade-off and observe whether both paths attract interest |
| How should the pixel art move? | First Light uses layered opening art and rotatable 3D destinations | [Compare the renderer trials](verification.md#visual-and-accessibility-review) and watch whether players recognise the same world across layers |
| How much of the campaign belongs on phones? | The first touch layout stacks the story and evidence | Test precision, graph reading and scrolling on physical phones |

Detailed proposals live in the linked [design documents](../README.md). Record a decision here when it changes the agreed direction.

## Product requirements for First Light

The first audience is a curious player with no astronomy background. A second audience is the person maintaining the scientific catalogue. A new release should improve the questions available to future players while preserving what an existing player learned.

| ID | Requirement | Evidence of success |
| --- | --- | --- |
| P1 | Give the player a personal reason to investigate | A player can say why the drawing matters and reopen it |
| P2 | Make observations understandable through interaction | A player explains why a brightness dip repeats and what remains uncertain |
| P3 | Give route choice a visible consequence | Two routes expose different evidence and communication dates |
| P4 | Make elapsed time predictable | Before sending, a player can identify the year Earth receives the report |
| P5 | Reflect a remembered choice | An attachment or reply changes with the thought selected on arrival |
| P6 | Keep play independent of cloud compute | A local session can finish without credentials or network requests to external services |
| P7 | Preserve the record | A save reopened after a catalogue update shows its original observations and pending mail |

### Scope boundary

Build the [First Light episode](first-light.md) first. One complete episode tests the premise. Later chapters, online accounts, cloud saves, production data refreshes, ML experiments and a full phone interface belong to later milestones. The [Azure architecture](architecture.md) remains the target for the data platform.

### Playtest decisions

Start with five exploratory sessions if volunteers are available. The [playtest sheet](playtest.md) is ready for those sessions. Observe without coaching through the first attempt. Ask the player to describe the observation, predict the receipt date and point out which image was imagined. Capture the player's own words with permission. Treat this as qualitative evidence.

- If players cannot explain the two dates, revise the preview before adding a longer journey.
- If players consistently infer an ocean from one feature, change the instrument feedback and attachment labels.
- If every player picks the same option because it looks like the correct answer, revisit the presentation and cost of waiting.
- If players remember the chart but forget the recipient, reconnect the letter to the observation earlier.

## Document ownership

This brief records product direction. [Gameplay](gameplay.md) owns transitions, [science](science.md) owns timing and measurement rules, [narrative](narrative.md) owns dialogue, and [art direction](art-direction.md) owns presentation. Update matching [acceptance checks](first-light.md) when changing a rule. The [build brief](build-brief.md) identifies the next implementation boundary.

## Three signature mechanics · agreed

| Requirement | Player experience | First Light proof |
| --- | --- | --- |
| P8 · Light-cone correspondence | Follow a message from its place of emission until its expanding wave reaches the recipient. | Replay the interception of the whale drawing and preview the return journey of a report. |
| P9 · A universe that comes into focus | See the model change with the evidence. Compare earlier readings and the imagined landscape. | Reveal distinct layers for the destination and revise one when the next sample contradicts it. |
| P10 · Earth carries on | People and places change on their own schedules. What Lumen learns travels at light speed. | The same coastal event happens on both routes through the eight-year choice. Its order relative to Amara's recording changes. |

**P11 · Learn at your own pace.** The [field guide](field-guide.md) provides optional first encounters, manual explanations and persistent player notes. All routes work with every tutorial skipped. The action itself, scientific status and cost of a commitment are always visible.

Ask playtesters to show where the letter was while they travelled, what is still unknown about the illustrated world and what changed back home. Ask a returning player to recover an explanation without restarting. Use their answer to improve the interaction before adding more text.
