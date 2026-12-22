# The Light We Sent

> A child on Earth asks for a picture of an ocean. Who will be there when your answer arrives?

You are Lumen, an intelligence sent into interstellar space carrying Earth's biological and cultural archives. Choose where to look, test what you think you've found and decide what to tell the people waiting at home.

**First Light** is a playable, single-player episode for desktop browsers. Fly to one of three real systems, investigate a simulated atmosphere and send a letter home. Start another journey to take a different route.

[![The title and Lumen above the night side of Earth, captured in the game](docs/screenshots/revision/01-title.png)](docs/playtest-revision.md)

Choose **Enable sound** on the title screen for the six-part score. After the reply, choose **Replay the years** to follow each letter and see how old Amara is when it arrives. [See the revised flight, instruments and pier](docs/playtest-revision.md).

## Run locally

Use Node.js 24 and npm. From the repository root run

```sh
npm ci
npm run build
npm run preview -- --port 4173 --strictPort
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/) and choose **Begin**. Keep the server running for the first load. Settings shows **Ready offline** once the local game files are cached. Use the same browser profile, hostname and port next time. Closing all game tabs allows a pending offline update to activate. Stop the server with Ctrl+C.

For development, `npm run dev` serves editable source without offline caching on a separate origin. Neither mode needs cloud credentials, Spark or an AI service. The initial dependency install and optional browser download use the network. The game runs from bundled files. Archive links open only on request.

### Controls and saves

- Tab moves between controls. Enter or Space selects. E observes where shown. Use the arrow keys in the destination list and on sliders. Hold Shift for fine adjustments on the practice curve.
- Drag a world to rotate it, or use its turn controls. Escape closes a view or opens Settings. The top bar has fullscreen and sound controls. Captions work with sound off.
- Press **?** for a short explanation or open **Guide** for demonstrations, controls and private notes. Settings can turn off shortcuts and first-use invitations. Reading costs no mission time.
- **Continue** returns to the latest journey. Settings → Saved journeys opens an earlier one. Use **Export journey** before clearing browser data or switching computers. Backups contain your notes. Imported journeys receive separate saves.
- For a short test, [Meridian](http://127.0.0.1:4173/?practice) starts a new game at a fictional 12-light-year destination. To jump to a letter already in flight, use Settings → Import journey and choose [meridian.json](docs/examples/meridian.json).

### Listen without playing

To render the [six movements](docs/playtest-revision.md#the-score) as a chaptered stereo MP3, install Playwright Chromium or set `CHROMIUM_PATH`. You also need FFmpeg with `libmp3lame` and `ffprobe`. Choose a new output filename.

```sh
npm run suite -- ../First-Light-Suite.mp3
```

For individual WAV files, run `npm run listen -- ../First-Light-Tracks`. Neither command needs a microphone or recordings from a player.

### Make a local playtest ZIP

With Python 3.9 or later, run `python3 scripts/pack.py ../First-Light.zip` after building. Choose a fresh filename. The ZIP includes the verified static files, a [short launch sheet](scripts/start-here.txt) and the synthetic save. Start the loopback server in the launch sheet before opening the game. To run the browser checks directly against a trusted, extracted ZIP, [set `FIRST_LIGHT_KIT`](docs/playtest-revision.md#test-the-download).

## Science and art

The [r001 release](docs/release.md) contains three NASA Exoplanet Archive entries, 7,346 selected Gaia DR3 sources and a Kepler light curve from MAST. A chart in **Find home** shows the direction of the Sun from the destination. The stars use a fixed catalogue epoch. Planet positions in the Solar System diagram are schematic.

The comparison spectra, CAL-01 exercises, planetary surfaces and correspondence are authored or simulated. Each reconstruction is one possible appearance. Atmospheric water alone cannot establish an ocean. The [credits](public/credits.txt) cover imagery, sound, data, fonts and software. Gaia data are licensed for noncommercial use under CC BY-NC 3.0 IGO. Commercial use requires licensing from ESA.

[![A reconstruction and its supporting simulated spectrum in the Atlas](docs/screenshots/14-world.png)](docs/verification.md)

Compare the three illustrated worlds in the Atlas. [Proxima Cen b](docs/screenshots/proxima.png) has fractured ice, [Ross 128 b](docs/screenshots/14-world.png) has impact basins and [GJ 876 b](docs/screenshots/gj-876.png) has bands of storms.

## Explore the science data

The [local PySpark and Delta build](lakehouse/README.md) recreates the exact game files. A second program ingests the full NASA planetary catalogue, a selected Gaia field and Kepler and TESS observations. Open the generated observatory to explore the data offline, or query the same snapshots in DuckDB. [See the measured results and model evaluation](docs/lakehouse-run.md). For a portable local copy, [back up the source files, receipts and Delta history](lakehouse/README.md#private-backup-with-original-downloads).

The [**Why is Amara 47?** notebook](notebooks/why-47.ipynb) follows a Gaia measurement through five local Delta tables. Change how long Lumen waits and work out the age Amara will be when she hears from you. [Setup and worked example](docs/lakehouse-run.md#from-a-star-to-a-birthday).

The [Databricks job guide](lakehouse/databricks/README.md) shows how to rehearse publication with an in-memory Blob emulator. [Terraform checks](infra/README.md) run against mocked providers. No Azure deployment is needed.

The [optional save API](service/README.md) uses the same game engine with FastAPI and a disposable local PostgreSQL database. Its tests cover two devices trying to send a letter at once. The browser still saves locally.

## Verify

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser tests use the production build and start their own server on port 4180. To use an installed Chromium, set `CHROMIUM_PATH` to its absolute executable path. See the [latest playtest and screenshots](docs/playtest-revision.md) and the [original M9 log](docs/verification.md) for the full matrix, offline updates and real-time reading test. To review changes on the same route, [compare both editions](docs/playtest-revision.md#compare-the-two-editions). The [playtest sheet](docs/playtest.md) keeps the human questions separate. Never commit player exports or raw catalogues.

## What changes as you play

- **Messages cross space at light speed.** Follow the expanding signal until it reaches Lumen. Sending an answer and hearing back are separate events.
- **Evidence brings the world into focus.** Trace each new detail back to an observation. Sometimes a second look makes the picture less certain.
- **Earth carries on.** A child grows up and a familiar pier changes while Lumen is away. A recording preserves the world as it was when someone pressed Record.

Play without interruption or open the [field guide](docs/field-guide.md) to inspect a reading, replay a short demonstration or keep a note.

## Design documents

| Read | Question |
| --- | --- |
| [Product brief and open decisions](docs/product.md) | What have we agreed on? |
| [Campaign and correspondence](docs/narrative.md) | How does a story span generations? |
| [Game design](docs/gameplay.md) | What makes the next observation worth taking? |
| [Art and interaction](docs/art-direction.md) | How does Lumen see and measure a world? |
| [Scientific data](docs/science.md) | Which claims can the evidence support? |
| [Local and Azure architecture](docs/architecture.md) | How do we publish a playable universe? |
| [First Light acceptance plan](docs/first-light.md) | What should we test first? |
| [Planets and local skies](docs/planet-generation.md) | What can Lumen see when looking back at the Sun? |
| [Visual reference library](docs/visuals/README.md) | How should the boards and sky chart inform gameplay? |
| [Field guide](docs/field-guide.md) | How do players learn at their own pace? |
| [Development backlog](docs/backlog.md) | What comes next and how is progress verified? |
| [Repository instructions](AGENTS.md) | How should development sessions resume? |
| [Implementation brief](docs/build-brief.md) | What should the first build deliver? |

First Light reached its first playable handoff at M9. M10 added the local lakehouse. The [M11 rehearsals](docs/backlog.md#extension--local-work-and-deployment-preparation) cover infrastructure, data jobs, release rollback and a separate save service. The live Azure demo is still pending.
