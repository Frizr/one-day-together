# One Day, Together

> **One day, this won't be a game.**

**Document:** Game Design Document (GDD), technical design, asset sourcing and release plan  
**Version:** 1.0 — 30 November 2026  
**Target release:** 3 December 2026 (WIB / ICT, UTC+7)  
**Repository name:** `one-day-together`  
**Audience:** One adult recipient, plus the developer  
**Budget:** Rp0 for game assets and hosting (subject to host free-tier limits)

## 1. Executive summary

A short, playable, cozy top-down pixel-art life-simulation adventure for an Indonesia–Thailand long-distance couple. The recipient plays as herself and reunites with her partner in Thailand. Instead of a traditional romantic website, she experiences an imagined day of ordinary life together: meeting at arrivals, going on a date, preparing a meal at home, then watching the night sky.

The emotional payoff is the contrast between ordinary shared activities and the reality of being apart. Prior graduation/birthday websites may appear as optional memories on an in-game laptop, but must not dominate the game. Do not invent personal memories, names, food preferences or dates. Supply placeholders in a single config file and replace them locally.

### Design pillars

1. **Everyday intimacy:** shared activities matter more than scores or rewards.
2. **Playable, not a slideshow:** real directional movement, collisions, companion behavior and interaction.
3. **Cohesive pixel art:** one primary palette and asset family; no stock photos as backgrounds, generic cards, gradients, emoji sprites or AI-style landing pages.
4. **Mobile first:** the recipient should finish the game comfortably using a touch screen, no keyboard or login.
5. **Finishable:** 8–15 minutes, no combat, fail states, grinding, online matchmaking or mandatory puzzles.

### Scope and priorities

| Priority | Deliverable | Acceptance |
|---|---|---|
| P0 | Title, start, settings | Start on first tap; EN/TH selection, mute |
| P0 | Player and companion | 4 directions, idle/walk, collision, follow |
| P0 | Arrival, date, home, rooftop ending | Every mandatory scene reachable in order |
| P0 | Dialogues and objectives | No deadlocks; readable Thai and English |
| P0 | Touch controls | D-pad + interact; no page scrolling while playing |
| P0 | Checkpoint saves | Reload/resume; restart with confirmation |
| P0 | Personal message ending | Configurable message; audio optional |
| P1 | One cooking interaction | Three ingredient choices, no timer or penalty |
| P1 | Photo booth and optional memories | In-game keepsake; no camera permission |
| P1 | Music/SFX | User-gesture activation, mute persists |
| P2 | Hug frames, rain, custom portraits, extra date scenes | Only after all P0 passes |
| Excluded | Multiplayer, backend, login, farming, combat, procedural maps | Post-anniversary only |

## 2. Reference library

Use these as design references, not as permission to copy copyrighted code, music, art or characters. Inspect each repository LICENSE before reuse; if absent, study only and implement independently.

| Reference | Link | Borrow the concept, not the assets |
|---|---|---|
| Level 2: Us | https://github.com/VazquezJocelyn/Level-2 | Real anniversary game, scene flow and custom storytelling |
| Level 2 playable | https://vazquezjocelyn.github.io/Level-2/ | Evaluate pacing and navigation |
| Yi Town | https://github.com/rayford295/yi-town | Previously identified LDR virtual-world reference; recheck availability before use |
| Pixel Valentine | https://github.com/JuanLara18/pixel-valentine | Previously identified romantic game; verify repo/license |
| Stardew Valley | https://www.stardewvalley.net/ | Readable top-down environments, movement, ambience |
| To the Moon | https://freebirdgames.com/games/to-the-moon/ | Emotional pacing, object-driven memories |
| Unpacking | https://www.unpackinggame.com/ | Tell relationship stories through domestic objects |
| Coffee Talk | https://www.togeproductions.com/ | Cozy café, conversations, evening palette |
| A Space for the Unbound | https://www.togeproductions.com/ | Southeast Asian setting, everyday life and story tone |
| Phaser template | https://github.com/phaserjs/template-vite-ts | Official Phaser 3 + Vite + TS starter |
| Phaser examples | https://phaser.io/examples | Input, camera, animation, physics, tilemaps |
| Phaser 3 API | https://docs.phaser.io/api-documentation/3.88.2/class/physics-arcade-sprite | Versioned API reference example; use docs matching installed Phaser 3 |
| Tiled | https://www.mapeditor.org/ | Free orthogonal tilemap editor |
| Tiled JSON | https://doc.mapeditor.org/en/stable/reference/json-map-format/ | Map serialization |
| Piskel | https://www.piskelapp.com/ | Free sprite editing/recoloring |
| LibreSprite | https://github.com/LibreSprite/LibreSprite | Free desktop pixel-art editor |
| Lospec | https://lospec.com/palette-list | Palette studies |

## 3. Art direction and asset selection

### 3.1 Recommended primary route — CC0-first

