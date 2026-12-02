# VARMLANDS — MASTER SETTLEMENT EVOLUTION & GAME PROGRESSION PLAN

## Core Vision

Transform Varmlands from a small forgotten village into a prosperous kingdom-scale city through a four-stage settlement evolution system inspired by Suikoden's headquarters progression.

The village itself is a central gameplay progression system, not merely a static environment.

Players must experience and visually witness their achievements through:
- Settlement expansion.
- New residents and recruitable characters.
- Building upgrades and new construction.
- Road and architectural evolution.
- Harbor restoration.
- Growing commerce and population.
- New services, shops, and facilities.

## Four Settlement Stages

**Stage 1 — The Forgotten Village**
- Small population.
- Spacious village layout.
- Dirt roads.
- One-story Tomas Inn.
- Small shops and detached houses.
- Empty land reserved for future construction.
- Eastern district contains ranch access, a road to the pier, an inactive ship, and a fisherman's house occupied by the captain and one crew member.
- The harbor is inactive because of the Kraken.

**Stage 2 — The Rising Harbor**
Unlock: Defeat the Kraken and complete harbor restoration.
- Harbor becomes operational.
- Ships begin sailing.
- New merchants, residents, and visitors arrive.
- New houses fill previously empty plots.
- Main roads begin changing to cobblestone.
- Tomas Inn becomes two stories.
- Shops expand.

**Stage 3 — The Prosperous Town**
Unlock: Complete regional exploration and defeat the next major boss.
- Most roads become neatly arranged cobblestone.
- Houses become dense and interconnected.
- Three-story Tomas Inn.
- Larger commercial buildings.
- New professions and specialists.
- Expanded festivals and town activities.

**Stage 4 — The Kingdom Capital**
Unlock: Complete the major kingdom progression and final settlement projects.
- Large, dense medieval fantasy city.
- Three-story adjoining residential and commercial buildings.
- Side entrances, narrow alleys, and apartment-like structures.
- Fully developed stone roads.
- International harbor.
- Royal and commercial districts.
- Large population and busy city atmosphere.

## Core Systems

1. Settlement Evolution Engine.
2. Building Stage Variants.
3. Population and Resident Recruitment.
4. Suikoden-inspired Specialist Recruitment.
5. Harbor and Ship Progression.
6. Quest and Stage Unlock System.
7. Crop Mastery and Harvest Quality.
8. Culinary and Harvest Festival Competitions.
9. Save/Load Compatibility.

## Important Implementation Rules

- Do not rebuild the entire existing village.
- Preserve existing building identities and recognizable landmarks.
- Preserve existing NPC identities, positions, relationships, and routines wherever possible.
- Use stable building IDs and stage-specific visual variants.
- Keep one consistent world map coordinate system.
- Reserve expansion plots from Stage 1.
- Do not randomly spawn buildings on top of existing structures.
- Keep all existing gameplay systems functional.
- Stage progression must be saved and restored correctly.
- Use event-driven progression rather than hardcoded visual changes scattered throughout the game.

## Development Process

First, audit the entire existing project.

Identify:
- Existing village map and coordinates.
- Existing buildings and NPCs.
- Existing Kraken boss and related quests.
- Existing ranch, fishing pier, harbor, ship, and fisherman's house.
- Existing save/load implementation.
- Existing farming, crop, cooking, and festival systems.

Then produce:
1. Current system inventory.
2. Existing assets that can be reused.
3. Required new assets.
4. Technical architecture proposal.
5. Dependency map.
6. Implementation plan for M0–M7.
7. Risks and backward compatibility plan.

**Do not start implementation before presenting the audit and proposed implementation plan.**

The objective is to evolve the existing Varmlands project safely, not replace it with a new game.