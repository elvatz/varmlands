# Decisions

Small choices made while implementing, so nobody has to rediscover them.

## W1 – Module split
- **Shared state object.** ES module bindings are read-only from the outside, so a variable that more than one module assigns (`M`, `ROOT`, `day`, `tmin`, `hunger`, `tool`, `busy`, `talking`, …) lives on `GS` in `src/core/state.js`. Values written only by their own module stay plain `export let`. Live bindings keep readers up to date.
- **Hero lives in `src/core/hero.js`** (`hero`, `setHero`, camera target `tgt`). Then no module has to import from `main.js`, and the import graph stays one-way.
- **Debug spots in their own module** (`src/maps/spots.js`). They read `INTS` when the module loads, so only `main.js` imports them.
- **Audio and battle sit in `src/systems/`; the pixel painters sit in `src/art/`.** The old `public/js/` folder is gone and nothing is a global any more.
- **Behaviour is unchanged.** The split moved code without rewriting it, apart from the `GS.` prefixes and import/export lines. Original comments (some in Indonesian) were kept.
- **Empty inline favicon** (`<link rel="icon" href="data:,">`). It stops the only browser console error, a 404 for `/favicon.ico`, without adding an image asset.

## W2 – Wood, tool tiers, blacksmith
- **What "marked" means:** a red ribbon tied round the trunk, painted procedurally. The marked trees are separate from the decorative pines and oaks, which can't be chopped. That keeps the existing scenery and collisions unchanged.
- **Where the trees are:** 9 on the farm (a birch grove west of the house, and birches and oaks south of the field) and 11 in Ashenwood Glade (birch, oak, ironwood). The village has none, so it stays as it was. Candidate spots that clash with existing props are skipped. A tree's key is `map:index`, so saves stay stable.
- **Tree table** (`src/systems/trees.js`):

  | Tree | Axe needed | Swings at that tier | Wood | Regrows after |
  |---|---|---|---|---|
  | Birch | Stone | 3 | 2 | 2 days |
  | Oak | Copper | 4 | 3 | 3 days |
  | Ironwood | Iron | 5 | 5 | 4 days |

  Each tier above the minimum takes one swing fewer (never fewer than 1). Swing progress is not saved. A felled tree leaves a stump that still blocks movement.
- **One item, "Wood".** Ore and metal bars wait for the W5 mine. Until then the smith supplies the metal and charges gold for it.
- **The hero starts with a Stone Axe and a Stone Hoe.** Older saves get the same tiers on load. The axe is hotbar slot **7**. The hotbar now also shows on maps with marked trees (the forest).
- **Hoe tiers:** Stone tills 1 tile for 1.5 fullness per swing. Copper tills 3 tiles forward for 1.1. Iron tills a 3×3 patch forward for 0.8. Tiles with crops are skipped. The field cursor grows to show the area.
- **Axe hunger per swing:** Stone 1.2, Copper 1.0, Iron 0.8.
- **Blacksmith UI:** the Forge tab is a new tab in the existing shop window (default tab for Dorn), not a new window. It lists only the next tier of each tool, plus wooden gear you don't own yet, with have/need counts. Craftable recipes are listed first.
- **Recipes:** Copper Axe 10 Wood + 250 G · Iron Axe 24 Wood + 600 G · Copper Hoe 8 Wood + 200 G · Iron Hoe 20 Wood + 500 G · Wooden Shield 6 Wood + 40 G · Hunter’s Bow 10 Wood + 120 G. Buying weapons for gold still works in the Buy tab.
- **Woodcutter’s Axe** (a battle weapon from the Buy tab) used to say "can chop wood". It now says "a heavy battle axe", because chopping uses the tool axe.
- **Save:** `INV.tools` (inside INV, and also written explicitly as `tools`) and `trees` (felled trees: key → `{d: day felled, k: kind}`) were added to `saveGame()` and `loadGame()`.
- **Debug helpers** on `window.__vil`: `trees()`, `felled()`, `tilled()`, `forgeList()`, `forge(i)`, `calm()` (wild monsters stop chasing, for testing).