**Pulse Everyday Streets 16×16** is the preferred foundation: one cohesive modern pack with two animated NPCs, indoor and outdoor tiles and day/night variants. Its source page lists a free 154 kB archive, 245 PNG files, and CC0 terms. This is the most promising low-friction route for a shareable source repository. It has not been visually inspected at the individual PNG level or imported/tested; verify the atlas layout and art before committing to it.

Use its native 1× PNGs. Choose two characters, recolor clothing and hair by hand as needed, and keep outlines and shading consistent. If one character does not resemble the recipient, adapt the sprite rather than switching to a completely different art style. Avoid asset packs that introduce fantasy weapons or an inconsistent character scale.

The free pack does not advertise a complete airport, restaurant or kitchen; use the same terrain and props, create missing objects as original small sprites, or select license-compatible supplementary assets. Do not buy paid expansions for the MVP.

### 3.2 Curated download catalog

All links point to creator pages, not guessed binary URLs. As of 30 Nov 2026, the primary pages below were checked for advertised free editions and terms where indicated. Re-read included license files after downloading; if the exact edition is unclear, do not import it. Free does not always mean open-source.

| Rank | Pack / creator | Download | Size / use | License / constraints |
|---|---|---|---|---|
| A1 | Pulse Everyday Streets — Pulse Games | https://edfaygo.itch.io/pulse-everyday-streets-1616 | 16×16 grid; roads, floors, furniture, day/night, two NPC walk sets; archive 154 kB | CC0; preferred main environment and characters |
| A2 | RPG Urban Pack — Kenney | https://kenney.nl/assets/rpg-urban-pack | Modern town, roads, transport, buildings; use selectively and check tile dimensions | CC0 |
| A3 | Ninja Adventure — Pixel-boy | https://pixel-boy.itch.io/ninja-adventure-asset-pack | 16×16-style top-down fantasy characters, nature, effects and audio; ZIP advertised ~89 MB; extract only used files | CC0; backup sprites/effects, not whole-pack import |
| A4 | Pixel Adventure UI — Kenney | https://kenney.nl/assets/ui-pack-pixel-adventure | Buttons, panels, sliders; use 9-slice panels or CSS equivalents | CC0 |
| A5 | Interface Sounds — Kenney | https://kenney.nl/assets/interface-sounds | Click, confirm, cancel; select 3–5 short SFX | CC0 |
| A6 | Music Loop Bundle — Tallbeard/Abstraction | https://tallbeard.itch.io/music-loop-bundle | Choose one quiet day loop and optionally one night loop; use song browser, avoid shipping all archives | CC0 |
| B1 | Cozy Town Free Lite — Spaceyyy | https://hiimspaceyyy.itch.io/cozy-town | 16×16, one street, cafe inside/out, four characters, 293 tiles; 358 kB | Personal/noncommercial free edition; don't treat full pack as free; keep raw files out of public repo |
| B2 | Modern Town Characters Vol. 2 Free Sample — Chucky Assets | https://chuckyassets.itch.io/modern-town-characters-vol2-free-sample | 16×32 frames, 7×4 sheets, with/without shadow | Free personal/commercial, edit allowed; no asset redistribution/training; check exact sample character suitability |
| B3 | Modern Home & Apartment Free Sample — Chucky Assets | https://chuckyassets.itch.io/modern-home-apartment-free-sample | 22 props, bed, sofa, animated stove/sink, fridge, sleeping cat; 16 px grid | Free personal/commercial, no raw redistribution/training |
| B4 | Modern Town Exteriors Free Sample — Chucky Assets | https://chuckyassets.itch.io/modern-town-exteriors-free-sample | Two houses, cafe, benches, lamps, fountain, paths | Free personal/commercial; no redistribution as asset pack |
| B5 | Cozy Interiors Lite — glintapps | https://glintapps.itch.io/cozy-interiors-lite-free | 27 interior props, 16×16, 28-color family | Free personal/commercial, no asset redistribution or training |
| B6 | Cozy Food & Cooking Lite — glintapps | https://glintapps.itch.io/cozy-food-cooking-lite-free | Food props; same palette as Cozy Interiors | Free Lite; verify exact included LICENSE before importing |
| B7 | Cozy UI Kit Lite — glintapps | https://glintapps.itch.io/cozy-ui-kit-lite-free | Matching cozy UI alternative | Free Lite; verify exact license |
| B8 | Free Pixel Top-down Cozy House — reodesuxz | https://reodesuxz.itch.io/free-pixel-top-down-cozy-house-tileset-16x16 | 108 tiles/props, wood, kitchen, windows, cats, dogs; 167 kB | Free personal/commercial; do not redistribute files themselves |
| B9 | Pixel Townsfolk — Anemon Creative | https://anemoncreative.itch.io/pixel-townsfolk-free-sprites | 16 characters, 32×32 frames, 4 directions, idle/walk; 192×128 sheet | Free personal/commercial; edit permitted, no raw redistribution; use only if proportions fit |
| C1 | Modern Interiors — LimeZu | https://limezu.itch.io/moderninteriors | Professional modern rooms; free sample ~1 MB | Full pack has paid terms; verify free ZIP license separately; don't assume character generator is free |
| C2 | Sprout Lands — Cup Nooble | https://cupnooble.itch.io/sprout-lands-asset-pack | Pastel nature and cozy props | Free edition has restrictions; verify included license and credit, don't mix aesthetics unless recolored |
| C3 | Tiny Town — Kenney | https://kenney.nl/assets/tiny-town | Simple town and garden fallback | CC0 |
| C4 | Roguelike/RPG Pack — Kenney | https://kenney.nl/assets/roguelike-rpg-pack | Extra furniture, trees, map props | CC0 |
| C5 | Wafu Town — Keimori Lab | https://keimori-lab.itch.io/wafu-town-16x16-tileset | Japanese-inspired 16×16 town; optional art study | CC0; don't represent Japanese architecture as Thai |
| F1 | Pixelify Sans | https://fonts.google.com/specimen/Pixelify+Sans | Latin headings | OFL; preserve font license when distributing |
| F2 | Noto Sans Thai | https://fonts.google.com/noto/specimen/Noto+Sans+Thai | Thai and accessible body text | OFL; preserve font license; use WOFF2 subset with full needed Thai coverage |

