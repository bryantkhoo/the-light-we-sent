# Art and interaction

**Agreed visual pairing.** Use cinematic pixel art for exploration (A, Cosmic Solitude) and retro scientific instrumentation for investigation (B, Digital Observatory). The same scene should stay recognisable as Lumen changes how it looks at the world.

## One encounter in two views

In orbit, a tiny gold probe faces a curved indigo horizon. A coral sunrise catches a few ridges. Leave room around the probe. The only persistent text is the target name and one action, **Observe star**.

On activation, keep the star in place. Fade the terrain into stippled contours. Add an ivory reticle, mint measurement ticks and an amber trace. The trace comes from the selected observation. Selecting a dip marks that sample and reveals its time and normalised flux. Returning to orbit restores the same framing.

| Surface | Primary interaction | Information to retain |
| --- | --- | --- |
| Star map | Select a star or navigate an equivalent list | Distance, travel duration and unanswered question |
| Orbit | Focus the object and press E or activate the visible action | Target and one next step |
| Observatory | Select samples, adjust a parameter, record a finding | Units, uncertainty, source and instrument state |
| Atlas | Reopen an illustration and its supporting evidence | Discovery date, reconstruction label and Lumen's note |
| Mail | Read a letter, attach a finding, preview delivery and send | Recording date, receipt date and projected arrival |

## Visual and input tests

- Avoid a wall of cards, decorative charts and persistent navigation panels. Reveal one instrument at a time.
- Render text independently of the pixelated world. Compare 480 × 270 and 640 × 360 world buffers with the same readable type.
- Use keyboard and pointer equivalents, visible focus, text alternatives for charts and captions for audio. Use shapes as well as colour for matches and missing evidence.
- Offer reduced motion and a skip control for long transitions. Keep the player in control of when to read a message.
- Test a phone layout with one instrument at a time, tap selection and a bottom sheet for evidence. Avoid hover-only controls.

### First Light implementation

The layered sunrise keeps the authored shore lights, edge glow and cloud forms. Earth and Venus share that approach. The three new worlds use a 256-pixel software sphere with a seeded terrain map and a separate sky. Its surface and orientation are illustrative. Its rotation persists independently of measured star positions. The evidence layer uses the same centre, radius, axis and angle, with sparser stipples where the simulated data have gaps. The layer change takes 350 ms, snaps in reduced motion, and yields immediately to a drag. The player can always read the numbers below the graph.

The [comparison script](../scripts/scene-review.mjs) exercises both sunrise alternatives at two resolutions and a real rotating Atlas model. The experiment keeps the lettering and controls at browser resolution. The title uses custom pixel lettering. Play uses IBM Plex Mono. The guided introduction, illustrated views and instruments have independent text layers.

On narrow screens, a single scrolling column keeps the evidence table directly under the reading. The days alternate between two rows of touch targets. Selecting a day echoes its brightness above the chart. Fullscreen moves into Settings on the smallest layout. Phone support remains a feasibility study pending physical device tests.

## First Light screen specification

The proposed reference canvas is 1440 × 810 CSS pixels. Compose the world at 480 × 270 and upscale by three for the first comparison. Keep text, focus rings and chart labels in a separate high-resolution layer. At other sizes preserve the focal point, allow the world to crop and reflow text independently. Never crop an interactive target.

### Palette and type

| Token | Starting value | Role |
| --- | --- | --- |
| Space | #0D1021 | Quiet backdrop and text protection |
| Dusk | #36234B | Shadowed terrain and planetary limb |
| Sunrise | #FF9774 | Lit ridges, probe reflections and story accents |
| Paper | #F7F1DD | Primary text and recorded observations |
| Instrument | #A8E4CD | Reference lines, axes and measured coordinates |
| Signal | #FFC56D | Active sample, chosen action or focus |
| Dim | #ACB5C9 | Units and secondary dates on Space |

Use one readable monospace family with tabular numerals. Start at 18 px for letters, 16 px for controls and 14 px for units. Use bitmap lettering sparingly in the title. Keep letters to roughly 60 characters per line. Measure contrast against the actual background, adding a local dark backing where the planet passes behind text. Target 4.5 to 1 for normal text and 3 to 1 for controls and large type.

