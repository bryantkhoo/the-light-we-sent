# Campaign and correspondence

## The Seed and the Long Goodbye

Humanity gives Lumen a copy of what it knows and a collection of things people would miss. A recipe, a whale drawing and an ocean recording sit beside the scientific archive. As the distance grows, the people who answer Lumen change.

Lumen is already curious and empathetic at activation. Give the player choices about what deserves attention. Let a later line recall a specific choice. Keep the voice precise, warm and occasionally funny. Leave stretches of quiet around an important message.

> **Mission Control** — How do you feel?
>
> **Lumen** — I believe I am excited. I would also like to see Saturn.

## Proposed chapter sequence

| Chapter | Dramatic question | Player action that advances the story |
| --- | --- | --- |
| Prologue · The Pale Blue Dot | What do we mean by home? | Record Earth as the first Atlas entry and identify one sign of its atmosphere |
| I · Familiar Light | How different can neighbouring worlds be? | Compare Earth with one Solar System world and calibrate an instrument |
| II · The Space Between | Who will hear me? | Choose a star and forecast when a reply could reach Earth |
| III · Other Suns | How do we find an unseen planet? | Interpret a light curve and report what remains uncertain |
| IV · A Thousand Possible Homes | What evidence is enough? | Compare candidates and recommend a target or a follow-up observation |
| V · The Things We Carry | What should someone know about Earth? | Pair a scientific finding with a memory from the archive |
| VI · Under Another Sun | What future can Lumen offer? | Present a plan to settle, build a habitat or keep searching, citing prior discoveries |

Chapters set questions. The [mission rules](gameplay.md) select suitable observations from the campaign's catalogue. Character callbacks depend on letters and elapsed time, so optional investigations can change the ending.

## Amara and the whale

Amara sends her drawing from Earth in 2248. New journeys use [the second edition](../src/engine/secondEdition.ts). Older saves select the [first edition](../src/engine/firstEdition.ts) on replay, including the text of letters still on their way. Both editions use the same r001 observations and clock.

> Lumen, have you found any oceans yet? If you find a planet that’s all sea, can you send me a picture? I drew you a whale. I only had one blue so the water is the same colour.

Save the drawing in the Atlas on receipt. Let the player promise to look, ask what the ocean sounds like or thank Amara for the drawing. Remember the choice even if the player never finds an ocean.

- **Promise.** A later observation of water vapour recalls the promise. Lumen has to decide how to describe the uncertainty.
- **Ask.** An answering letter can carry a recording of waves. Play it over the view of a silent world, with captions and a replay control.
- **Thank.** A later family letter includes a second drawing. Display both in the archive.

If the image reaches Amara while she can still answer, let her reply. A later delivery can reach her family. Use authored family dates and an explicit handover of the correspondence. No scene depends on a predetermined death during play.

> Grandmother asked us to write back if you ever found her ocean. We put your picture beside the whale.

If the evidence stays inconclusive, send an honest sketch of a possible world with its uncertainties. The relationship can still reach a satisfying conclusion.

## Timing fixture

With Lumen stationary 12 light-years away, Amara sends her question at six. She is 18 on Earth when Lumen receives it and 30 when an immediate reply reaches her. Waiting eight years makes her 38 at delivery. Waiting 60 years makes her 90. At that point the family's story determines who answers. A new message from Earth needs another 12 years to reach stationary Lumen.

Use the [clock rules](science.md) for moving targets. Show the sender's age at recording separately from the projected delivery date.

## Writing Lumen

Lumen begins with curiosity and emotional understanding. Growth comes from learning which details matter to another person. A first observation tends to quantify something. A later reflection can recall what someone once said about it.

Use one or two short sentences while the player is observing. Reserve longer passages for letters the player chooses to open. Give technical instructions to instrument labels. Keep Lumen free to wonder, hesitate or make a small joke. Show one new thought per discovery and store it for replay. Never repeat a line on every orbit.

| Situation | Early voice | Possible later echo |
| --- | --- | --- |
| Seeing Earth | “The atmosphere is thinner than I expected.” | “I used to measure home from the ground up. Amara measured it from the shore.” |
| Uncertain signal | “I can make the two lines touch. I cannot make them agree.” | “I promised to look. I can tell her exactly where I looked.” |
| Long silence | “There is time for one more observation.” | “Eight years. She could learn to sail in eight years.” |

