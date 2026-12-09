# The Painted Atlas of Earth

![Italy unfurled: painted ochre on bare parchment, the Alps and Apennines as inked ridge bands, gold roads from the Rome banner, and its legend on a torn page](docs/hero.jpg)

**Live:** https://fantasy-earth-atlas.vercel.app

Today's real world map, painted as a burnt-edged fantasy campaign atlas. Every country is a realm washed in its climate's watercolour, with inked coastlines, grey ribbon rivers and hand-drawn mountain ridges. Touch a realm and the cartographer's brush wakes up: the rest of the world drains back to bare parchment, the colour bleeds outward from the capital, the border gilds itself, a gold scroll banner unrolls over a little castle, and the realm's legend writes itself onto a torn page in ink.

## Features

- **The Unfurling.** One choreographed timeline per click: ink drop, camera glide, the world drains, a noisy watercolour blob paints the country outward from its capital (with a wet edge that dries), gilt border trace, banner unroll, landmark stamp, torn page, line-by-line ink writing. Close reverses it; the neighbour links travel realm to realm without zooming out.
- **A painted map, not a styled one.** Procedural parchment, broken horizontal sea hatching with a pale shoreline halo, climate washes with multiply noise and soft-light highlights, paint pooling at the coast, soft latitude bands across the six largest countries, thousands of procedural lit-and-shaded ridge glyphs placed inside real mountain ranges, burnt and torn sheet edges.
- **Three zoom levels.** World (continents, oceans, landmarks), realms (country names with collision, dashed borders), capitals (gilt banners with castles, collision by population).
- **16 world landmarks**, each an original miniature drawn in one shared system (64px artboard, upper-left light, three tones per material, ink outline, parchment halo, cast shadow) and placed at its real coordinate. Hover for a caption slip; click to pin it and open the country's legend.
- **Seek a realm.** Search countries and landmarks ("mon" finds Monaco, "fuji" finds Mount Fuji); it is also the keyboard route and the way to reach microstates.
- **Sea life.** Ink ships drift along real shipping lanes; a sea serpent's humps rise and sink; a whale spouts. Original ocean names sit above the real ones.
- **Mobile.** The country fits the top of the screen and the legend becomes a draggable bottom sheet.
- **Accessible basics.** Landmarks are real buttons, search is a combobox, Esc closes, focus moves to the page title and back, `prefers-reduced-motion` swaps every animation for short fades.

![The painted world view](docs/world.jpg)

<p>
  <img src="docs/mobile-world.jpg" width="260" alt="The world view on a phone" />
  <img src="docs/mobile-realm.jpg" width="260" alt="Peru unfurled on a phone, with its legend in a bottom sheet" />
</p>

## Tech stack

- **Vite + TypeScript**, no framework: one canvas app with a few DOM/SVG overlays.
- **Canvas 2D** renderer with cached layers (under / wash / over) and per-frame compositing, so pans and zooms stay smooth and crisp layers re-render 120ms after a gesture.
- **d3-geo** (Miller projection via d3-geo-projection) for projecting all geometry once into `Path2D`, **d3-zoom** for pan and zoom, **topojson-client**.
- **GSAP** for the intro and the Unfurling master timeline.
- **Fonts:** Marcellus SC (display, labels, banners) and IM Fell English (lore, captions, ocean names), self-hosted via Fontsource. A handful of characters IM Fell lacks (ā ć ł š ż ș ṉ) fall back to EB Garamond through a `unicode-range` face, so no system font ever shows.
- **mapshaper** at build time for geometry prep.

## How it was built

This app was made by an AI agent pipeline: **idea → research → design → brief → build → QA**. A scout expanded the original idea, a researcher picked the data and rendering approach, a designer wrote the visual and motion direction, a producer merged everything into a build brief, and a developer agent built, deployed and verified it in a real browser at desktop and mobile sizes.

- Design direction: [docs/design-direction.md](docs/design-direction.md)
- Build brief: [docs/build-brief.md](docs/build-brief.md)

Notes on decisions made during the build:

- **Landmarks are DOM buttons with inline SVG**, not rasterised canvas sprites as the brief suggested. They sit under the same paper-multiply and grain overlays, so they still pick up the paper texture, and this gives hover lift, sepia drain and the stamp animation for free.
- **The sea is a screen-space layer** behind a transparent-sea map canvas, which keeps the hatching in screen space (it never scales with zoom) and makes it drift with a single CSS animation.
- **Paint bleed** clips a pre-rendered wash of the selected country with a 64-vertex noisy polar blob each frame, so only one clip and one `drawImage` happen per frame during the hero moment.
- **Mountains are ridge rows, not a carpet.** Peaks are Poisson-disc anchors with ±35% jittered spacing, biased toward each range's medial axis (distance to the range edge), and each anchor grows a short row of 2–4 glyphs laid along the range. Row offsets are stored in glyph widths, so a row keeps its shape at every zoom. Glyphs are capped at 22px (18px Unfurled), and finer tiers only appear while their rows still sit apart on screen. Lowlands (Natural Earth plains, basins and valleys, plus a hand-drawn Po–Venetian plain in `scripts/lowland-overrides.json`) are erased from the range mask at build time. When a realm is Unfurled, its peaks keep clear of the city dots, castle, banner and roads, and are composited at 75% so the wash shows through.
- Lake and mountain-range polygons from Natural Earth come out of mapshaper with inverted ring winding for d3's spherical math; the build script rewinds them.

## Data, content and credits

- **Map data:** [Natural Earth](https://www.naturalearthdata.com/) (public domain): admin-0 countries (50m), land (110m), rivers and lake centerlines, lakes, populated places, geography regions (mountain ranges). Borders are illustrative and follow Natural Earth defaults.
- **Lore:** the 195 country legends were written by the author of this project and are shown verbatim. `npm run lore:ingest` copies them byte for byte and checks it.
- **Fonts:** Marcellus SC, IM Fell English, EB Garamond (SIL Open Font License), via [Fontsource](https://fontsource.org).
- **Art:** the 16 landmarks, capital banners and castle, compass rose, ships, sea serpent and whale are AI-generated illustrations (GPT Image 2.6 via DaVinci AI, paid plan), prompted and curated for one consistent hand-inked style, then cut out and integrated by hand. Mountains, rivers, roads, paper textures and the frame are original procedural drawing. Nothing was traced or copied from existing maps.
- Landmark captions are short factual notes written for the map.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # runs lore:check first, then type-checks and builds to dist/
```

Data scripts (outputs are committed, so you only need these to rebuild data):

```bash
npm run data:geo                      # downloads Natural Earth into scripts/.cache and writes public/data/
npm run lore:ingest -- path/to/lore.json   # normalises the lore source into src/data/lore.json
npm run data:realms                   # climate, neighbours, landmarks per country -> src/data/realms.json
```

No API keys, no accounts: everything ships as static files.

## License

Code: MIT. Lore text: © the author, all rights reserved. Natural Earth data: public domain.