**Import order:** A1, A4, A5, A6, F1, F2. Add A2/A3 only for missing props. If the primary pack fails the visual test, select the cohesive B1 route for street/cafe/characters with a compatible interior (B3/B8) rather than combining every pack. Review license implications before switching. Download only the free variant; use local copies, not hotlinks.

### 3.3 Exact sprite production specification

| Runtime key | Source | Required output | Notes |
|---|---|---|---|
| `player` | A1 character 1 or hand-edited compatible sprite | `player.png`, transparent PNG | Recipient as playable character; adult design |
| `partner` | A1 character 2 or hand-edited compatible sprite | `partner.png` | Developer companion; match scale and pivot |
| `barista` | Recolored A1 sprite | `barista.png` | Optional NPC; omit if insufficient time |
| `couple_hug` | Original edited frames if time allows | `couple_hug.png` | Optional, not required for ending |
| `heart_fx` | Original 8×8 or 16×16 simple heart animation | `heart_fx.png` | 2–4 frames, restrained use |
| `world_day` | A1 environment | `world_day.png` or atlases | Ground, wall, furniture, outdoor props |
| `world_night` | A1 night recolor | `world_night.png` | Rooftop/night palette |
| `food_props` | Original or approved B6 | `food_props.png` | Cup, plate, ingredients |
| `airport_props` | Original + A1 furniture | `airport_props.png` | Arrivals sign, luggage, gate, waiting bench |
| `rooftop_props` | A1 + original | `rooftop_props.png` | Railing, skyline, stars, string lights |
| `ui` | A4 or original CSS | `ui.png` | Dialogue borders and button states |

The runtime file names are **proposed aliases, not claimed actual download filenames**. Record actual source file paths and hashes in the asset manifest. Do not create fake filenames and silently replace missing art with colored boxes.

**Sprite rules:** native pixel dimensions from actual source, transparent PNG, no bilinear scaling, consistent feet pivot `(0.5,1)`, collision body at feet (example 10×8 px for a small character; adjust after inspection), normalize animation row/column order in metadata, no decorative transparent padding unless included in frame size. A 16×16 tile does not imply a 16×16 character. Native sprites may be 16×16, 16×24, 16×32 or 32×32; choose a consistent compatible size for both main characters.

**Animation target:** idle 1–2 frames at 3–4 FPS if available; walk 4 frames/direction at 7–9 FPS; directions down, left, right, up. For A1 the published spec is 4 walk frames/direction; exact arrangement and dimensions must be inspected. If using B9, each sheet is 192×128, 32×32 frames, 6 columns and 4 rows down/left/right/up; columns 0–1 idle, 2–5 walk. Do not apply B9 metadata to A1.

Suggested local workflow: extract ZIP outside `public`, examine preview in Piskel/Tiled, select source PNGs, recolor with nearest-neighbor, crop transparent margins carefully, export normalized spritesheet, write `animations.json` with exact frame IDs, preview all directions, record license and checksum. Only ship native-size selected assets. If the pack has individual frames, pack into one PNG without resizing.

### 3.4 Palette and scene composition

Suggested accents (adapt to actual primary art, not a mandatory recolor of everything): ink `#28252E`, cream `#F4E6CD`, muted rose `#C77C8A`, sage `#8EA68D`, wood `#BA8968`, evening indigo `#353B62`, gold `#E7BE79`.