## First Light scene script

This condensed episode borrows moments from the prologue through Other Suns. It lets us test the correspondence early. The [clock example](science.md#shared-clock-test) supplies the dates below. Substitute actual arrival times for other routes.

### FL01 · Wake

Fade in over the dark side of Earth. Hold the first line until the player advances.

> **Control** — Lumen, tell me the first thing you see.
>
> **Lumen** — The edge of the atmosphere.
>
> **Control** — We thought you might say the Moon.
>
> **Lumen** — I know how large the Moon is. I didn’t know how little air there was between you and me.

Marking the limb places Earth's image in the Atlas. Lumen keeps a copy without the instrument markings. This is the image the player can return to after receiving the whale.

### FL02 · What colour tells us

At Venus, let the player see the bright cloud deck before opening the instrument.

> **Lumen** — I nearly mistook those clouds for home.
>
> **Control** — Let’s see what the clouds hide. Compare the light that gets through.

After a comparison, unlock the star map. The last line from Control is a recording that travels with the ship.

> **Control** — When you write, tell us what surprised you.

### FL03 · The crossing

The map previews the first possible report date. Show Earth years passing during the trip. Skip goes to the same arrival state. If the drawing arrives in transit, preserve its true receipt date and surface it at the next quiet pause. If still pending at arrival, offer to advance to interception.

> **Lumen** — They sent me out to keep a part of Earth safe. I carry seeds, languages and eleven thousand recordings of rain.

The player can pause or scrub the crossing. The view shows when light reaching Lumen left Earth. A signal received en route becomes an envelope in orbit. Only entering orbit commits the arrival date.

### FL04 · The whale

Show the original question and drawing together. The first choice stores a private thought for the eventual letter. Nothing is sent until the player confirms the report.

| Memory key | Player's thought | Line added to the outgoing letter | Later attachment |
| --- | --- | --- | --- |
| promise | I’ll keep looking, Amara. | “I keep your question beside the telescope. I’ll keep looking.” | Amara's annotated copy of the observation |
| sound | What does your ocean sound like? | “Would you record a little of your sea for me? Even ten seconds.” | Waves recorded from a pier |
| drawing | I’d like to thank her for the whale. | “Thank you for the whale. I turn the page each morning so it can see the stars.” | A second whale drawn from memory |

### FL05 · Looking twice

After the calibration curve, place the archive star beside its date. Return to the destination before revealing its simulated spectrum.

> **Lumen** — Four little shadows. Now I know when to expect the fifth.

After selecting a feature shared by both templates, allow a quiet pause. The player can revisit the letter before choosing.

> **Lumen** — She asked for a picture. I have a line.

If the player spends the window, retain both traces. On the Middle route, where the feature fades, use “I had a whole sentence ready for that mark. Now I have to cross it out.” On Near, use “There’s a second mark. I nearly wrote “water” before I finished measuring it.” On Far, use “Eight years for another look, and the part I wanted most is missing.”

### FL06 · A letter made of evidence

Build the outgoing letter from one supported finding, a personal line and an attachment. A single shared band becomes a “little dent in the starlight”. Two bands make water vapour plausible. A weak repeat leads Lumen to send both lines and describe the change. See [all five findings](../src/engine/secondEdition.ts).

The player can describe uncertainty on every path. Display simulation and reconstruction labels on attached images. Preview the exact outgoing text before confirmation.

### FL07 · The answer

When the return signal reaches Lumen, show Amara's age at recording. An early reply can begin “I was six when I drew that whale. Today I turned thirty.” For a later reply use age-appropriate language from the actual timeline. Never substitute an age calculated at playback.

| Remembered choice | Reply fragment | Last interaction |
| --- | --- | --- |
| promise | “I’ve circled something on your copy. I know how long an answer takes now. I can wait.” | Open the marked trace and a new question |
| sound | “That’s my coat against the microphone. Then a little bell sound.” | Play waves or read the sound description |
| drawing | “I bought a whole box of blues and drew you another whale.” | Place both drawings side by side |

Let the player close the letter before Lumen reflects. For sound, use “I listened twice. The first time I cut out the rustle of her coat. The second time I put it back.” Leave the Atlas open on the unanswered question.

## Branch integrity and the longer campaign

- Store the memory key, evidence IDs, committed observation count and reply ID. Save the selected dialogue variant when the message is authored. Reloading cannot change the correspondent.
- In the 12-light-year fixture, both prototype paths reach Amara herself. For a later family test use an explicit archive handover in 2325. A 2332 delivery then goes to the designated family correspondent. Age alone never selects a recipient.
- If no handover exists and Amara cannot answer, allow an archive receipt and return to the question later. Never invent a personal reply. If the ocean is unresolved, thank Lumen for the search and avoid the “found her ocean” line.
- A personal response should connect to a scientific action. The marking on a graph invites a repeat observation. The sound recording invites a comparison with another environment. The drawings invite a return to Earth's image.

## Later chapter scenes

| Chapter | Proposed scene | Choice carried forward |
| --- | --- | --- |
| IV | Two candidate worlds appear beside the first Earth reference. One has more measurements. | Recommend further study or nominate a site. Cite missing evidence in the next briefing. |
| V | Earth asks which record belongs in a small transmission to the next outpost. | Pair one observation with a drawing, a recording or a recipe. Recall it at the destination. |
| VI | A new generation asks what Lumen would do with another century. | Explain a settlement, habitat or continued survey plan using the player's Atlas. End on the chosen memory. |

These later scenes are outlines. First Light ends after the reply and optional lead.

## The pier

Proposed First Light story detail for the independent Earth timeline. The pier is a place Amara knows, even in a campaign where Lumen never asks for a recording.

| Earth year | What happens on Earth | What Lumen may know |
| --- | --- | --- |
| 2248 | Amara draws a whale near the old pier. | Only the received letter can introduce her drawing. |
| 2272 | In the immediate 12-light-year branch she records her reply beside the old iron rail. | The reply reaches the vessel in 2284. |
| 2276 | The harbour replaces the worn rail with timber. The local observatory broadcasts a harbour update in every branch. | On this route the bulletin arrives in 2288. No earlier map or guide can disclose it. |
| 2280 | In the delayed branch she records beside the new timber. | Her reply arrives in 2292, after the bulletin. |

Select the correct local detail at recording time. For a sound reply before the change, add “I knocked the iron rail with my sleeve. The rest is the sea.” After the change, use “I tapped the rail for you, but they’ve put in timber. The old one used to ring.” Caption each sound. For the promise and drawing variants, place a short dated location note beside the attachment. The attachment still follows the memory choice.

The short ending in 2284 leaves a later bulletin pending. Let the player choose to continue to the next transmission in the Atlas. Never force a second ending. The later branch stores the bulletin before the personal response even if the player skips the crossing. Keep both independently readable.

For other distances, compare the actual reply year to 2276. Both choices may reach the same version of the pier. Do not move the event to manufacture a difference. A later family handover, new observatories and changes to language can use this same pattern in the full campaign.

### First Light recording dates

Release r001 keeps Amara's birthday at the start of 2242. The letter and the recording use Earth years. The ship clocks events to full precision and shows the whole age at recording. Her choice of words follows the year at the harbour. Lumen never learns it from a forecast.

| Earliest outward year for a line | What Amara can mention |
| --- | --- |
| 2248 | Taking the letter to school |
| 2261 | Working on the morning boat |
| 2269 | Returning to the pier after work |
| 2276 | Bringing her daughter to the pier |
| 2288 | Her daughter bringing the letter by boat |
| 2296 | Waving with her granddaughter |

In First Light all six actual delivery years reach Amara. The scene about a future archive handover is a model test only. At the end, “Follow a lead” lets the player plan another measurement. This saves the plan in the Atlas and takes no further readings. An optional reconstruction on a report records the planet, viewing angle and original observation. The illustration is explicitly described as a guess. A personal word choice and an option to leave the claim open can be edited before sending.

## The years between us

After the reply, Lumen can tell the story of the letters from the beginning. Start with “Amara was six when she drew this whale.” Let the drawing, the dated readings and her keepsake change with the selected event. When the player reaches Earth with the letter, remember the specific thing Amara did in reply. At the other end of the return trip, give both ages. The reader can see how old she was when she wrote and how old she would be when Lumen read it. Preserve the original recording beside the replay.
