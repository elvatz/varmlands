# Decisions

Small choices made while implementing, so nobody has to rediscover them.

## W1 – Module split
- **Shared state object.** ES module bindings are read-only from the outside, so a variable that more than one module assigns (`M`, `ROOT`, `day`, `tmin`, `hunger`, `tool`, `busy`, `talking`, …) lives on `GS` in `src/core/state.js`. Values written only by their own module stay plain `export let`. Live bindings keep readers up to date.
- **Hero lives in `src/core/hero.js`** (`hero`, `setHero`, camera target `tgt`). Then no module has to import from `main.js`, and the import graph stays one-way.
- **Debug spots in their own module** (`src/maps/spots.js`). They read `INTS` when the module loads, so only `main.js` imports them.
- **Audio and battle sit in `src/systems/`; the pixel painters sit in `src/art/`.** The old `public/js/` folder is gone and nothing is a global any more.
- **Behaviour is unchanged.** The split moved code without rewriting it, apart from the `GS.` prefixes and import/export lines. Original comments (some in Indonesian) were kept.
- **Empty inline favicon** (`<link rel="icon" href="data:,">`). It stops the only browser console error, a 404 for `/favicon.ico`, without adding an image asset.