Use warm sunlight for arrival, soft afternoon lighting for cafe, amber interiors for home, dark blue for rooftop. Preserve high contrast in dialogue; avoid full-screen blur or real-time lighting. Prefer 2–3 hand-placed light sprites and tinted overlays over shaders. Use 1–2 animated ambience details per map (window light, steam, sparkle). No camera shake except if optional and disabled by reduced motion.

### 3.5 Audio and fonts

- Music: one CC0 gentle instrumental loop, optional second at ending. OGG and MP3 as needed for device support; test iOS/Android. Aim for ≤2 MB total music. Use looping source, not streaming copyrighted songs.
- SFX: UI confirm/cancel, door, footsteps if desired, photo shutter; short compressed local files.
- Personal voice: optional 20–60 seconds, recorded by developer, compressed MP3; explicit play button, captions/transcript; failure must not block ending.
- Use Pixelify Sans only for short Latin title/labels; use Noto Sans Thai or system sans for Thai and dialogue. Thai shaping, line breaking and mark placement must be tested in browser DOM. Avoid bitmap fonts for Thai. Include OFL notices.

### 3.6 License and privacy policy

Keep `docs/ASSET_LICENSES.md` and `src/content/assets.manifest.json`. A CC0 asset can be redistributed subject to its actual terms; a free restricted asset is not automatically suitable for a public repository. If publishing code, keep restricted raw packs outside the repo; do not rely on renaming or atlasing to bypass terms. Ensure browser distribution as part of the game is permitted by the license; otherwise choose CC0 or original assets. Separate MIT (or chosen code license) from asset licenses. Do not include the partner's photos, messages, voice or identifiers in public source. A private repo does not make a publicly hosted static site private: use authenticated hosting if the content is sensitive; no hardcoded client password as a security boundary. No analytics, uploads, trackers or third-party requests in the game.

## 4. Narrative and scene design

**Playable character:** partner receiving the gift. **Companion:** developer. Both characters are named via local configuration. Opening chooses language; English default, Thai optional. All dialogue below is suggested copy and should be personalized without inventing facts. Translation should be reviewed by a fluent Thai speaker.

| Scene | Map (tiles, suggested) | Main objective | Exit condition | Time |
|---|---|---|---|---|
| Menu | Single pixel-art vignette | Start/continue and language | User tap | <1 min |
| Airport | 30×18 | Walk to arrivals and interact with companion | Reunion dialogue complete | 2 min |
| City/café | 36×24 | Choose drink/food, then interact with photo booth | Date checkpoint complete | 2–4 min |
| Home | 30×20 | Prepare food together and place keepsake | Shared activity complete | 3–4 min |
| Rooftop | 30×18 | Walk to balcony and sit together | Stargazing dialogue complete | 1–2 min |
| Ending | Full viewport | Read personalized message; optional voice | Replay/menu | 1–2 min |

### Chapter 1 — No More Distance

A small arrivals hall with a row of seats, plants, tiled flooring, windows, luggage and a sign reading ARRIVALS. Recipient spawns near the waiting area, walks to the companion NPC, then presses Interact. Companion turns to face her; a small heart effect or fade plays. Suggested dialogue: “There you are.” / “No more counting the days. At least for today.” No score. Mark `reunion`, enable exit to date scene. Companion follows from then on.

### Chapter 2 — Our Little Date

A short street connects to a cafe or combine them into one contiguous map to reduce load time. Add streetlamp, planters, table, counter and photo spot. Choose one of two drinks or meals; choices only change flavor dialogue. Optional photo booth stores `photoTaken`, uses pixel-art vignette or original composition, does not request camera. Required task: talk at counter / sit together; exit unlocks home. Suggested dialogue: “I like days like this. Nothing fancy, just us.”

### Chapter 3 — Home Is You

Small apartment (living room, kitchen, bedroom corner), enough open floor for collision/navigation. Interact with fridge, stove/counter, then table. P0 implementation: press interact at table to finish meal. P1: three ingredient selections, no timers, all options valid; reward is conversation. Interact with shelf to place keepsake (optional if photo was taken). Optional laptop shows prior website links if provided; never break main story if missing. Keep personalized cultural details only when user confirms them. Exit to rooftop unlocks after meal.

### Chapter 4 — Someday, For Real

Roof/terrace under a dark-blue sky. Companion moves to seat next to player using scripted valid path. Trigger a 1-second fade then quiet dialogue. Suggested English message: “We can't live this day yet. But I hope one day, the little things we did here will be our real life.” Final title: “One day, this won't be a game.” Personal text and recorded voice follow. Thai copy optional: “สักวันหนึ่ง เราจะได้ใช้ชีวิตแบบนี้ด้วยกันจริง ๆ” (One day we will really get to live like this together; review before release).

### Interaction flow

`New game → Airport → Reunion → Cafe/date → Meal/drink → Home → Shared meal → Rooftop → Ending → Replay/Continue`

Optional interactions never gate progress. Always show a short current objective, highlighted nearest interactable and an accessible skip option for animation/dialogue. Use no strict time limits.

