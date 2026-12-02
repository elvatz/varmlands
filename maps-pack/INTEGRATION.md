# Map pack: Sunken Ruins, Drowned Galleon, Cliffside Crossing

Three 12×12-tile maps (24×24 world units) built as standalone prototypes in the same HD-2D style as Willowmere. Each folder has:

- `index.html` – the standalone build (open it to see the target look; it loads Three.js r171 from a CDN).
- `main.js` – the readable source of that map (ES module). This is what to port.

They were written against the ORIGINAL Willowmere globals from `chars.js` and `art.js` (classic scripts). In the VS Code project those files are now ES modules, so the port must import the same functions instead of relying on globals.

## Globals each map uses
- From chars.js: `cv`, `mulberry`, `hash`, `hex`, `clamp`, `sh`, `HERO` (hero frames).
- From art.js: `RP`, `hsh`, `bay`, `texFill`, `stoneTile`, `plankTile`, `cliffTex`, `waterTex`, `barrelTex`, `crateTex`, `pineTex`, `oakTex`, `bushTex`, `grassAtlas`, `lampSpr`, `signpostSpr`, `crystalTex`, `mushSpr`, `roofTex`, `clothTex`.

## Shared pieces (identical or near-identical in all three main.js files – extract once)
- `TX`, `LAMB`, `STD` – texture/material helpers (already exist in the game; reuse the game's).
- `vn`, `fb` – value noise / fbm used for terrain shape.
- `class Q` – quad/polygon accumulator that merges many faces into one mesh (`quad`, `poly`, `mesh`).
- `clipY` + `buildTerrain()` – terrain mesher: samples a continuous height function `cellH(x,z)` on a 0.4 grid, emits flat tops and near-vertical cliff slabs with pixel textures (4 meshes). Each map only supplies its own `cellH`, ground texture and wall/lip textures.
- `sprites()`, `swayPatch()`, `pineGeo()` – same as Willowmere's instanced billboard sprites (reuse the game's).
- `tint(material)` (ruins, galleon) – cheap height-based colour tint via onBeforeCompile (one varying, no extra texture lookups). Parameters differ per map.
- `slab`, `boxc`, `cyl` – box/cylinder emitters into a `Q`.
- Post-processing, input, camera and hero code are copies of Willowmere's and must NOT be ported; use the game's own.

## Map-specific pieces
### Sunken Ruins (`sunken-ruins/main.js`)
- World: `pitD`, `cellH`, `DECKS` (walkway rectangles at y≈0), `inDeck`, `walkable`.
- Build: `buildStructures()` (decks, columns, balustrades, houses, shrine, portal ring), `buildProps()`, `buildRocks()`, `buildPlants()`, `buildHaze()`.
- Walking is flat (y = 0 or deck top 0.08): allowed where `walkable(x,z)` plus circle obstacles `OBST`.
### Drowned Galleon (`drowned-galleon/main.js`)
- World: `cellH` (cave basin + south rock shelf), `hullW`, `deckAt`, `walkH(x,z)`.
- Build: `loft()`, `capAt()`, `rotWood()`, `buildShip()`, `buildCave()`, `buildSea()`.
- Walking uses heights: `walkH(x,z)` returns the floor height (shelf, pier, sloping main deck, stair ramps, quarterdeck) or null; a move is allowed only if the height changes by less than 0.5, so decks connect only through the stairs. Obstacles carry a floor height.
- No lamps on purpose (ancient wreck). Light = roof-hole shafts + crystals.
### Cliffside Crossing (`cliffside-crossing/main.js`)
- World: `rimD`, `cellH`, `deckY`, `onBridge`. Rope bridge over a stepped gorge, waterfall on the back wall.

## Differences from Willowmere to keep
- Camera pitch is 32° on Ruins and Galleon (25.5° in Willowmere) so the lower level stays visible. Make pitch a per-map setting.
- Fog/background, hemisphere and sun colours are per map (see `applyTime()` in each file); the Galleon cave uses a near-black background.
- "Time: Day/Dusk" buttons in the prototypes are demo toggles; in the game the real day clock should drive these values.
