# Architecture

`index.html` mounts the game container and semantic DOM. `src/main.ts` owns the active `GameState`, audio, overlay and the transition request. A single Phaser 3 Arcade scene class loads one of four finite orthogonal Tiled JSON maps. Title and ending reuse the airport and rooftop art, respectively, as static vignettes. The scene is restarted through Phaser lifecycle for each view, disposing scene objects and colliders; the game-wide input and settings handlers are installed once.

## World and story

- `scripts/make-maps.mjs` is the editable map source. It uses a 16×16 grid, named Tiled layers, pixel-coordinate interactions and a binary collision layer. The built JSON maps also open in Tiled using `public/assets/tilesets/world.png`. Edit the script for repeatable layout changes.
- `MapValidator` checks tile metadata, GIDs, action destinations, props and path reachability. Playable chairs in the café and apartment carry `seat_player` or `seat_partner` slots; a validated walkable anchor is derived from the chair art's ground position. `WalkGrid` supplies the companion's recovery path and scripted seat approach.
- `Walker` uses frames from `assets.manifest.json` and a 9×7 Arcade body under the sprite. Player/partner share tile collisions and y-depth sorting. They can pass each other in a narrow space. Companion remembers the player's previous walkable positions, keeps about 20 world pixels of distance at rest and routes around a blocked corner.
- A 480×270 logical buffer uses Phaser Scale.FIT and nearest-neighbor rendering. The 30×16 maps fit without a scrolling camera on wide screens. Narrow portrait gameplay zooms and follows horizontally so sprites remain readable.
- On interaction, the modal blocks controls. `src/content/story.json` gives the speaker, dictionary key and emotion for each line; `portraits.json` describes the atlas layout, and `en.json` and `th.json` hold display strings. The final tap commits the quest, and successful scene entry commits the checkpoint. New chapter map/scenery load only as required, with a retry screen if a required file fails.
- The café photo booth renders three smooth, original Canvas portraits of the game's characters. `PhotoStyle` validates and stores their poses, accessories, and backdrop when a session finishes. The café and apartment regenerate the same downloadable PNG from those choices; a legacy photo flag opens with the default style.
- A story interaction can stage a brief movement, gesture or prop change before the modal opens. Seated actors remain on their chairs until movement resumes. Reduced motion commits the same settled state immediately, and existing checkpoints recreate completed table settings independently of transient animations.

## Storage and private content

`SaveManager` validates enum values, choices, boolean flags and prerequisites before restoring `one-day-together:save:v1`. Settings use a separate local key so they survive even when there is no checkpoint. A save records the chapter and story data; positions reset to a valid checkpoint spawn. Failed/unavailable storage leaves the in-memory game playable.

The Vite plugin resolves personal config, optional audio and walking sprite overrides only in `--mode private`. Runtime personal text is written with `textContent`; memory links are explicit external HTTPS links. The generic build resolves to empty personal content. Both modes serve their own output directory.

## Deliberate simplifications

One reusable world scene replaces nearly identical chapter classes. The apartment uses one shared meal interaction. Art is local at native size; optional browser audio uses a small HTML audio controller and is started only from a user gesture. English and Thai use instant text to preserve the whole Thai grapheme and avoid timing requirements. No backend or telemetry.
