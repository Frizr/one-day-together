# One Day, Together

A short top-down pixel-art game about an ordinary day together. In order: airport arrivals, a drink at the corner café, dinner at home, and stargazing on the rooftop. Play in English or Thai, using a keyboard or the on-screen controls. Progress and settings stay in the current browser.

## Play locally

From `D:\gamedev\one-day-together`, using Node.js 22.12+ or Node.js 24:

```powershell
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite. Walk with WASD or arrow keys, interact with E/Space, and pause with Esc. On a phone hold the D-pad to walk and tap Interact. A gold marker shows the current objective or nearby action. Start Over asks before replacing the checkpoint.

Every new tab opens on the one-minute fullscreen ASCII prologue, even with a saved game. **Surprise!** appears after the letter and starts the story at the airport. When a save exists, confirm **Start over** to replace it or cancel and select **Continue** to keep playing from the checkpoint. If autoplay is blocked, tapping anywhere in the prologue starts the music. With Reduce Motion, the full letter appears immediately. Reloading the same tab after the prologue goes straight to the menu, where **Anniversary intro** can replay it.

After the café date, you can take a pixel-art photo in the booth and view it again on the apartment shelf. The booth uses only game sprites and never opens a camera.

## Personalize locally

1. Copy `src/content/couple.local.example.json` to `src/content/couple.local.json`.
2. Fill in `player` and `partner` names, display `anniversary` date, `favorites.tea`, `favorites.coffee`, `favorites.meal`, and `ending.message`. Empty fields use generic localized text. Optional `memories` items contain `{ "label": "...", "url": "https://..." }`; they appear on the apartment laptop.
3. Optional: put a recording at `src/content/private/voice.mp3` and add `ending.transcript` to the JSON. The ending still works without a local recording.
4. To customize the characters' looks, edit copies of `public/assets/sprites/{player,partner}.png` in a pixel editor. Save any overrides as `src/content/private/player.png` and/or `src/content/private/partner.png`. Keep the 64×64 sheet, 16×16 frames and down/up/left/right row order.
5. Run `npm run dev -- --mode private --host 127.0.0.1` to review the personalized game.

## Build and host

- **Generic:** `npm run build` → `dist`. Private JSON and media are excluded even if they exist locally. Review with `npm run preview`.
- **Personal:** `npm run build:private` → `dist-private`. Review with `npm run preview -- --mode private`. A static deployment exposes everything in its output to visitors. Use access-controlled hosting for any material that should remain private, and keep personal files out of `public/`.
- **Vercel:** Run `npx vercel` from this folder to create a preview, or import the Git repository with this folder as the project root. `vercel.json` selects Vite, `npm ci`, `npm run build`, and `dist`. Choose Node.js 22.x or 24.x, and leave `GAME_BASE` unset for a project at the root of its domain. `.vercelignore` limits CLI uploads to build inputs and excludes local personal content. The public build needs no Python runtime or environment secrets. Open the preview in a fresh browser session to verify the full intro before publishing.
- **Cloudflare Pages:** standard build command `npm run build`, output directory `dist`. The default base is relative.
- **GitHub Pages:** set the build environment variable `GAME_BASE` to `/one-day-together/` (or the actual repo name plus trailing slash), then publish the contents of `dist` via the repository's Pages workflow. The Playwright suite builds a production preview at this subpath.

## Verification

```powershell
npm run validate:assets
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

[Architecture](docs/ARCHITECTURE.md) · [Design references](docs/DESIGN_REFERENCES.md) · [Asset licenses](docs/ASSET_LICENSES.md) · [Release checklist](docs/RELEASE_CHECKLIST.md) · [Blueprint](docs/GAME_BLUEPRINT.md)
