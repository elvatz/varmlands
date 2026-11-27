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
- House: Wendel the carpenter (village NW hill) builds levels Cottage → Farmhouse → Family House → Two-Storey overnight; kitchen needs Farmhouse; furniture is ordered from him and placed from the Bag at home.
- Fishing: rod from the Item Shop (hotbar 9); fish depend on spot (river/pond/lake) and hour; mini-game cast → bite → tug of war.
- Mine: Greywind Pass opens via Chief quest (fish + 10 Wood); 12 floors, 2 per ore zone; pickaxe tier gates ore; floors 5+ dark without a Lantern; lift + save crystal on odd floors; rocks reset daily.
- Monsters: rarity Common/Rare/Epic/Legendary by time or depth; elements with weaknesses; affinity 0–100; commons evolve at Lv 10 + 60 affinity; bosses (Thornback, Rockjaw, Prism Wyrm) can't be tamed, never respawn, drop a unique material and unlock an area.
- Expeditions: Expedition Board on the farm; 1–3 monsters, 1–3 days; return on a morning with loot/EXP/affinity, sometimes an egg (hatch from the Bag); away monsters can't be partner or work.
- Battle view: 456×256 canvas (≈70% of the old 320×180 look); keep sprites at native pixel size.
- Wood: only trees with a red ribbon can be chopped (Birch: Stone axe, Oak: Copper, Ironwood: Iron); they regrow after 2/3/4 days.

## Code map (`src/`)
- `main.js` – boot + frame loop only. Systems live in `core/`, `maps/`, `systems/`, `ui/`, art in `art/`.
- `core/state.js` – `GS`: shared mutable state written by more than one module (`GS.M` current map, `GS.ROOT` map being built, `GS.day`, `GS.tmin`, `GS.hunger`, `GS.tool`, `GS.busy`, …).
- `maps/common.js` `MAPS`; `maps/index.js` `BUILD` / `buildMap(id)` / `goMap(id,pos,dir)` – lazy maps.
- `maps/interiors.js` `INTS` – interiors table (`in:<id>`), furniture kit `k`.
- `systems/farming.js` `FIELD` (till/wet/crop/stage); `systems/player.js` `INV`, `HS` (hero stats + monsters), `QUEST`; `systems/shops.js` `SHOPS`; `systems/monsters.js` `JOBS`, `WORK`.
- Time: `systems/time.js` (`dayLight()`, `sleep()`); night FX: `systems/nightfx.js` (`glowPoints`, `fireflies`, `PLS`).
- W2: `systems/tools.js` (tiers in `INV.tools`), `systems/trees.js` (`TREES` felled state, `plantMarkedTrees`), `systems/smithy.js` (`RECIPES`, Forge tab in `systems/shops.js`).
- W3: `systems/house.js` (`HOUSE_LV`, `FURN`, place/pick-up, home + upstairs builders, exterior, Carpenter tabs), `systems/cooking.js` (`MEALS`, `COOK`, `BAKE`, buffs). Shop tabs: `registerTab` / `shopRow` in `systems/shops.js`.
- W4/W5: `systems/fishing.js` (`FISH`, mini-game), `systems/mining.js` (`buildMine`, `ROCKS`, lift tab), `maps/mountain.js`; `goMap(id, pos)` accepts `pos` as a function of the built map.
- W6: monster data + `META`/elements in `systems/battle.js` (`MONS`, `STRONG`, `elMult`, `mkBoss`); `systems/wild.js` (`spawnWild`, `spawnBoss`, `wildMonsters`); affinity/evolution/bestiary marks in `systems/monsters.js`; Bestiary tab in `ui/monsters.js`; `maps/hollow.js`.
- W7: `systems/expeditions.js` (`DEST`, `sendExpedition`, `returnExpeditions` called from `sleep()`, `hatch`, board tabs).
- `systems/save.js` `saveGame()` / `loadGame()` – add every new persistent field to both.

## Performance
- MeshLambertMaterial only, instanced sprites, PCF shadows, adaptive quality ladder. Target 60 fps on an integrated-GPU laptop.

## Workflow
- After a change: `npm run dev`, check the browser console is clean, walk village → farm → forest, one battle, one sleep.
- Next work: see `docs/ROADMAP.md` (W1 remaining: split `main.js` into modules per system).
