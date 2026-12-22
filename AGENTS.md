# The Light We Sent

This file applies to work in this repository. The player is Lumen, an empathetic AI sent by people on Earth. A child asks about oceans. The player's scientific choices shape what they can say and who hears the answer.

## Start a session

1. Read the user's current task, inspect the working tree and recent commits, and preserve unrelated edits.
2. For implementation, read [the build brief](docs/build-brief.md), [backlog](docs/backlog.md) and [acceptance plan](docs/first-light.md). Resume the first unfinished dependency in scope. Do not reset existing progress.
3. Read [product](docs/product.md) for agreed goals, [gameplay](docs/gameplay.md) for transitions, [science](docs/science.md) for numeric rules and [narrative](docs/narrative.md) for lines. Check [art direction](docs/art-direction.md) and open the relevant [boards](docs/visuals/README.md) before changing a screen. [Architecture](docs/architecture.md) separates local work from the later Azure target.

## Implementation compass

- Keep First Light playable from bundled files on a local server. Avoid runtime calls to archives or AI services. Do not provision Azure, publish a deployment or start paid jobs without explicit user direction.
- Prefer TypeScript, React, Vite, Canvas and IndexedDB for the initial build. Respect an established compatible toolchain. Keep time calculations, evidence rules and story selection in deterministic functions independent of UI, real time and storage.
- Use one clock for travel, interception, Earth events and letters. The map reads the same state as the inbox. Previews, skipping animation and reopening mail cannot trigger extra events.
- Keep per-target evidence and earlier revisions. Label source, estimate, simulation and reconstruction in every surface. Missing observations are unknown. Water vapour alone cannot establish an ocean.
- Characters on Earth have dated histories. Lumen knows only what has reached the vessel. Store recording dates and chosen variants. Protect the player's keepsakes across reloads.
- Use cinematic pixel art for exploration and spare scientific instruments for analysis. Keep generated boards as references. Build real controls and accessible text. Support keyboard, pointer, reduced motion and equivalents for charts and sound.
- Ship only small attributed data extracts and assets with suitable usage rights. Keep secrets, raw archives, build output and local player saves out of Git. Use synthetic fixtures for deterministic tests.

## Verification and handoff

Discover commands from the repository. At M0 establish reproducible install, dev, typecheck, test and production build commands and document them. Run relevant checks after each milestone. Test visible changes in a browser and record what was actually exercised. Before the episode handoff, run the full acceptance matrix, offline reload and accessibility checks. Report missing checks explicitly.

Keep changes reviewable. Record completed milestones in [the backlog](docs/backlog.md) with checks, evidence, remaining issues and the next step. Update the owning spec alongside intentional changes to behaviour. Never mark a check complete based on a mockup. Stop the first build at M9 unless the user expands scope.

## Teaching without interruptions

Follow [the field guide](docs/field-guide.md). Prefer a short verb and a visible result over a paragraph. Offer an optional demonstration once per concept. Keep manual help and notes reachable anytime, even after dismissal. Keep dates, units, uncertainty and source labels visible without help. Test all paths with help declined and with a replay midway through a draft. Private notes stay local in First Light.