### Screen sequence and focus

| Screen | Composition and default focus | Input and exit |
| --- | --- | --- |
| 00 Title | Small probe in the lower third, title in open sky. Focus Continue if a valid save exists, otherwise Begin. | Begin opens Wake. Preserve existing saves when starting again. Settings returns to the invoking control. |
| 01 Earth | Horizon across the bottom right. The first selectable feature is the luminous edge. | Focus the limb and activate Observe. A named list offers the same action. Close the entry to continue to Venus. |
| 02 Venus | Preserve horizon position as the image changes to contours. Place reference labels beside the lines. | Mark the differing region to enable the map. Hiding either trace is optional. |
| 03 Map | Stars occupy the centre. A short ordered target list shares selection with the sky. | Pin two targets, inspect dates, then confirm one. Cancel restores selection and clock. |
| 04 Arrival | Show destination and a small incoming message marker. Keep the probe in frame. | Open Amara's letter, enlarge the drawing, choose a thought and return to the instrument. |
| 05 Photometer | Star identity above the curve. Raw samples above folded samples. Trial period directly beneath. | Select two dips, adjust period and submit. Preserve the last dial position when leaving. |
| 06 Spectrum | Trace across the middle with lettered bands. Dotted alternatives sit on the same axes. | Mark evidence, inspect missing coverage and open the decision view. After a repeat, align both traces horizontally in time order. |
| 07 Decision | Two rows with a common time origin. Show observation time, send year and Earth receipt side by side. | Focus Compare first. Require a deliberate confirm for spending the window. Keep send now available without a penalty prompt. |
| 08 Letter | Reading column with the attachment alongside. A compact header separates recorded, received and projected dates. | Inspect the attachment, edit or send. Restore the draft on return. |
| 09 Coda | The reply replaces the outgoing letter. Leave the new attachment in focus. | Replay audio, inspect the drawing or open the next Atlas lead. Offer Save and exit. |

### The same view in two modes

Keep one landmark and the observation target stationary during the change. Replace filled terrain with a stippled surface, introduce measurement ticks, then draw the trace. Aim for a 350 ms transition. A reduced-motion setting swaps views instantly. Keep focus on the selected object across the swap.

