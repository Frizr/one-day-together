# Asset licenses

`src/content/assets.manifest.json` lists exact runtime paths, byte hashes, dimensions, source files and animation frame mapping. `npm run validate:assets` verifies the runtime copies and required notices. Source archives are kept outside `public/`.

| Asset | Creator / source | Terms and use |
|---|---|---|
| Pulse Everyday Streets 16×16 | [Pulse Games](https://edfaygo.itch.io/pulse-everyday-streets-1616) | CC0 1.0; inspected `LICENSE-CC0.txt` and `README.md` in the free archive. Used selected NPCs, floors, courtyard paving, chair, bookshelf and potted plant. Recolored at native resolution; modified the player's hair, and created barista from a recolored still. |
| Pixelify Sans | [Pixelify Sans Project Authors](https://fonts.google.com/specimen/Pixelify+Sans) | SIL OFL 1.1; local Latin WOFF2 from Google Fonts. Notice at `public/assets/fonts/OFL-pixelify.txt`. |
| Noto Sans Thai | [Noto Project Authors](https://fonts.google.com/noto/specimen/Noto+Sans+Thai) | SIL OFL 1.1; local Thai WOFF2 from Google Fonts. Notice at `public/assets/fonts/OFL-noto-thai.txt`. |
| Room scenery, additional props and scenery colors | Original project pixel art in `scripts/make-art.py` | Separate from the third-party art; generated as native 1× PNGs from original pixel drawings, including usable chairs, door-open frame, cups and served plates. Gesture frames are composed at runtime from the active character's original 16×16 sprite. |
| 15 dialogue portraits | Original project pixel art in `scripts/make-art.py` | 48×48 native cells; five expressions for each of the three speakers. |
| A Warm Fireplace | [MouthlessGames](https://opengameart.org/content/snowy-cozyness-calm-pianoguitar) | CC BY 3.0; source `A Warm Fireplace_0.ogg`; normalized, faded and encoded as `together.mp3`. |
| Where I Belong | [migfus20](https://opengameart.org/content/where-i-belong-relaxing-guitarpiano) | CC BY 4.0; source `where_i_belong_2.mp3`; normalized, faded and encoded as `where-i-belong.mp3`. |
| A Kind Of Hope | [Scott Buckley](https://www.scottbuckley.com.au/library/a-kind-of-hope/) | CC BY 4.0; opening 95 seconds from `AKindOfHope.mp3`, normalized, faded and encoded as `a-kind-of-hope.mp3`. |
| Cue chime and shutter click | Original synthesized sounds in `scripts/make-audio.py` | Local mono MP3, no third-party samples. |
| Photobooth illustrations | Original paths in `src/game/systems/PhotoStrip.ts` | Rendered locally at runtime; no imported photos, characters, or camera feed. |

## Pulse download inspection

- Download: `pulse-everyday-streets-16x16.zip`, 157,911 bytes.
- SHA-256: `2344a15e223a77a466a11f0661001a7822fc5648d738e2d04117c9964c321fb4`.
- `npc/npc1_sheet.png` and `npc/npc2_sheet.png`: 64×64, four 16×16 columns and four rows in **down, up, left, right** order. Each frame was matched against the individual directional PNG before editing. The first frame in each row doubles as idle; walking uses 8 FPS. The distributed CC0 notice is `public/assets/licenses/pulse-CC0.txt`.
- Optional alternate packs were not required. The Kenney RPG Urban Pack archive returned HTTP 403 via direct request; no Kenney assets were imported. The Tallbeard collection was checked for CC0 terms. Music attribution and modifications ship in `public/assets/licenses/MUSIC-CREDITS.txt` and are linked in Settings.

## Rebuilding source artwork

The assembled PNGs and audio already ship in the workspace. To regenerate them with Python 3, Pillow 12.2+ and FFmpeg, extract the free Pulse ZIP into `.asset-staging/pulse/` with `npc/` and `LICENSE-CC0.txt` directly under `pulse/`. Download the originals from the creator pages above to `.asset-staging/A-Warm-Fireplace.ogg`, `.asset-staging/where_i_belong_2.mp3`, and `.asset-staging/AKindOfHope.mp3`. Then run from the project root:

```powershell
node scripts/make-maps.mjs
python scripts/make-audio.py
python scripts/make-art.py
npm run validate:assets
```

Do not treat the app's code license and external art licenses as interchangeable. The CC0 and OFL terms apply to the corresponding assets and notices only.