## 5. Technical decisions

| Component | Decision | Reason |
|---|---|---|
| Engine | Phaser 3.x pinned to tested exact release in lockfile | Mature scene/input/tilemap system; avoid accidentally migrating to Phaser 4 |
| Toolchain | Vite + TypeScript strict | Fast development/build; no UI framework needed |
| Renderer | Phaser.AUTO (WebGL then Canvas) | Broad support; test both where practical |
| Physics | Arcade, zero gravity | Simple movement, tile collision |
| Map format | Tiled finite orthogonal JSON with embedded tileset metadata | Predictable, easy editing, runtime validation |
| UI | HTML/CSS overlay | Mobile touch, Thai rendering, semantic buttons |
| Persistence | localStorage checkpoint JSON | No backend, private on device |
| Tests | Vitest + Playwright | Pure logic and complete browser flow |
| Hosting | Cloudflare Pages / GitHub Pages static | No server or recurring cost for small game; review visibility |
| Package manager | npm, committed lockfile | Reproducible installs |

The deadline favors single-player. No React, Vue, Tailwind, ECS, database, authentication framework, external AI API, WebSockets or service worker for MVP. Companion is deterministic gameplay logic, not a language model. Do not run expensive asset-generation pipelines on the development laptop.

## 6. Codebase layout

```text
one-day-together/
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── .gitignore
├── README.md
├── AGENTS.md                       # short engineering rules derived from this GDD
├── public/
│   └── assets/
│       ├── sprites/               # player, partner, optional barista/effects
│       ├── tilesets/              # chosen small native PNG atlases
│       ├── maps/                  # airport, cafe, home, rooftop JSON
│       ├── audio/{music,sfx,voice}/
│       ├── ui/
│       └── fonts/                 # WOFF2 + notices
├── src/
│   ├── main.ts                    # mount game + overlay
│   ├── game/
│   │   ├── config.ts              # resolution, scale, scenes, physics
│   │   ├── constants.ts
│   │   ├── scenes/
│   │   │   ├── BootScene.ts       # validate content, minimal preload
│   │   │   ├── MenuScene.ts
│   │   │   ├── BaseWorldScene.ts  # lifecycle shared by four chapters
│   │   │   ├── AirportScene.ts
│   │   │   ├── CafeScene.ts
│   │   │   ├── HomeScene.ts
│   │   │   ├── RooftopScene.ts
│   │   │   └── EndingScene.ts
│   │   ├── entities/
│   │   │   ├── Player.ts
│   │   │   ├── Companion.ts
│   │   │   └── Interactable.ts
│   │   ├── systems/
│   │   │   ├── InputController.ts
│   │   │   ├── CompanionController.ts
│   │   │   ├── InteractionSystem.ts
│   │   │   ├── DialogueSystem.ts
│   │   │   ├── QuestSystem.ts
│   │   │   ├── AudioSystem.ts
│   │   │   └── TransitionSystem.ts
│   │   └── world/
│   │       ├── TilemapLoader.ts
│   │       ├── MapValidator.ts
│   │       └── SpawnPoints.ts
│   ├── content/
│   │   ├── couple.config.ts       # placeholder defaults, no private data
│   │   ├── couple.local.example.ts
│   │   ├── couple.local.ts         # optional ignored local override
│   │   ├── story.json
│   │   ├── quests.json
│   │   ├── animations.json
│   │   ├── assets.manifest.json
│   │   └── locales/{en,th}.json
│   ├── state/{GameState,SaveManager}.ts
│   ├── ui/
│   │   ├── Overlay.ts
│   │   ├── DialogueBox.ts
│   │   ├── TouchControls.ts
│   │   ├── SettingsMenu.ts
│   │   └── ObjectiveHUD.ts
│   ├── types/{game,story}.ts
│   ├── utils/{i18n,assetUrl}.ts
│   └── styles/game.css
├── tests/
│   ├── unit/{quest,save,dialogue,map}.test.ts
│   └── e2e/gameplay.spec.ts
├── design/maps/                   # editable .tmx/.tsx source; no unlicensed raw art
├── scripts/validate-assets.mjs
└── docs/
    ├── GAME_BLUEPRINT.md
    ├── ASSET_LICENSES.md
    ├── ARCHITECTURE.md
    └── RELEASE_CHECKLIST.md
```

Implement only meaningful files; co-locate small helpers rather than scaffolding empty classes. Use a local ignored asset staging directory for archives. If importing `couple.local.ts`, make absence safe (e.g. optional `import.meta.glob` with eager import or a generated build-time ignored JSON file and safe fallback); don't use an unconditional import of a missing file. Use `import.meta.env.BASE_URL` for runtime asset paths and GitHub Pages subpaths. Do not ship local overrides in a public demo build.

### Architecture responsibilities

