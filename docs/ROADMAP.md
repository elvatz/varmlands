# Roadmap – Willowmere content (W1–W8)

Core loop: farm → food → energy → mine/expedition → materials → tools & weapons → new areas → new monsters → more automated farm.

## W1 – Foundation
- [x] Auto-save (day, time, inventory, field, monsters, quest, position)
- [x] Soil rules (harvest reverts tile; unplanted tilled soil reverts after a day)
- [x] VS Code project (Vite + Three.js)
- [x] Split `src/main.js` into modules per system; convert `public/js/*` to ES modules

## W2 – Wood, tool tiers, blacksmith
- Marked trees can be chopped; each tree type needs an axe tier; trees regrow after some days.
- Tiers: Stone → Copper → Iron → (later) Silver / Gold / Diamond for axe, hoe, pickaxe, watering can.
- Higher hoe tier tills more tiles at once and costs less hunger.
- Blacksmith crafts/upgrades tools and weapons from materials in the bag + gold.

## W3 – House upgrades & kitchen
- House starts small; upgrades cost a lot of gold + wood. L2 kitchen, L3 storage + room, L4 bigger monster pen.
- Cooking: recipes, meals give big satiety + temporary buffs.
- Bakery: many breads with different effects; some need player ingredients.

## W4 – Fishing
- Spots: village river, farm river, forest pond.
- Mini-game: cast → wait → pull quickly on the bite (tighter window for rare fish) → short tug of war.
- Fish vary by spot and hour; used for cooking and as favourite food of water monsters.

## W5 – North: mountains & mine dungeon
- Mountain map north of the village (unlocked by a chief quest).
- Multi-floor mine: Stone → Copper → Iron → Silver → Gold → Diamond (deepest).
- Pickaxe tier gates ore; lantern for dark floors; cave monsters; lift/save every few floors.

## W6 – Monsters: rarity, bosses, evolution
- Common / Rare / Epic / Legendary (time, weather or floor specific; harder to tame).
- Area bosses cannot be tamed; drop unique materials and unlock the next area.
- Evolution, elements/weakness, affinity, bestiary.

## W7 – Monster expeditions
- Send 1–3 monsters for 1–3 days; they return with materials, EXP, sometimes eggs.

## W8 – Living world
- Seasons + seasonal crops, weather, villager friendship, daily quest board, festivals, main story, online features.
