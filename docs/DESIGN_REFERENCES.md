# Design references

## Dialogue and character art

| Reference | What to use here |
|---|---|
| [Stardew Valley — official screenshots](https://www.stardewvalley.net/media/) | `PennyHouse` shows a strongly framed interior with warm pools of light; `MaruNightScene` lets the night and the two characters carry the moment. Keep the world visible while talking, with chapter labels subordinate to the scene. |
| [Stardew Valley Wiki — dialogue box example](https://stardewvalleywiki.com/File:DialogueBox_NoChoices_Example.jpg) and [portrait commands](https://stardewvalleywiki.com/Modding:Dialogue#Portrait_commands) | A compact, lighter reading surface, warm pixel outlines, and a portrait keyed to each line. In our game the portrait is beside the text, with the speaker's name and a real Next or choice button. |
| [Coffee Talk — Toge Productions](https://togeproductions.itch.io/coffee-talk) | The creator's staged café screenshots use a small speech area and let the character's face and posture do the emotional work. Our portraits keep the same hair and outfit while changing the eyes, brows, mouth and blush. |
| [A Space for the Unbound — Toge Productions](https://www.togeproductions.com/project/a-space-for-the-unbound/) | Ordinary, observed details support an intimate narrative. In this game the coffee cups, table setting and blanket carry those beats without claiming any real-life memories. |

The 48×48 portraits were drawn for this project. The player has a tapered jaw and rounder, more open eyes; the partner has a wider jaw, heavier brows and a stronger nose; the barista has fuller cheeks and round glasses. Those landmarks stay fixed across the five expressions. No commercial game screenshots, graphics or sound are included in the build.

## Interactive motion

The café and apartment stages anchor the actors to their visible chairs. The action reads in three parts: approach on walkable tiles, stagger the seated poses into place, then reveal the cups or plates and open the dialogue. The rooftop uses the same seated pose on its blanket. The airport wave, counter handoff, photo print and door opening each express their own action instead of sharing a repeated transition.

The café comparison in `.reanimate/interaction-motion/cafe-comparison.png` uses the same 1280×720 viewport and interaction trigger for the old and new builds. The before build moved both actors to points in front of the table without seats; the revised build ends on visible chairs with a lowered pose and served cups. Differences in layout and timing are intentional.

## Sound

- [“Dance of the Moonlight Jellies” — ConcernedApe](https://concernedape.bandcamp.com/track/dance-of-the-moonlight-jellies) is a reference for a quiet recurring melody and room between phrases. The licensed game soundtrack is a listening reference only.
- [“A Warm Fireplace” — MouthlessGames](https://opengameart.org/content/snowy-cozyness-calm-pianoguitar), published in 2018 under CC BY 3.0, gives arrivals, café and home one recurring guitar/piano theme.
- [“Where I Belong” — migfus20](https://opengameart.org/content/where-i-belong-relaxing-guitarpiano), published on 3 December 2021 under CC BY 4.0, gives the rooftop and ending a separate cue. It plays once so the ending can be quiet.