`main → Phaser config → scenes → world/entities/systems`; UI overlay communicates via typed callbacks or a small typed event bus. `GameState` is the canonical story state; `SaveManager` owns serialization, validation and storage. Content is data-driven. Avoid global mutable state besides the explicit game context. Register animations once per game, not each scene restart. Cleanup all event listeners, timers, colliders, DOM hooks, and tweens on scene shutdown. Prevent duplicated key handlers when replaying.

## 7. Implementation contracts

### 7.1 Engine configuration (illustrative, adapt to installed Phaser 3 types)

```ts
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { AirportScene } from './scenes/AirportScene';
import { CafeScene } from './scenes/CafeScene';
import { HomeScene } from './scenes/HomeScene';
import { RooftopScene } from './scenes/RooftopScene';
import { EndingScene } from './scenes/EndingScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 480, height: 270,
  pixelArt: true, antialias: false, roundPixels: true,
  backgroundColor: '#28252e',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
  fps: { target: 60 },
  scene: [BootScene, MenuScene, AirportScene, CafeScene, HomeScene, RooftopScene, EndingScene]
};
```

Import every referenced scene using actual path. UI overlay should be responsive independently of the canvas. Use integer scaling where feasible, nearest-neighbor canvas CSS, fit viewport safely (`100dvh`, safe-area insets); allow landscape and portrait without mandatory rotation. On portrait, position controls below/around viewport; not over dialogue. Use native 480×270 game buffer, not device-pixel-ratio-multiplied render resolution.

### 7.2 Maps and collisions

Tiled finite orthogonal maps; 16×16 tiles if selected art supports it. Embed tilesets in exported JSON or implement explicit external tileset handling, not both accidentally. Required layer names: `Ground`, `Walls`, `Furniture`, `AbovePlayer`, `Collision`, `Interactables`, `SpawnPoints`, `SceneTriggers`. Decoration optional. For collision use tile property `collides=true` on a collision layer (hidden visually) and explicit collider with both characters, or static bodies from rectangles; select one consistent scheme. Map object positions are pixels; account for object anchor; tile objects and rectangles differ. Use y-depth sorting based on feet; foreground layers above character where intended. Validate required tileset names, GIDs, layers and spawn IDs before gameplay.

Example object contract:

```json
{
  "name": "cafe_counter", "type": "interactable", "x": 160, "y": 96,
  "width": 16, "height": 16,
  "properties": [
    {"name":"actionId","type":"string","value":"order_drink"},
    {"name":"dialogueId","type":"string","value":"cafe.counter"},
    {"name":"questFlag","type":"string","value":"dateComplete"}
  ]
}
```

`SpawnPoints`: named points `entry`, `companion`, optional `seat_player`, `seat_partner`. `SceneTriggers`: destination scene ID, destination spawn ID, optional required quest flag. Trigger only once per entry, disable inputs during fade, check destination existence. Locked exit gives helpful objective reminder. Build a debug overlay for collision/spawn checks only in dev.

### 7.3 Input and interaction

- WASD + arrows: movement; E or Space: interact; Escape: pause. Avoid conflicting browser key defaults only when game focused.
- Touch: D-pad/joystick + large Interact button (≥44 CSS px), pause and settings; support simultaneous move + interact, pointer capture and pointercancel, clear stuck inputs on blur/visibility change. `touch-action:none` only on gameplay controls; dialogue remains scrollable if necessary. Use accessible labels and keyboard focus for HTML UI.
- Normalize diagonals to same movement speed; baseline ~70–90 world px/s. Four-direction facing resolves last dominant axis. Interact nearest eligible object within about 20 px; show indicator, prevent repeated activation on held input. No walking while modal/dialogue/transition open.
- Character physics body small near feet; keep sprite visual separate from collision. Camera follows smoothly inside map bounds, no jitter.

### 7.4 Companion controller

Do not simply move straight at player through walls. Sample player position breadcrumbs after moving a small distance; retain bounded queue, let companion follow at 16–24 px spacing. Use same collision layer and safe waypoint traversal. Stop at interaction, face player, avoid blocking doorways. For narrow layouts allow player/companion overlap or use soft separation rather than hard mutual collision. If blocked for >1–2 s, select a nearby valid reachable position (bounded grid BFS if needed); only use a discrete teleport when offscreen or during transition, never through a wall in front of player. Clear breadcrumbs on scene change. Test corners, narrow aisles and fast reversals. No third-party AI service.

### 7.5 Story, quest and dialogue schema

```ts
type Chapter = 'airport' | 'cafe' | 'home' | 'rooftop' | 'ending';
type Locale = 'en' | 'th';
type QuestFlag = 'reunion' | 'dateComplete' | 'mealComplete' | 'endingUnlocked' | 'photoTaken';
interface SaveData {
  version: 1;
  chapter: Chapter;
  flags: Partial<Record<QuestFlag, boolean>>;
  choices: Record<string, string>;
  settings: { locale: Locale; muted: boolean; reducedMotion: boolean };
}
interface DialogueLine { speaker: 'player' | 'partner' | 'npc' | 'narrator'; textKey: string }
interface Dialogue { id: string; lines: DialogueLine[]; onCompleteFlag?: QuestFlag }
```

