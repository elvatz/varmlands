# Roadmap – Willowmere content (W1–W8)

Core loop: farm → food → energy → mine/expedition → materials → tools & weapons → new areas → new monsters → more automated farm.

## W1 – Foundation
- [x] Auto-save (day, time, inventory, field, monsters, quest, position)
- [x] Soil rules (harvest reverts tile; unplanted tilled soil reverts after a day)
- [x] VS Code project (Vite + Three.js)
- [x] Split `src/main.js` into modules per system; convert `public/js/*` to ES modules

## W2 – Wood, tool tiers, blacksmith
- [x] Marked trees can be chopped; each tree type needs an axe tier; trees regrow after some days.
- [x] Tiers Stone → Copper → Iron for the axe and the hoe.
- [x] Pickaxe tiers Stone → Copper → Iron → Silver → Gold (W5, from mine ore).
- [ ] Silver / Gold / Diamond tiers for axe and hoe; watering-can tiers.
- [x] Higher hoe tier tills more tiles at once and costs less hunger.
- [x] Blacksmith crafts/upgrades tools and weapons from materials in the bag + gold (Forge tab; wooden gear for now).

## W3 – House upgrades & kitchen
- [x] House starts small; upgrades cost gold + wood and are built overnight by Wendel the carpenter (north-west hill): L2 Farmhouse (room for a kitchen), L3 Family House, L4 Two-Storey House (upstairs bedroom).
- [x] Furniture: order from the carpenter, place and pick up inside the house (both floors).
- [x] Kitchen (needs L2). Cooking: recipes; meals give big satiety + temporary buffs.
- [x] Bakery: special breads with different effects, made from player ingredients.
- [ ] Storage room and a bigger monster pen (later, once items stack in storage and monsters live at home).

## W4 – Fishing
- [x] Spots: village river, farm river, forest pond (+ Greywind Lake in the mountains).
- [x] Mini-game: cast → wait → pull quickly on the bite (tighter window for rare fish) → short tug of war.
- [x] Fish vary by spot and hour; used for cooking and as favourite food of water monsters (Snapclaw loves Minnows). Fishing log in the Bag.

## W5 – North: mountains & mine dungeon
- [x] Mountain map north of the village (Greywind Pass), unlocked by a chief quest.
- [x] Multi-floor mine: Stone → Copper → Iron → Silver → Gold → Diamond (deepest, floor 12).
- [x] Pickaxe tier gates ore; lantern for dark floors; cave monsters; lift/save every few floors.

## W6 – Monsters: rarity, bosses, evolution
- [x] Common / Rare / Epic / Legendary (time or floor specific; harder to tame). Weather-specific spawns come with weather in W8.
- [x] Area bosses cannot be tamed; drop unique materials and unlock the next area (Thornback → Moonlit Hollow, Rockjaw → mine floors 7–12, Prism Wyrm → crystal spring).
- [x] Evolution, elements/weakness, affinity, bestiary.

## W7 – Monster expeditions
- [x] Send 1–3 monsters for 1–3 days; they return with materials, EXP, sometimes eggs (Expedition Board on the farm, 4 destinations, eggs hatch from the Bag).

## W8 – Living world
- Seasons + seasonal crops, weather, villager friendship, daily quest board, festivals, main story, online features.

## W9
Additional work on top of what you have already done. Keep following CLAUDE.md. Do these
as separate phases in this order; after each one run the game, check the console is
clean, commit, and add the new rules to CLAUDE.md and docs/ROADMAP.md. Add every new
persistent field to save/load. Do not rewrite systems that already work.

A – "Look" mode (soft visuals)
Add a "Look" button in the Camera panel cycling Crisp / Soft / Softer, stored in
localStorage key `aetherion-look`, default Soft. Apply after post-processing is built and
after every map build.
- Grade shader: new uniform uSoft (0 or 1). Saturation mix(1.12, 0.97, uSoft);
  c = mix(c, c*0.9 + vec3(0.024,0.021,0.026), uSoft); c = mix(c, c*vec3(1.03,1.0,1.02),
  uSoft); vignette strength mix(0.75, 0.35, uSoft).
- Bloom: crisp strength 0.32 / radius 0.55 / threshold 0.9; soft 0.5 / 1.0 / 0.72.
- Tone mapping exposure: crisp 0.96, soft 1.03. Sun shadow.radius: crisp 1, soft 3.5.
- In dayLight(), when soft: sun.intensity *= 0.8, hemi.intensity *= 1.22.
- Fog: crisp near dist+14 / far dist+120; soft near dist+8 / far dist+100.
- Softer = Soft plus magFilter LinearFilter on all pixel textures (keep a list of the
  textures created with NearestFilter and switch them; back to Nearest otherwise).