## W3 – House upgrades, furniture, kitchen
- **Wendel the carpenter** lives on the hill north-west of the village, behind the Chief’s house, at (-24, -31.5) on the upper terrace. His yard is full of stumps, log piles, felled logs and a sawhorse. A footpath leads there from the top of the stairs, and a signpost at the foot of the stairs points the way. Marta mentions him too. His shop sign is a saw logo, with no text (CLAUDE.md rule).
- **Wendel's window** is the shared shop window with two tabs. **House** lists every level and the kitchen. Locked rows still appear and say what they need, so players can see what they can build. **Furniture** lists the full catalogue.
- **Building happens overnight.** You pay when you order, and the work is finished when you sleep. You can order only one house level per night, but the kitchen can be built on the same night.

  | Level | Cost | Interior | Notes |
  |---|---|---|---|
  | Cottage | (start) | 9×7 | |
  | Farmhouse | 1,500 G + 40 Wood | 11×8 | Room for a kitchen |
  | Family House | 4,000 G + 90 Wood | 13×9 | |
  | Two-Storey House | 12,000 G + 200 Wood | 13×9 | Adds an upstairs bedroom (13×9) reached by stairs |
  | Kitchen | 800 G + 20 Wood | | Needs the Farmhouse |

- **The farmhouse exterior grows with the level** and its front door stays in the same place. Level 4 gets a timber upper storey with a second row of windows. A new game uses the exact original level-1 house.
- **The roadmap's "L3 storage + room, L4 bigger monster pen" changed** to "L3 wider room, L4 second floor", as you asked. Storage and the monster pen stay open on the roadmap.
- **Furniture:** you order it from Wendel, it's "delivered" to storage (`INV.furn`), and you place it from Bag → Furniture → Place while inside your house. It's placed in front of the hero, snapped to a 0.25 grid. Space while facing a piece picks it up again. Placed pieces are saved in `INV.decor` as `{id, map, x, z}`, on either floor.
  - Layers: *floor* blocks walking and needs free space; the doorway stays clear. *Rugs* can have furniture on top. *Wall* pieces go on the back wall, and you must stand near it facing up. A painting never covers a window. *Ceiling* lanterns glow at night.
  - When the house is rebuilt, pieces that no longer fit (for example the pantry shelf where the kitchen goes) go back to storage with a message.
- **The starting furniture is now movable:** the table, stool, green rug, plant, lantern and pantry shelf are in the same spots as before. The bed, fireplace and chest stay fixed because they have functions. Old saves get the same default set.
- **Cooking:** the kitchen's "Cook" tab turns harvest crops (and Flour) into meals that go to the Bag. You eat them from the Bag.

  | Meal | Ingredients | Fullness | HP | Buff (8 in-game hours) |
  |---|---|---|---|---|
  | Turnip Stew | 2 Turnip | +55 | +25 | — |
  | Tomato Soup | 2 Tomato, 1 Turnip | +65 | +30 | ATK +4 |
  | Pumpkin Pie | 1 Pumpkin, 1 Flour | +80 | +20 | DEF +4 |
  | Harvest Roast | 1 each of Turnip, Tomato, Pumpkin | +100 | +40 | Hunger drains at half speed |

  Only one buff is active at a time; a new meal replaces it. The buff shows in the HUD, and ATK/DEF buffs count in battle.
- **Bakery:** Hilda gets a "Bake" tab with your ingredients plus a fee: Pumpkin Bread ×2 (DEF +2), Tomato Focaccia ×2 (ATK +2) and Sweet Turnip Bun ×3 (slow hunger). Rye Roll (8 G) joins the Buy tab.
- **The shop window's tabs are now a small registry** (`registerTab(key, label, render)` plus a `shopRow` helper in `systems/shops.js`). The fixed Buy/Sell/Forge buttons became `#shopTabs`.
- **Save:** `house`, `furn`, `decor` and `buff` were added to `saveGame()` and `loadGame()`.
- **Debug helpers** on `window.__vil`: `house()`, `decor()`, `furn()`, `place(id)`, `pickUp()`, `near()`, `buff()`. New debug spots: `#carpenter`, `#in-carp`.