Example of the decision view for the [shared clock test](science.md#shared-clock-test). Place these lines in the negative space next to the trace.

```text
AMARA      drawing received 2260                 12 ly

                        SEND       REACHES EARTH
  Send this reading     2260       2272
  Observe again         2268       2280

  A second reading may change what I can tell her.
```

The arrival year is the earliest the recipient could see the report. Do not reveal the identity of a future correspondent in advance. After a choice, make the next event explicit, such as “Advance to incoming reply”.

### Input and accessibility

| Action | Keyboard | Pointer or touch |
| --- | --- | --- |
| Change target | Arrow keys within list | Select star or list row |
| Activate | Enter or Space, E for Observe in orbit | Activate labelled control |
| Adjust period | Left and right, Shift for fine steps | Drag dial or use step controls |
| Change surface | Tab through navigation, named Atlas and Mail actions | Select text action |
| Back | Escape closes a view or opens Settings | Visible Back action |
| Help | ? opens the local explanation outside text entry | Explain this or Guide |
| Rotate | Arrows on the model slider or the turn controls | Drag the globe or tap a turn control |

Keep native text entry and browser shortcuts intact. Do not bind single letters while typing. Provide a numeric table for every plot, including time, flux and quality flag. Distinguish measured, reference and missing samples by solid, dotted and hatched marks. Announce only committed measurements to assistive technology. The waves recording needs a description of both the wind against the coat and the sound of surf.

### Edge states and responsive tests

- If a selected asset is unavailable, retain the save and offer Retry. Keep previously loaded evidence readable. Do not fabricate a replacement.
- If a save fails, retain the draft and display the unsaved state beside the action. Suppress repeated sends while committing.
- On a 1280 × 720 desktop check chart labels, attachment inspection and full keyboard play. At 200% zoom, stack plots and let the reading area scroll.
- At 390 × 844 try one view at a time. Start with mail and the evidence table. Use 44 CSS pixel touch targets, a visible dismissal control and no hover dependency. Record which puzzles need a different layout before promising mobile support.
- Compare a layered sprite sunrise with a pixel-rendered 3D version using identical framing. Judge shimmer, legibility, frame pacing and ease of authoring a second planet. Keep the first prototype independent of that decision.

## Signature interactions

Use the [twelve visual studies](visuals/README.md) to compare composition. Implement these interactions in the actual interface.

- **Map and signal history.** A mint route, amber expanding ring and single contact marker share a scale. A dashed path indicates a forecast. Step controls and a dated event list communicate the same information without motion. Keep future Earth events private.
- **Atlas comparison.** Toggle evidence and reconstruction in the same frame. Show the observed region, an explicitly missing region and a source link. Let the player step back to the last model after a contradiction. Retain the label on every illustrated attachment.
- **Earth memories.** Use the same headland and horizon in the two pier variants. Change the rail, sound and caption according to the recording date. Place recording and receipt dates on separate lines.
- **Teaching.** Keep a quiet Guide text action on every screen, including Title and Coda. Provide a local “Explain this” control. Give the one-time “Show me” invitation the same visual weight as “Try it myself”. Do not dim the world until the player opens help. On narrow layouts replace the instrument with the guide temporarily and restore the exact sample on return. Follow the [guide specification](field-guide.md).

## Sound

The score follows the scene. The four-note figure at sunrise returns on the pier at a slower tempo. Flight uses a repeating plucked pulse. The observatory leaves whole bars empty so a player can hear a reading lock in. The two letter scenes share a piano theme. A separate movement holds the decision about eight years. The three arrangements of each 16-bar phrase use different rests and upper parts.

Enable sound on the title or in Settings. The music and effects levels persist on this device. Sound starts only on request. The 13-second pier attachment lowers the music while playing. The changing rail, waveform and captions carry the same detail without audio. Hiding the tab silences the mix. No external samples or network access are needed.

Run `npm run listen` with a Playwright Chromium installation or set `CHROMIUM_PATH` to a local executable. Add `-- /tmp/first-light-music` to keep six stereo WAVs. The test renders one pass of each movement at 44.1 kHz in an OfflineAudioContext. It checks for silence, clipping, abrupt jumps and loss of stereo separation. It cannot judge a listener's comfort or the balance on a particular device.

The [listening copy](playtest-revision.md#the-score) starts each movement at its first bar and overlaps the previous tail by 3.2 seconds. The quieter instrument passages have a separate mix for the album. The [exporter](../scripts/suite.ts) uses the in-game cue names for chapter markers and checks the stereo stream, marker offsets and cover before saving. It writes a new file. Keep exports outside Git.

## Light and motion

Sun glints, the probe’s shutter, the moving crests at the pier and three gulls use independent pixel layers. The background paintings keep their original framing. The Earth sights and the illustration share a coordinate system, including on narrow screens. The in-game or device motion preference stops animated layers. A covered view pauses them.

Crossing projects the Gaia sample from a succession of points on the route, with the motion of the stars themselves held fixed. Scrubbing changes the light reaching Lumen and the view of the sky. The route diagram, time compression and foreground artwork are illustrative. The destination star uses the Atlas estimate of angular diameter at the catalogue orbit and effective temperature in kelvin. The close-up magnifies the disc. Its colours, simulated spots, rotation and coronal loops are artistic choices. No atmosphere, surface or planet photograph is implied.

At the pier, keep the wave and clock symbols beside their text. Separate the two actions by at least 20 pixels when they share a line. On a narrow phone, stack them in the same keyboard order.

In **The years between us**, the mint path follows Lumen. Gold lines bring letters, a coral dash carries the answer home and violet dots mark the harbour bulletin. The legend adds direction and line style. The ship, chart cursor and year control share one time scale. The illustration changes only at a dated event. Keep the recording year visible while the replay year moves. A short chime marks a change in the story. Each stop also has a caption and a labelled button.
