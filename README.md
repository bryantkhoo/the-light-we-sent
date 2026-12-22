# The Light We Sent

> A child on Earth asks for a picture of an ocean. Who will be there when your answer arrives?

You are Lumen, an intelligence sent into interstellar space carrying Earth's biological and cultural archives. Choose where to look, test what you think you've found and decide what to tell the people waiting at home.

**First Light · desktop browser game in development.** See the [backlog](docs/backlog.md) for the latest playable checkpoint.

## Run locally

Use Node.js 24 and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. To play the production build run `npm run build` followed by `npm run preview`. Serve the files over localhost. All runtime art, fonts, scientific samples and audio must ship locally with attribution. Only package installation and the optional Playwright browser download need network access.

## Verify

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The browser tests use the production build and start their own server on port 4180. To use an installed browser instead of downloading Chromium, set `CHROMIUM_PATH` to its absolute executable path. Never commit player exports or raw catalogues.

[![Concept art of a signal crossing space, a child's whale drawing and the reply from the shore](docs/visuals/02-signals.png)](docs/visuals/README.md)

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
| [First Light prototype](docs/first-light.md) | What should we test first? |
| [Planets and local skies](docs/planet-generation.md) | What can Lumen see when looking back at the Sun? |
| [Visual reference library](docs/visuals/README.md) | How should the boards and sky chart inform gameplay? |
| [Field guide](docs/field-guide.md) | How do players learn at their own pace? |
| [Development backlog](docs/backlog.md) | What comes next and how is progress verified? |
| [Repository instructions](AGENTS.md) | How should development sessions resume? |
| [Implementation brief](docs/build-brief.md) | What should the first build deliver? |

The [product brief](docs/product.md) records the agreed direction. Detailed mechanics, scenes and technical choices are working proposals unless marked agreed.
