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
