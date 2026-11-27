# Aetherion Online – Willowmere (HD-2D)

Browser RPG prototype: a 3D world (Three.js) with pixel-art textures and 2D pixel-sprite characters.
Village, hero farm, Ashenwood forest, turn-based battles, monster taming, farm workers, quests, day/night, hunger, save/load,
choppable marked trees, Stone/Copper/Iron axe and hoe tiers, blacksmith forge,
house upgrades up to two storeys, furniture you place yourself, kitchen cooking with buffs, special breads,
fishing (rivers, pond, mountain lake), Greywind Pass and the 12-floor Old Mine with ore, pickaxe tiers and cave monsters,
monster rarity, elements, affinity, evolution, three area bosses, Moonlit Hollow and a bestiary,
monster expeditions (Expedition Board on the farm) with loot and eggs.

## Run

Requires Node.js 18+.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build
```

## Layout

| Path | What |
|---|---|
| `index.html` | DOM for HUD, windows (bag, monsters, shop, smithy, mill), battle stage |
| `src/style.css` | All UI styles |
| `src/main.js` | Entry: boot, frame loop, adaptive quality ladder, `window.__vil` debug helpers |
| `src/core/` | `state.js` (shared mutable state `GS`), `hero.js`, `dom.js`, `renderer.js`, `geom.js`, `sprites.js`, `particles.js`, `post.js`, `input.js` |
| `src/art/` | `chars.js` (pixel characters `HERO`, `NPCK`, `charSet`), `art.js` (procedural painters: textures, monsters, icons, battle BG) |
| `src/maps/` | `common.js` (map registry, collision, shared props), `buildings.js`, `village.js`, `farm.js`, `forest.js`, `mountain.js`, `hollow.js`, `interiors.js`, `index.js` (`buildMap` / `goMap`), `spots.js` (debug hashes) |
| `src/systems/` | `player.js` (INV/HS/QUEST), `save.js`, `tools.js` (tiers), `trees.js` (marked trees), `smithy.js` (forge recipes), `house.js` (levels, furniture, kitchen, carpenter), `cooking.js` (meals, buffs, breads), `fishing.js` (fish, mini-game), `mining.js` (mine floors, rocks, lift), `wild.js` (wild monsters, bosses), `expeditions.js` (board, teams, returns, eggs), `farming.js`, `time.js`, `hunger.js`, `nightfx.js`, `shops.js`, `monsters.js` (jobs + encounters), `quests.js`, `mill.js`, `audio.js`, `battle.js` |
| `src/ui/` | `hud.js`, `dialog.js`, `bag.js`, `monsters.js` |
| `docs/ROADMAP.md` | Content milestones W1–W8 |
| `docs/DECISIONS.md` | Small design decisions taken while implementing |

Everything is plain ES modules. A value that more than one module *writes* lives on `GS` in `src/core/state.js`;
everything else is a normal `export` from the module that owns it.

## Controls

WASD / arrows move · Shift run · E talk/enter · Space / F use tool · 1 hand · 2 hoe · 3 watering can · 4–6 seeds · 7 axe · 8 pickaxe · 9 fishing rod (hold Space in the tug of war, Esc reels in) · B bag · N monsters · Z / scroll zoom · M music · T tilt-shift · P effects · K shadows · H hide help.

## Debug

- Start position by URL hash: `#carpenter #thornback #hollow #pass #mountain #lake #mine1…#mine12 #bridge #square #chief #bakery #shop #smith #home #field #barn #mill #forest #in-shop #in-home …`; prefix `night-` for night (e.g. `#night-square`).
- `window.__vil` in the console exposes test helpers (teleport, save, `trees()`, `felled()`, `forgeList()`, `forge(i)`, `calm()`, `house()`, `place(id)`, `pickUp()`, …).
- Save lives in `localStorage` key `aetherion-willowmere-v1`; "New game" (camera panel, click twice) clears it.
