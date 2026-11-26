# Project rules (for AI coding agents)

## Look & feel – do not change
- HD-2D: 3D environment (Three.js) with pixel-art textures; characters, monsters and items are 2D pixel sprites (billboards).
- All art is procedural (canvas painters in `public/js/art.js`, NearestFilter). No external image assets unless asked.
- Shop signs are logo only (anvil = blacksmith, potion = item shop, bread = bakery). No text on signs.
- Battle UI is our own design (cards, tags, command grid). Do not imitate Final Fantasy windows.
- All in-game text is English. Use the typographic apostrophe ’ inside single-quoted strings.

## Game rules already decided
- Hero home/farm is a separate map from the village; forest is west of the farm.
- Capture = throw favourite food in battle (turnip → Mochi, tomato → Jamoo, pumpkin → Bunhorn).
- Jobs: Mochi waters only tiles with seed/crop; Jamoo harvests; Bunhorn is battle only.
- Hunger: slow when idle, faster when walking/running/farming; starving = walk only. Forced sleep at 00:00.
- Soil: harvested tile reverts to plain ground; tilled but unplanted soil reverts at day change.

## Code map (`src/main.js`)
- `MAPS` / `BUILD` / `buildMap(id)` / `goMap(id,pos,dir)` – lazy maps; `ROOT` = map being built, `M` = current map.
- `INTS` – interiors table (`in:<id>`), furniture kit `k`.
- `FIELD` (till/wet/crop/stage), `INV`, `HS` (hero stats + monsters), `QUEST`, `SHOPS`, `JOBS`, `WORK`.
- Time: `tmin`, `day`, `dayLight()`; night FX: `glowPoints`, `fireflies`, `PLS`.
- `saveGame()` / `loadGame()` – add every new persistent field to both.

## Performance
- MeshLambertMaterial only, instanced sprites, PCF shadows, adaptive quality ladder. Target 60 fps on an integrated-GPU laptop.

## Workflow
- After a change: `npm run dev`, check the browser console is clean, walk village → farm → forest, one battle, one sleep.
- Next work: see `docs/ROADMAP.md` (W1 remaining: split `main.js` into modules per system).
