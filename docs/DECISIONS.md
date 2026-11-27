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

## W4 – Fishing
- **The rod** is an item, Fishing Rod (150 G at Bram's Item Shop), used from hotbar slot **9**. Rods have no tiers yet.
- **Spots:** each map declares `fishSpot` and `waterY`. The village river and farm river are `river`, the forest pond is `pond`, and the new mountain lake (Greywind Lake) is `lake`. You fish while facing water 1.2–2.4 tiles ahead.
- **Mini-game** (`systems/fishing.js`). The hero can't move during it; Esc or E reels in.
  1. *Cast:* costs 0.5 fullness. Pressing Space before the bite scares the fish away.
  2. *Bite:* react within 0.9 s (common), 0.6 s (uncommon) or 0.42 s (rare).
  3. *Tug of war:* hold Space to raise line tension and release to lower it. The fish pulls randomly. Keep the marker in the green zone to fill the catch bar. Tension at 100% snaps the line; at 0% the fish slips off. There's a 12 s time limit.
  4. Rarer fish have a narrower zone, pull harder and take longer to land.
- **Fish table:**

  | Fish | Spot | Hours | Rarity | Price |
  |---|---|---|---|---|
  | Minnow | all spots | any | common | 12 G |
  | River Trout | river | 05–19 | common | 35 G |
  | Silver Carp | river | 06–11, 16–20 | uncommon | 70 G |
  | Golden Eel | river | 19–05 | rare | 220 G |
  | Pond Perch | pond | any | common | 30 G |
  | Mud Catfish | pond | 17–05 | uncommon | 80 G |
  | Lily Koi | pond | 06–10 | rare | 260 G |
  | Ice Char | lake | any | uncommon | 90 G |
  | Crystal Pike | lake | 04–08, 20–24 | rare | 320 G |

- **Where fish go:** catches go to `INV.items`. A fishing log in the Bag (`INV.fishLog`) shows every species, with `???` plus its spot, hour and rarity for ones you haven't caught yet.
- **Uses:**
  - Bram buys fish; the Sell tab lists only fish and ore you carry.
  - Kitchen recipes: Grilled Fish (any fish), Fisherman’s Stew (2 fish + Tomato, DEF +3) and Golden Eel Bowl (Golden Eel + Turnip, ATK +6). "Any fish" means a common or uncommon one; rare fish are never used up by accident.
  - Fish can be thrown in battle (Feed menu).
- **The first water monster** comes early, because the roadmap ties fish to water monsters: **Snapclaw**, a cave crab in the mine that loves Minnows. Rarity, bosses and evolution stay in W6.

## W5 – Mountains & the Old Mine
- **Unlock:** a new Chief quest (step 5) asks for 1 fish and 10 Wood to rebuild the wrecked gate of the mountain pass, behind his house at (-6, -39) on the hill. The reward is the gate opening, a Stone Pickaxe and 200 G. Old saves that had finished every quest get this step automatically. The old turnip-for-wheat trade is still step 6.
- **Greywind Pass** (`maps/mountain.js`) is a new map north of the village. It has a natural rock cliff (a new `rockFaceTex` texture, not masonry) with the mine mouth, rails and a cart, the mine lift, Greywind Lake, boulders, pines and a few marked trees (mostly Ironwood).
- **Old Mine** (`systems/mining.js`): 12 floors with two per ore zone — Stone Halls, Copper Vein, Iron Deeps, Silver Grotto, Gold Caverns, Diamond Depths.
  - Each floor is generated from (floor, day). Mined rocks come back every morning, because sleeping discards the built floors.
  - Ladders link the floors. The bottom floor (12) has no ladder down and is rich in Diamond.
- **Pickaxe tiers:** Stone → Copper → Iron → Silver → Gold, hotbar slot **8**.

  | Rock | Pickaxe needed | Swings at that tier |
  |---|---|---|
  | Stone, Copper Ore | Stone | 2 / 3 |
  | Iron Ore | Copper | 3 |
  | Silver Ore | Iron | 3 |
  | Gold Ore | Silver | 3 |
  | Diamond | Gold | 4 |

  Each tier above the minimum takes one swing fewer. Ore drops 1–2 pieces; Stone and Diamond drop 1.
- **Blacksmith pickaxe upgrades:** Copper 8 Copper Ore + 10 Stone + 300 G · Iron 10 Iron Ore + 10 Stone + 700 G · Silver 10 Silver Ore + 1,500 G · Gold 12 Gold Ore + 3,000 G. Axe and hoe recipes are unchanged. Silver/Gold axe and hoe and watering-can tiers stay open in W2.
- **Lanterns:** floors 5–12 are dark. Without a Lantern (an existing Item Shop item) you see only shapes. With one, a soft light follows the hero.
- **Lift and save:** the first floor of every zone (1, 3, 5, 7, 9, 11) has a lift and a save crystal (heals and saves). The lift (also at the mine mouth) goes to any lift floor you have reached. Saved in `INV.mine = {deep, lifts}`. Reloading a save made inside the mine puts you at the mine mouth.
- **Cave monsters** chase you like forest monsters and fight on a cave battle background. Their level rises with depth.

  | Monster | Loves |
  |---|---|
  | Cave Bat | Tomatoes |
  | Pebblet (rock golem) | Pumpkins |
  | Snapclaw (crab) | Minnows |

- **Hotbar:** it now shows on every outdoor map and in the mine. Slots 8 and 9 look dimmed until you own the tool.
- **Save:** `mine`, `fishLog` and `tools.pick` were added to `saveGame()` and `loadGame()`. `QUEST.pass` is saved inside QUEST.
- **Debug:** spots `#pass`, `#mountain`, `#lake`, `#mine1` … `#mine12`. `window.__vil` gains `mine()`, `rocks()`, `fishing()`, `fishKey()`, `maps()` and `spots()`.

## W6 – Monsters: rarity, bosses, evolution
- **Rarity:** Common / Rare ★ / Epic ★★ / Legendary ★★★ (`MONS[t].rar`). There's no weather yet (W8), so time of day and mine depth decide where rarer monsters appear:

  | Monster | Rarity | Element | Where / when | Loves |
  |---|---|---|---|---|
  | Lumoth | Rare | Light | Ashenwood + Moonlit Hollow, night 19–05 | Pumpkin |
  | Thornfox | Epic | Fire | Moonlit Hollow, dusk 17–21 | River Trout |
  | Glimmerite | Rare | Light | Old Mine floor 7+, 50% per floor | Ice Char |
  | Magmole | Epic | Fire | Old Mine floor 9+, 35% per floor | Mud Catfish |
  | Aurelion | Legendary | Light | Moonlit Hollow, dawn 05–07 | Golden Eel |

  - Rare and stronger monsters sparkle in the world and have coloured stars on their battle tag.
  - Taming chance is multiplied by 1 / 0.7 / 0.45 / 0.28 by rarity.
  - Aurelion appears once a day and is gone for good once tamed.
- **Bosses** stand still in the world and can't be tamed (Feed is refused). Press E near one to fight. They never come back. Each drops a unique material and unlocks something:

  | Boss | Where | Drop | Unlocks |
  |---|---|---|---|
  | Thornback | Ashenwood west ruins | Thornback Tusk | The path west to a new map, **Moonlit Hollow** |
  | Rockjaw | Mine floor 6, in front of the ladder | Golem Core | Floors 7–12 (the ladder is blocked until then) |
  | Prism Wyrm | Mine floor 12 | Wyrm Scale | A crystal spring on floor 12: new fishing spot with Glowfin and the legendary Prism Koi |

- **Boss materials** go to the Blacksmith. Each recipe appears only once you own its material:
  - Tusk Spear (ATK +16): Tusk + 6 Iron Ore + 500 G
  - Golem Plate (DEF +12): Core + 12 Iron Ore + 900 G
  - Wyrmscale Blade (ATK +26): Scale + 3 Diamond + 2,500 G
- **Moonlit Hollow** (`maps/hollow.js`) is a moonlit glade with standing stones, a moonstone altar (its inscription hints at the three timed spawns), moonflowers and a pond (`pond` fishing). Its light is always cool and dim, and it always has fireflies.
- **Elements:** each monster has one of Fire, Water, Nature, Earth, Wind, Light or Dark.
  - Strong matchups do ×1.5 and show "Weak!": Fire→Nature; Nature→Water, Earth; Water→Fire, Earth; Earth→Fire, Wind; Wind→Nature; Light↔Dark.
  - The reverse matchup is resisted at ×0.75 and shows "Resist".
  - Monster skills use the monster's element and the hero's Flame Slash is Fire. Basic attacks and the hero have no element.
- **Affinity** runs 0–100 per tamed monster, starts at 10 and shows as hearts in the Monster window. It goes up by:
  - feeding its favourite food from the Monster window: +8, once a day, also heals 30%
  - winning a battle as partner: +3
  - farm work: +1 per 5 tiles
- **Evolution:** the six commons evolve at **Lv 10 with 60 affinity** using the Evolve button. Stats go up ×1.35 and the skill improves.
  - Mochi → Mochi King, Jamoo → Grand Jamoo, Bunhorn → Stormhorn, Cave Bat → Duskwing, Pebblet → Boulderkin, Snapclaw → Tidecrusher.
  - Evolved art is the base sprite recoloured plus one feature (crown, lightning, red eyes, crystal shards, golden claws), so the pixel style stays identical.
  - Farm jobs carry over.
  - Rare and stronger monsters don't evolve.
- **Bestiary:** a tab in the Monster window listing all 20 entries — 11 species, 6 evolutions, 3 bosses.
  - Unseen ones show a silhouette and their habitat hint.
  - Seen ones show element and weakness; tamed ones also show their favourite food.
  - Saved in `INV.dex`. Old saves mark the monsters you already own as tamed.
- **Code:** wild-monster behaviour (chasing, time windows, sparkles, legendaries, bosses) moved into `systems/wild.js`, shared by the forest, the Hollow and the mine.
- **Save:** `dex` and `bosses` were added to `saveGame()` and `loadGame()`. Affinity, fed-today and evolved type are stored on each monster in `INV.mon`.
- **Debug:** spots `#thornback`, `#hollow`. `window.__vil.wild()` lists the monsters on the current map; `fishSpot()`.

## Battle view at ~70% (player feedback)
- The battle canvas grew from 320×180 to 456×256 pixels. Sprites keep their pixel size, so the hero and monsters look about 30% smaller with more of the scene around them, and nothing is blurred.
- Both battle backgrounds are now painted at 456×256 (`battleBG(kind, W, H)`), and unit positions were scaled by the same ratio.
- Battle UI text is about 75% of its old size (`fontSize = width / 62`).
- Command lists with more than 6 entries (e.g. Feed with many fish) use one scrolling column instead of two overflowing ones. Long labels end with "…", and the selected row scrolls into view.

## W7 – Monster expeditions
- **Expedition Board:** a notice board sprite (pinned notes and a paw print, no text) beside the farm's main path, between the house and the chicken coop. It opens the shared shop window with **Expeditions** and **Reports** tabs.
- **Destinations** (1–3 monsters per team, 1–3 days):

  | Destination | Days | Recommended power | Opens when | Finds | Eggs |
  |---|---|---|---|---|---|
  | Ashenwood Thicket | 1 | 14 | always | Wood, seeds, fish, bread | Mochi, Jamoo, Bunhorn |
  | Greywind Ridge | 2 | 32 | the pass is open | Stone, Copper/Iron Ore, Ice Char | Cave Bat, Pebblet |
  | Moonlit Hollow | 2 | 44 | Thornback is defeated | Wood, rarer fish | Lumoth, Thornfox |
  | Old Mine Depths | 3 | 64 | Rockjaw is defeated | Iron/Silver/Gold Ore, Diamond | Snapclaw, Glimmerite |

- **Power:** each monster's power is `level×2 + (ATK+DEF)/2`, and team power is the sum. The ratio r = team power ÷ recommended power scales the result:
  - Loot chance is scaled by min(1, r) and quantity by r, clamped to 0.5–1.3.
  - At r ≥ 1.5 there's a second roll on each loot entry.
  - Egg chance is 15–20% × min(1, r).
  - EXP is scaled by min(1.2, r), and each monster gets +4 affinity.
  - Monsters never get hurt; a weak team (r < 0.7) comes back "exhausted" with little.
  - The plan view shows team power vs. recommended power and an outlook (Excellent / Good / Risky / Too weak) before sending.
- **Away monsters:**
  - While away, a monster stores `m.away = {id, dest, back}` in `INV.mon`, so it's saved with no extra structure. It's taken off farm work and partner duty.
  - Its Monster-window buttons are disabled and show "On an expedition to … · back on the morning of Day N".
  - Battles ignore an away partner.
- **Returns** happen in `sleep()` after the day changes, along with house building and the mine reset. A toast lists the loot and any level-ups. The last 8 reports are kept in `INV.expLog` and shown in the Reports tab.
- **Eggs** are bag items named "<Monster> Egg". The Bag's **Hatch** button turns one into a Lv 1 monster with 30 affinity, marks it tamed in the bestiary, and respects the 6-monster limit. Hatching is instant; incubation can come later.
- **Save:** `expLog` was added to `saveGame()` and `loadGame()`. Away state lives on each monster.