B – Character creation
- New game starts with a creation screen (same UI style as the other windows): Name
  (3–14 chars), Gender (male / female body), hair style (at least 6), hair colour, eye
  shape (at least 4), eye colour, skin tone, outfit colour. Live preview of the pixel
  sprite walking in 4 directions, a Randomize button, Confirm.
- Make the hero painter parametric so one appearance object draws the field sprite, the
  battle sprite and the face portrait. Store `appearance` and `name` in the save; show
  the name in the status bar and in battle.
- Existing saves without an appearance get the current default hero.

C – Livestock
- The farm starts with NO barn and NO coop: replace both buildings with fenced vacant
  lots with a small signpost, and remove the cows and chickens. Interacting with the sign
  shows the build cost. The carpenter builds a barn or coop for gold + wood; it takes 1
  day and shows a construction site meanwhile. Once built, the player can enter it.
- Building levels (carpenter upgrade, gold + wood, 1 day): Barn Lv1 = 2 cows, Lv2 = 4,
  Lv3 = 8. Coop Lv1 = 2 chickens, Lv2 = 4, Lv3 = 8. Each level visibly changes the
  building: larger exterior, bigger interior with more stalls/nests and a longer trough.
- Livestock trader NPC in the village sells chickens and cows; refuses when the building
  is missing or full and tells the player what to build/upgrade. Animals can be named.
- Feed: new crops corn (seed in Item Shop) and grass (regrows after cutting). New tool
  sickle cuts grass → Fodder (cow feed). Mill: corn → 2 Chicken Feed, wheat → 1 Chicken
  Feed. Item Shop sells both feeds at a high price.
- Feed trough: 1 portion per animal per day. Animals fed today produce next morning:
  chicken → egg (collect from nest), cow → milk (bucket tool). Unfed animals produce
  nothing and lose affection; they never die.
- Affection per animal (pet + feed daily) raises product quality: normal / large / golden.
- Monster jobs: "Feeder" (fills troughs) and "Collector" (collects eggs).
- Eggs and milk are sellable and kept as ingredients for later cooking.

D – Multiplayer (requires accounts + server saves in PostgreSQL; build block E first if
that does not exist yet)
- WebSocket server (`ws`) in server/, authenticated by the session cookie. One room per
  shared map and one room per player farm.
- Shared maps: village (and its interiors) and forest. Players in the same room see each
  other with their own appearance, name tag, walking animation and facing; interpolate
  positions; about 10 updates per second. Text chat with a bubble above the head.
- Private maps: each player has their own farm and home. Walking west from the village
  always leads to your own farm. Field, animals, buildings and worker monsters there are
  loaded from the owner's save on the server.
- Friends: send / accept / remove friend requests (table friendships). Friends list
  window shows who is online and a "Visit farm" button. Only accepted friends may enter
  another player's farm, checked on the server. Visitors can walk around and look, and may
  water crops; they cannot harvest, take items, use the bed or change anything else.
- Battles stay solo: a player in battle shows an "in battle" marker to others. Forest
  monsters are per player. Each player keeps their own clock, hunger and forced sleep.
- Server validates anything that changes another player's data.
- Test with two browsers: both see each other in village and forest, chat works, a
  non-friend cannot enter a farm, a friend can visit and sees the real farm state.
- Character creation (B) runs after first login for online accounts.

## W10
Addition to C – Livestock (rancher NPC and baby animals). This replaces the "livestock
trader NPC" from C.

Rancher's ranch (east side of the village)
- Add a ranch on the right/east edge of the village: a rancher NPC with their own barn
  and coop, a fenced pasture with several adult cows and calves, and a chicken yard with
  hens and chicks wandering (2D pixel sprites, simple idle/wander/peck animation, cow and
  chicken sounds nearby). Sign = logo only (cow head). The rancher's barn and coop are
  enterable, with the rancher's own animals inside. Extend the village map eastward if
  there is not enough room; keep existing buildings where they are.
- The rancher sells only babies: Chick and Calf (calf much more expensive), plus a small
  stock of Chicken Feed and Fodder. Refuses when the player has no coop/barn or it is
  full, and says what to build or upgrade. The player names the animal on purchase; it
  appears in the player's coop/barn the same day.
- The rancher gives a short intro quest the first time (talk → build a coop → buy the
  first chick) that teaches feeding and growing.

Growth
- Stages: Chick → Hen takes 4 fed days. Calf → Cow takes 7 fed days. Only days on which
  the animal was fed count; unfed days pause growth and lower affection. Babies never die.
- Babies eat the same feed but half a portion per day. Babies produce nothing.
- Each stage has its own sprite (chick small and yellow, calf small); show a short
  "grew up" moment and a toast on the morning it becomes an adult.
- Only adults produce: Hen → egg, Cow → milk, following the feeding/affection/quality
  rules from C. Affection earned while growing carries over to adulthood.
- Animal info panel (interact with the animal): name, stage, days until adult, affection
  hearts, fed today yes/no, rename.
- Save stage, fed-day counter, affection and name per animal.