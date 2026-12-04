# One Day, Together

- See `docs/GAME_BLUEPRINT.md` for product scope. Keep the entire story playable using touch and without optional media.
- Use Phaser 3 Arcade, strict TypeScript, native pixel PNGs, finite orthogonal Tiled maps and DOM-based UI. Keep content separate from runtime logic.
- Run `npm run validate:assets`, `npm run typecheck`, `npm test`, `npm run build` and `npm run test:e2e` before release. Record actual runtime conditions.
- Keep original downloads and personal files out of the public build. Record each imported asset and license. No analytics, backend, paid assets or automatic deployment.