`story.json` stores dialogue IDs, speaker keys and localization keys; `en.json` and `th.json` contain text; missing Thai key falls back to English without crashing. Use `textContent` not `innerHTML` for personalized content. Reveal text at comfortable pace or instant if reduced motion; tap reveals full line first, next tap advances. Avoid splitting Thai combining characters during typewriter effect (use `Intl.Segmenter` when available or no effect for Thai). Dialogues set completion flags idempotently, not on opening. Only one active dialogue. Quest gates depend on flags, not text or frame count. Optional flags never block the ending.

### 7.6 Save behavior

Key `one-day-together:save:v1`. Save on chapter entry/checkpoint, after required quest and settings change. Validate enum values, booleans and version; handle corrupt, unavailable or quota-limited storage gracefully. Never require exact x/y resume; respawn at chapter's known valid checkpoint. Do not persist private content in save. Continue appears only for valid save; New Game asks confirmation if progress exists; settings can survive restart. Avoid saving a partially completed modal. Save schema upgrade intentionally; no backend sync.

### 7.7 Asset manifest example

```json
{
  "assets": [
    {
      "key": "player",
      "runtimePath": "assets/sprites/player.png",
      "sourceUrl": "https://edfaygo.itch.io/pulse-everyday-streets-1616",
      "creator": "Pulse Games",
      "license": "CC0-1.0",
      "sourceFile": null,
      "sha256": null,
      "frameWidth": null,
      "frameHeight": null,
      "status": "pending-inspection"
    }
  ]
}
```

Null values deliberately mean not yet downloaded/verified. Asset validator must reject pending required assets in release mode, missing files, duplicate keys and invalid frame bounds; optional missing voice or optional extras are allowed. Do not claim actual file names, sprite dimensions, checksums or license file presence until inspection.

### 7.8 Personalization example

```ts
export const couple = {
  title: 'One Day, Together', anniversary: '2026-12-03',
  player: { name: 'Her Name', country: 'Thailand', sprite: 'player' },
  partner: { name: 'Your Name', country: 'Indonesia', sprite: 'partner' },
  defaultLocale: 'en', locales: ['en', 'th'],
  favorites: { drinks: ['Tea', 'Coffee'], meal: 'Dinner together' },
  memories: [], // optional { label, url }; validate URLs and consent
  ending: { message: 'One day, this won\'t be a game.', voicePath: null, transcript: '' }
} as const;
```

Developer fills names, date if different, hairstyle/outfit, 2–3 authentic memories, favorite food/drink, final personal letter and optional voice. User has not provided these details. Avoid public personal build data; generic example remains playable.

## 8. Performance, accessibility and UX budgets

| Metric | Target (not measured yet) |
|---|---|
| Initial network transfer | ≤3 MB compressed, including boot/menu/first map |
| Total game transfer | ≤10 MB; personal audio/media may be optional |
| Frame rate | 30 FPS minimum target on representative mobile, 60 desired |
| Canvas | 480×270 logical resolution, nearest-neighbor |
| Assets | Native 1× sprites, no 2×/4× duplicates, max atlas 2048×2048 preferred |
| Map | ~30×18 to 36×24 tiles, minimal active entities |
| Audio | ≤2 MB music, short SFX, voice optional |
| UI | 44 CSS px touch targets, readable text, no mandatory timed interactions |

Load common assets plus first chapter; defer later maps/audio until transition or safe background preload. Show meaningful progress; allow retries on asset errors. Keep no entire asset ZIPs in production. Use actual transfer measurements from browser Network or build report (compressed transfer vs uncompressed dist size are distinct). Test mobile throttling. Dispose unneeded scene objects; do not unload shared textures while in use. Audio starts only after gesture; mute and volume, resume safely after background. Respect prefers-reduced-motion, don't flash, maintain text contrast, and provide voice transcript. Support iOS Safari and Android Chrome where feasible; emulation alone is not proof of real device compatibility.

## 9. Build and testing plan

### Setup

```sh
npm create vite@latest one-day-together -- --template vanilla-ts
cd one-day-together
npm install phaser@3
npm install -D vitest @playwright/test
npx playwright install chromium
```

Alternatively use official Phaser 3 template. Inspect existing repository first; do not overwrite existing work or initialize nested repo. Pin tested dependency versions/lockfile. Use existing compatible Node LTS and verify `node --version`; no global install needed. Suggested scripts: `dev: vite`, `build: tsc --noEmit && vite build`, `typecheck: tsc --noEmit`, `test: vitest run`, `test:e2e: playwright test`, `validate:assets: node scripts/validate-assets.mjs`. Configure `base` for chosen deployment. Remove starter telemetry if present; game makes no analytics calls.

### Tests

