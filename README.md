# Aetherion Online – Willowmere (HD-2D)

Browser RPG prototype: a 3D world (Three.js) with pixel-art textures and 2D pixel-sprite characters.
Village, hero farm, Ashenwood forest, turn-based battles, monster taming, farm workers, quests, day/night, hunger, save/load.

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
| `index.html` | DOM for HUD, windows (bag, monsters, shop, mill), battle stage |
| `src/style.css` | All UI styles |
| `src/main.js` | The game: renderer + post-processing, maps, interiors, farming, NPCs, quests, time, save/load |
| `public/js/chars.js` | Helpers + pixel characters (`HERO`, `NPCK`, `charSet`) |
| `public/js/art.js` | Procedural pixel-art painters (textures, monsters, icons, battle backgrounds) |
| `public/js/audio.js` | `AudioSys` – Web Audio music (flute + guitar), nature ambience, SFX |
| `public/js/battle.js` | `MONS`, `mkMon`, `Battle` – turn-based battle + capture |
| `docs/ROADMAP.md` | Content milestones W1–W8 |

The four files in `public/js` are classic scripts that define globals used by `src/main.js`.
Converting them to ES modules (add `export`, then `import` in `main.js`) is the first refactor in the roadmap.

## Controls

WASD / arrows move · Shift run · E talk/enter · Space / F use tool · 1 hand · 2 hoe · 3 watering can · 4–6 seeds · B bag · N monsters · Z / scroll zoom · M music · T tilt-shift · P effects · K shadows · H hide help.

## Debug

- Start position by URL hash: `#bridge #square #chief #bakery #shop #smith #home #field #barn #mill #forest #in-shop #in-home …`; prefix `night-` for night (e.g. `#night-square`).
- `window.__vil` in the console exposes test helpers (teleport, save, …).
- Save lives in `localStorage` key `aetherion-willowmere-v1`; "New game" (camera panel, click twice) clears it.