| Test | Expected result |
|---|---|
| New game, EN/TH | Start from menu, locale applies, Thai visible and not clipped |
| Input | Keyboard and touch movement work; diagonal normalized; cancel clears input |
| Collision | No walking through walls, no spawn in obstacle |
| Companion | Follows through turns, not stuck, no doorway deadlock |
| Dialogue | Interact opens closest valid object, blocks movement, completes once |
| Quest gates | Locked exit gives cue; completion unlocks; optional steps ignored |
| Full story | Airport to ending without developer intervention |
| Resume | Reload at each checkpoint; valid flags retained |
| Corrupt save | Safe recovery; new game available |
| Mute/audio | Tap enables audio; mute persists; missing optional audio doesn't block |
| Replay | Reset story without duplicate listeners; settings retained if desired |
| Deployment | Correct subpath, all runtime files 200, no console errors, no missing asset |
| Small viewport | Portrait 360×800 and landscape 800×360; no clipping or stuck controls |
| Accessibility | Keyboard menu, focus visible, clear dialogue, reduced motion |
| Privacy | No personal files in public build; no analytics/network calls except local static assets |

Unit tests for state transition, flag idempotency, localization fallback, invalid save, asset schema and map schema. Browser test should exercise actual input controls, not merely set flags through a debug API. A dev-only test hook can observe state but must not ship. Take screenshots of all chapters, review visually at 1× and fit mode; check actual recipient-like device if available. Do not report passing tests until run.

## 10. Schedule and cutline

The release date is a hard target, not a promise. Developer may have other work obligations; favor vertical slice and protect a release buffer.

| Date | Deliverables | Cut if behind |
|---|---|---|
| 30 Nov | Verify/download A1, build toolchain, movement, collision, touch, first reunion scene, basic dialog | Custom sprites beyond recolor, ambience |
| 1 Dec | Companion, quest gates, cafe and home, checkpoint saves, minimal ending | Photo booth, cooking minigame (use single interaction), extra NPCs |
| 2 Dec | Rooftop/ending, English/Thai, optional audio, mobile tests, build and deploy | Extra decorations, voice if not recorded, nonessential localization extras |
| 3 Dec | Send tested link; no risky feature work | Release last known-good build |

If the vertical slice isn't complete on 30 Nov, merge airport/date into a small arrival vignette, then home and rooftop. If a map is blocked by assets, redesign the layout using licensed available sprites rather than waiting for a perfect free pack. Never sacrifice mobile input or ending completion for visual extras.

## 11. Release and privacy checklist

- [ ] All required asset files inspected, licensed and registered; no paid/forbidden assets.
- [ ] Game start, movement, companion, interactions, progression and ending work on desktop/mobile.
- [ ] EN and TH text reviewed; no invented personal facts or untranslated placeholder keys.
- [ ] Real names, anniversary date, selected memories and letter approved by developer.
- [ ] Audio unlocked on tap; mute persists; missing optional media harmless.
- [ ] `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` and asset validation actually executed.
- [ ] Screenshots and performance measurements recorded with device/browser details.
- [ ] Host deployment tested from a fresh browser/session; assets resolve under base path.
- [ ] Public repo/build excludes restricted raw assets and personal content; if personal game is hosted, access controls are appropriate.
- [ ] No unneeded third-party scripts, tracking, hidden uploads or secrets.
- [ ] Recipient can replay or return to title; fallback text works with audio disabled.

### Deployment

For Cloudflare Pages use build command `npm run build` and output `dist`. For GitHub Pages configure Vite `base` to the real repo subpath (or `/` for custom domain), and deploy via an appropriate static workflow. Free hosting limits and privacy settings can change; verify before deploying. Deploy only with developer authorization, do not automatically publish private content or push changes. For testing use `npm run dev` / `npm run preview` locally.

## 12. Definition of done

A recipient can open a link on a phone, start playing, reunite with the companion, finish the date and home activities, see the ending, and replay without assistance or errors. The game uses cohesive pixel art, readable text, legitimate free assets, and makes a personal emotional impression. A complete short game is better than an unfinished ambitious simulator.

## 13. Sources and evidence status

Primary asset pages linked in §3.2 are the source of advertised license, free-tier and content details. Notable checked pages: Pulse Everyday Streets (CC0, two 4-direction NPCs), Kenney RPG Urban and Pixel Adventure UI (CC0), Ninja Adventure (CC0), Tallbeard (CC0), Cozy Town Lite (noncommercial), Chucky character/home samples (no raw redistribution), glintapps Cozy Interiors Lite (no raw redistribution), Anemon Pixel Townsfolk (32×32 frame layout). Level 2 and official Phaser template were checked as code references. Other supplementary links are leads requiring exact edition verification. No sprites have been downloaded, no actual atlas layout has been validated, no code has been built, and no performance results have been measured for this blueprint. The architecture, maps, performance targets and story are proposed design decisions, not existing game features.
