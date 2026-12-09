# Build brief: The Painted Atlas of Earth
**One-liner:** Today's real world map painted as a burnt-edged fantasy campaign atlas. Click a country and the cartographer's brush paints it onto bare parchment, a gilt capital banner unrolls, and the realm's legend writes itself in ink.
**Slug / repo:** `fantasy-earth-atlas` (public GitHub `fantasy-earth-atlas`)   **Deploy:** Vercel
**Title:** "The Painted Atlas of Earth". Cartouche subtitle: "The known world, as the old maps would have drawn it."

---

## Decisions taken before the build
1. **Map areas with no lore entry.** Somaliland and Northern Cyprus are merged into Somalia and Cyprus. Greenland, Taiwan, Kosovo, Western Sahara and overseas territories stay clickable, get the full painting moment and the line "This realm's legend has not yet been written."
2. **Four titles tidied** for display only: Republic of the Congo, Democratic Republic of the Congo, North Korea, South Korea. The description text is never touched.
3. **Scope cuts** to fit one build session: sound, curved labels, the kraken, roads and secondary cities, and hover paper-slip labels became nice-to-haves; climate bands only for the six largest countries.
4. **Contested borders:** Natural Earth defaults, with the footer "Borders are illustrative. Map data: Natural Earth."

---

## Scope
### Must have
1. **Painted world map** (Canvas 2D, d3-geo Miller projection, d3-zoom pan/zoom, `scaleExtent [1, 22]`): parchment sheet, hatched sea with noise patches and shoreline halo, climate-washed countries with noise/highlight/rim passes, inked coastlines, dashed borders at k ≥ 1.6, paper-multiply and grain overlay, burnt torn edge frame.
2. **Rivers and lakes** as double-stroked grey ribbons with LOD by scalerank.
3. **Mountains** as procedural lit/shaded ridge glyphs (glyph atlas, Poisson placement inside NE `Range/mtn` polygons, back-to-front, 3 LOD tiers, snow caps).
4. **Zoom levels Z0/Z1/Z2** per design: continent + ocean names at Z0, country labels with greedy collision at Z1, **capital gilt scroll banners with castle** at Z2 (collision by population). 250ms fades at thresholds.
5. **The Unfurling** (signature moment, full spec below): ink drop, camera glide, world drains, paint bleed from the capital, border gilding, banner unroll, landmark stamp (if the country has one), torn lore page slides in, line-by-line ink writing. Reverse on close; realm-to-realm cross-fade travel.
6. **Lore page** (desktop right column 440px; tablet 380px overlay; mobile bottom sheet): header icon (the country's landmark at 64px, otherwise the ink-only castle), **title = real country name**, ink rule, drop cap in the climate wash, the author's `description` verbatim, "Seat of power: <capital>", 2 neighbour links. **No epithet line.** "Not yet written" fallback for map areas without an entry.
7. **Lore ingest:** `scripts/ingest-lore.mjs` turns the author's file into `src/data/lore.json` (schema below). The text is the author's, untouched.
8. **16 world landmarks** (03-design.md "Landmarks"): original painted SVG miniatures at their real coordinates, one sprite `landmarks.svg`, rasterised per DPR for the canvas; shown at all zoom levels (30/40/52px; mobile 24/34/44px, 8 at Z0); DOM `<button>` overlay for hover/focus; hover caption slip; click pins the caption with a "Read the legend of <country>" link that runs the Unfurling; stamp-in during the intro; lift in the Unfurling; sepia drain for the others.
9. **Sea life:** 4 ink ships drifting on hand-authored lanes (bob, heading, wake) plus 2 beasts (serpent with moving humps, whale spout). Original ocean names, with real names below.
10. **Designed load sequence** (compass rose draws itself as the loader; coastlines ink in; washes soak in; mountains pop; landmarks stamp in west to east; hint line). Skippable by click. No spinner.
11. **Seek a realm** search (bottom-centre, ink underline, top 5 matches on a paper slip, arrow keys + Enter). Matches country names and landmark names ("Fuji" → "Mount Fuji (Japan)", which glides to k = 6 and pins the caption). It is the accessible route and the way to reach microstates.
12. **Compass rose** (bottom-left) resets to the world view. Title cartouche top-left.
13. **Hit-testing** via an offscreen id-colour canvas; microstates get a 14px hit radius around their capital at Z1+. Landmarks take hit priority over the country beneath. Hover: wash brightens and a 1px gilt outline appears (desktop).
14. **Reduced motion, keyboard and focus** per design. Footer disclaimer. README.

### Nice to have (only if time, in this order)
1. Gold roads from the capital to the 2–4 largest cities in the Unfurled state, plus secondary-city gilt dots at Z2.
2. Country hover paper-slip label that follows the cursor; custom compass and quill cursors.
3. Sound (wax seal toggle, CC0 parchment rustle, banner flap, quill scratch, page tear, landmark paper-tap; off by default; `localStorage`).
4. Climate bands for the other 5 split countries (ARG, CHL, KAZ, IND, MEX).
5. Curved continent and ocean labels; a third beast (kraken arm).
6. Deep link `#/NLD` that opens a realm on load (good for sharing).

### Out of scope
- Generating, rewriting, completing or "fixing" any lore text (hard rule).
- Per-country sigils (replaced by the 16 landmarks).
- Köppen raster, elevation data and any raster pipeline (idea 2 was not picked).
- Quest/riddle mode (idea 5 was dropped).
- Text-to-speech "Hear the Bard".
- Antarctica (cropped at −57°).
- 3D, WebGL/PixiJS, MapLibre, tile servers.
- i18n; the UI is English only.

---

## Experience walkthrough
1. **0–0.4s:** burnt-edged parchment fills the screen; a compass rose draws itself in ink in the lower centre (this is the loader; the needle swings ±12° while data loads).
2. **0.6–1.6s:** coastlines ink in (SVG stroke-dashoffset on the 110m land mesh).
3. **1.4–2.4s:** the sea wash and hatching fade up; a pale shoreline halo appears.
4. **2.0–3.2s:** climate washes soak in continent by continent (120ms stagger, 600ms radial blob reveal); the SVG intro cross-fades to the canvas renderer.
5. **3.0–4.0s:** mountain glyphs pop in back to front; continent names letter-space in. From 3.5s the 16 landmarks stamp in west to east (40ms stagger, scale 1.25 → 1, base shadow 80ms later).
6. **4.0–5.0s:** the compass shrinks to the bottom-left; ships and beasts begin to drift; the hint *"Touch a realm to read its legend."* appears. Any click during the intro skips to the end state.
7. **Explore:** scroll or pinch to zoom. Z0 shows the 16 landmarks as the main decoration. Z1 (k 2–5) adds country names and borders. Z2 (k ≥ 5) adds capital banners. Hovering a country brightens its wash and gilds its outline. Hovering a landmark lifts it and shows its caption slip.
8. **Click a landmark:** quick 220ms ink drop, the caption pins, and "Read the legend of Peru" runs the Unfurling for that country. On touch, the first tap only pins.
9. **Click a country → The Unfurling** (timeline below). The page title is the real country name; the author's description writes itself; the neighbour links let the visitor travel straight to the next realm (cross-fade, no zoom-out).
10. **Close** (sea click, Esc, "Close"): the timeline reverses back to the previous world view.
11. **Seek a realm:** type "mon", pick "Monaco", and the Unfurling plays. Type "taj", pick "Taj Mahal (India)", and the camera glides to it with its caption pinned.
12. **Mobile:** the same flow; the country fits in the top 46%; banner and landmark stay visible above the bottom sheet (58vh, snaps to 90vh, swipe down to close).

### The Unfurling: binding timeline (from 03-design.md; desktop timings)
One GSAP master timeline. Nothing else animates during it except ships.

| t (ms) | Event |
|---|---|
| 0 | Ink drop: `--ink-700` 2px ring, r 0→28px, fades out, 380ms `expo.out` |
| 0–750 | Camera glide to the largest polygon's bbox, 12% padding, fit into (viewport − 460px) on desktop, `cubic-bezier(0.65,0,0.35,1)`, max k 18; microstates at fixed k 14 around the capital. GSAP tweens `{k,x,y}` and calls `zoom.transform` each tick. |
| 0–600 | The world drains: other countries cross-fade to `--land-bare`; the sea desaturates by 25%; landmarks of other countries drain to `sepia(.6) saturate(.4)` at 60% opacity |
| 350–1350 | **Paint bleed** from the capital: a noisy polar blob (64 vertices, r × (1 + 0.18·noise(θ·3, t))) grows from 0 to the bbox diagonal (`power2.inOut`) as a clip for the country's wash; 6px `--wash-edge` wet rim at 35% alpha, blur 3px, dries 250ms after full cover. Rivers and mountains are drawn above the wash from the start. |
| 900–1500 | Border gilding: 1.5px `--gilt-300` dash-offset trace + 5px `--gilt-500` 30% glow |
| 1150–1650 | Banner unrolls (centre band 0→W, rolled ends travel outward, `back.out(1.4)`); the castle drops 6px with a squash (scaleY 0.85→1, 160ms) |
| 1200 | **Landmark stamp** (only if the country holds one of the 16): the landmark, already on the map, lifts scale 1 → 1.18 → 1 over 320ms `power3.out`, base shadow widens with it, 5 ink-spatter dots puff out and fade. Countries without a landmark skip this beat; nothing replaces it. |
| 1300–1800 | Lore page: x 40→0, rotate 1.8°→−0.6°, opacity 0→1, 500ms `expo.out` (mobile: sheet 100%→0, 480ms) |
| 1600–3400 | Ink writing: per-line CSS mask sweep at ~900 chars/s, max 1.8s, 90ms line stagger; clicking the page reveals everything at once. (The author's entries are 366–551 characters, so the reveal takes about 0.4–0.6s plus stagger.) |

Reduced motion: camera jump with 250ms cross-fade, paint bleed becomes a 300ms fade, banner appears without unrolling, no landmark lift or stamp (captions fade in 120ms), text appears whole, ships and beasts are static, the intro is a 600ms fade.

---

## Tech stack
| Piece | Choice | Version (npm, 2026-12-09) | Why |
|---|---|---|---|
| Build | Vite + TypeScript (vanilla, no framework) | latest | Single canvas app; a framework adds nothing. The overlay UI is a few DOM/SVG elements. |
| Projection / paths | `d3-geo` | 3.1.2 | `geoPath(proj, ctx)` handles antimeridian clipping |
| Miller projection | `d3-geo-projection` (`geoMiller`) | 4.x | Design picks Miller (rectangular sheet) over research's Natural Earth/Equal Earth; design is binding. Crop to lat −57°…84°. |
| Pan/zoom | `d3-zoom` + `d3-selection` | 3.0.1 / 3.x | Inertia, `scaleExtent`, `translateExtent` |
| TopoJSON | `topojson-client` | 3.1.0 | Decode + `mesh` for borders/coast |
| Animation | `gsap` (core) | 3.x | Master timeline for intro and the Unfurling |
| Fonts | `@fontsource/marcellus-sc` (400), `@fontsource/im-fell-english` (400 + italic) | latest | Design-mandated. **No Cinzel, no Inter, no system font.** |
| Build-time only | `mapshaper` (CLI, devDependency) | latest | Geometry prep |

Rendering decision (research): a layered Canvas 2D renderer with SVG only for the intro coastline, banners, ships/beasts and UI overlays. Landmarks are authored as one SVG sprite and rasterised per DPR (1×/2×/3×) to offscreen canvases for the map draw, beneath the grain and paper-multiply pass so they pick up the paper texture; their hover/focus targets are 16 DOM buttons. Cache static layers (sea, land wash, rivers, mountains) to offscreen canvases; during gestures draw cached bitmaps with a transform; re-render crisp 120ms after the gesture ends with a 150ms cross-fade. DPR capped at 2. During the Unfurling only the selected country's wash layer is re-composited per frame.

Conflict resolutions:
- **Projection:** Miller (design) instead of Natural Earth (research). Needs `d3-geo-projection`; cost is small.
- **Climate source:** research put `climate` in the lore JSON. It lives in `src/data/realms.json` (hand-authored metadata), so `lore.json` holds only the author's text.
- **Country ids:** everything is keyed by **ISO-3**, the same key the author's lore file uses. `build-geo` reads NE `ADM0_A3` and normalises NE's non-ISO codes: `SDS → SSD` (South Sudan), `PSX → PSE` (Palestine); `SOL` (Somaliland) is dissolved into `SOM` and `CYN` (N. Cyprus) into `CYP` (decision 1); `KOS` and `SAH` keep NE's codes (no lore, fallback). The build must check the final NE id list against the lore file's 195 `iso3` values and fix any other mismatch in the same remap table. `i18n-iso-countries` is no longer needed.
- **Font glyph coverage:** the descriptions contain `— á à ã é è ë í ï ó Ó ā ć ł š ș ż`. IM Fell English may not cover all of these (ș, ā, ć, ł, ż are the risky ones). `lore:check` must list every character in `lore.json` that the shipped IM Fell files lack. If any are missing, add **EB Garamond** (OFL, `@fontsource/eb-garamond`) as a fallback face restricted by `unicode-range` to exactly those code points, so a system font never shows. This is the one allowed exception to the two-font rule, and only for missing glyphs.

---

## Data pipeline
All scripts live in `apps/fantasy-earth-atlas/scripts/`, run once, and their outputs are **committed** (the visitor never fetches third-party data).

1. `scripts/build-geo.mjs` (npm script `data:geo`)
   - Downloads Natural Earth GeoJSON from the `nvkelso/natural-earth-vector` GitHub repo (public domain) into a git-ignored `scripts/.cache/`:
     `ne_50m_admin_0_countries`, `ne_110m_land`, `ne_50m_rivers_lake_centerlines`, `ne_50m_lakes`, `ne_10m_populated_places_simple` (filtered), `ne_10m_geography_regions_polys` (filtered to `FEATURECLA = Range/mtn`), `ne_50m_geography_marine_polys` (label points only).
   - mapshaper: drop Antarctica, apply the ISO-3 remap and dissolves above, keep `iso3, name, continent, label_x, label_y, pop_est`, simplify, emit:
     - `public/data/countries-50m.topo.json` (target ≤ 600 KB raw, ~200 KB gz)
     - `public/data/land-110m.topo.json` (~60 KB; intro coastline + halo)
     - `public/data/rivers.json` (scalerank ≤ 6, quantized lon/lat, ≤ 250 KB)
     - `public/data/lakes.json` (≤ 120 KB)
     - `public/data/ranges.json` (mountain polygons, simplified, ≤ 150 KB)
     - `public/data/capitals.json`: one per iso3 from `adm0cap == 1`, **hand-corrected list** in `scripts/capital-overrides.json` (e.g. NLD → Amsterdam, BOL → Sucre/La Paz pick, ZAF → Pretoria), fields `{iso3, name, lon, lat, pop}` (~25 KB). **Every one of the 195 lore countries must have a capital point**, including microstates that have no 50m polygon (e.g. Tuvalu, Nauru, Vatican City), so Seek can always reach them.
   - Total shipped geometry ≤ 1.5 MB raw / ≤ 500 KB gz.
2. `scripts/build-realms.mjs` (npm script `data:realms`) emits `src/data/realms.json`: per iso3 `{name, continent, label:[lon,lat], capital, climate, climateBands?, neighbours:[iso3, iso3], landmark?}`. `climate` comes from a hand-edited `scripts/realm-meta.csv` (iso3, climate; 8 climate classes from the design). `landmark` is the landmark id if the country holds one (from `landmarks.json`). Neighbours = 2 nearest by centroid, ordered W→E. `name` here is the map label name (NE), used for labels and search aliases; the lore page title comes from `lore.json`.
3. `scripts/ingest-lore.mjs` (npm script `lore:ingest`): see next section; outputs `src/data/lore.json`.
4. Hand-authored:
   - `src/data/landmarks.json`: 16 entries `{id, name, iso3, lat, lon, caption, symbolId}`, copied exactly from the table and caption copy in 03-design.md (coordinates, names and caption lines verbatim). Giza's collision offset rule (18px south-west + ink leader line when it hits the Cairo banner) is a flag on that entry.
   - `src/assets/landmarks.svg`: 16 `<symbol>`s on a 64×64 artboard, < 40 KB total, drawn per the design's drawing system.
   - `src/data/lanes.ts` (4 ship lanes as lon/lat waypoints: N. Atlantic, Suez–Indian Ocean, Malacca–S. China Sea, Trans-Pacific), `src/data/oceans.ts` (ocean names + real names + label points, from design).

Credits (README + footer): Natural Earth (public domain); fonts Marcellus SC and IM Fell English (and EB Garamond if the fallback ships) (OFL); lore written by the author; all drawings original, landmarks drawn from photos of the real places, nothing traced.

---

## Lore pipeline (author's text only)

### The source file
- Kept private; only the normalised `src/data/lore.json` is committed.
- Format: a JSON **array of 195 objects** `{iso2, iso3, country, description}`. All four fields are strings. `iso3` is unique. `description` is one paragraph of 366–551 characters (UTF-8, with accents and em dashes). There are no fantasy names, epithets or feature fields.

### Hard rules
- **`description` is used verbatim.** The script copies it byte for byte. The only allowed transform is trimming leading/trailing whitespace. It never generates, completes, translates, summarises, re-punctuates or "fixes" text.
- No LLM calls anywhere in the repo or the build.
- **The source file is not committed.** Its path is passed on the command line (`npm run lore:ingest -- <path>`), never hard-coded.
- A map area with no entry gets the design fallback: real name + header icon + "This realm's legend has not yet been written." and the full Unfurling.

### Target schema: `src/data/lore.json`
```ts
// src/types/lore.ts
export type ISO3 = string; // ISO 3166-1 alpha-3, e.g. "NLD" (same key as the map after build-geo's remap)

export interface LoreFile {
  schemaVersion: 2;
  count: number;                       // 195
  entries: Record<ISO3, LoreEntry>;
}

export interface LoreEntry {
  title: string;        // the lore page title: the real country name = source `country`,
                        // except the 4 display overrides (decision 2)
  description: string;  // source `description`, verbatim (trimmed only)
}
```
Example:
```json
{
  "schemaVersion": 2,
  "count": 195,
  "entries": {
    "NLD": { "title": "Netherlands", "description": "<author's text, verbatim>" },
    "PRK": { "title": "North Korea", "description": "<author's text, verbatim>" }
  }
}
```
`iso2` is dropped (not needed; note that Namibia's `"NA"` must be read as a string, not a null, if anything ever parses it). No timestamp or source-file field, so re-running the script on the same input produces an identical file.

Display rules: page title = `entries[iso3].title`. No epithet line, no second "real name" line. The drop cap is the first letter of `description`, and the rest of the text follows it unchanged. "Seat of power" uses the capital name from `capitals.json`.

### `scripts/ingest-lore.mjs <input> [--out src/data/lore.json]`
- Reads the JSON array; fails (exit 1) unless every item has exactly the four string fields, `iso3` matches `/^[A-Z]{3}$/`, `iso3` values are unique, and `description` is non-empty.
- Applies the 4 title overrides from `scripts/title-overrides.json` (`COG`, `COD`, `PRK`, `KOR`); everything else uses `country` as-is.
- Writes `entries` sorted by iso3, pretty-printed, UTF-8.
- **Report** (stdout):
  - Count of entries written (expect 195).
  - Lore entries with **no map polygon** (expected: tiny island states that 50m doesn't draw; they must still have a capital point, otherwise exit 1).
  - Map polygons with **no lore entry** (expected: the decision-1 list; anything else is a remap bug to fix in `build-geo`).
  - A byte-for-byte check: for every entry, `lore.json` description === source description (trimmed). Any difference = exit 1.
- `npm run lore:check` (runs in `prebuild`): validates the committed `lore.json` against the schema (195 entries, no empty fields), checks that every iso3 has a capital point, prints the font glyph coverage gaps (see Tech stack), and fails if a game trademark appears in any tracked file.

---

## Design spec
**Binding:** [design-direction.md](design-direction.md) sections Typography, Color tokens, Texture, Mountains, Rivers, Layout, Lore page, Zoom levels, Capital banner, **Landmarks**, Sea-beasts, Motion, Mobile, Anti-generic checklist. Copy the token block below verbatim into `src/styles/tokens.css` and mirror it in `src/render/palette.ts` for canvas.

**Fonts:** Marcellus SC (display, labels, banners, UI; typed in normal case, small caps do the work, **no `text-transform: uppercase`**) + IM Fell English 400/italic (lore body, ocean names, hint, landmark captions). Nothing else, except the glyph-only fallback described in Tech stack.

**Type scale:** continent 44px / 0.42em tracking; ocean IM Fell italic 26px / 0.22em; realm 22px (sqrt(k), clamp 14–30), `--label-gilt` fill with 3px `--ink-900` stroke (on bare parchment: `--ink-800` with 2.5px `--parch-200` stroke); banner 15px (12–20); lore title 40px/1.05 (long names such as "Democratic Republic of the Congo" and "Saint Vincent and the Grenadines" wrap to two lines, never shrink below 32px); lore body IM Fell 19px/1.62, max 38em (mobile 17/1.6); landmark caption: name Marcellus SC 15px, line IM Fell italic 13px, link Marcellus SC 13px; UI 15px.

**Color tokens:**
```css
:root {
  --parch-100:#ecdcae; --parch-200:#ddc38c; --parch-300:#c9a466; --parch-400:#ad8445;
  --parch-burn:#6b4520; --parch-char:#2e1a09; --land-bare:#c39a55;
  --sea-300:#93a39c; --sea-400:#7d8f8c; --sea-500:#66787a; --sea-hatch:#3f4c4a; --shore-halo:#b8bfac;
  --wash-temperate:#6e8f2c; --wash-temperate-hi:#93ae3f;
  --wash-tropical:#3f6a27; --wash-tropical-hi:#5d8a35;
  --wash-mediterranean:#c8952f; --wash-mediterranean-hi:#ddb04c;
  --wash-steppe:#b3a23e; --wash-steppe-hi:#cdbb55;
  --wash-arid:#d6bd82; --wash-arid-hi:#e6d29e;
  --wash-boreal:#4f6a45; --wash-boreal-hi:#6a8458;
  --wash-highland:#9a7a45; --wash-highland-hi:#b8955a;
  --wash-polar:#cfd0be; --wash-polar-hi:#e6e6d8;
  --wash-edge:#2f3d12;
  --river-fill:#b9c3bd; --river-edge:#56645f; --lake-fill:#c2cbc4;
  --peak-lit:#dcb871; --peak-shade:#8a5a2b; --peak-ink:#4a2e14; --peak-snow:#f1ecdc;
  --ink-900:#24160a; --ink-800:#3a2812; --ink-700:#4b3519; --ink-600:#5e4523; --ink-500:#6f5733;
  --border-ink:rgba(58,40,18,.38);
  --gilt-100:#f6e2a0; --gilt-300:#e8c35a; --gilt-500:#c99536; --gilt-700:#8a6420; --gilt-900:#4a3312;
  --label-gilt:#f3dea6;
  --seal-red:#7a2418; /* only if sound ships */

  /* Landmarks: lit / mid / shade per material */
  --lm-stone-1: #e3cc96; --lm-stone-2: #b8955c; --lm-stone-3: #7a5a32;   /* Giza, Chichén Itzá, Machu Picchu, Great Wall */
  --lm-grey-1:  #d6d0bd; --lm-grey-2:  #a59c86; --lm-grey-3:  #6c6452;   /* Stonehenge, Angkor Wat */
  --lm-rose-1:  #e2b48c; --lm-rose-2:  #c08261; --lm-rose-3:  #85503a;   /* Petra */
  --lm-ochre-1: #d98e55; --lm-ochre-2: #b0643a; --lm-ochre-3: #7a3f22;   /* Uluru */
  --lm-rock-1:  #a89a83; --lm-rock-2:  #7d705e; --lm-rock-3:  #4f4538;   /* Matterhorn, Fuji, Kilimanjaro, moai */
  --lm-marble-1:#f4ecd6; --lm-marble-2:#dccfab; --lm-marble-3:#a8966c;   /* Taj Mahal */
  --lm-verdi-1: #a9c7b2; --lm-verdi-2: #6f9a86; --lm-verdi-3: #3f6656;   /* Statue of Liberty */
  --lm-water-1: #e4eae2; --lm-water-2: #b9c3bd; --lm-water-3: #7d8f8c;   /* falls, moat */
  --lm-leaf-1:  #93ae3f; --lm-leaf-2:  #5d8a35; --lm-leaf-3:  #3f6a27;   /* jungle, grass, acacia */
  --lm-snow:    #f1ecdc;
}
```
**Colour rules:** gilt only on capitals, roads and the selected realm. Red only on the wax seal (and the seal only exists if sound ships). No landmark tone is a saturated red.

**Textures:** procedural parchment (fBm 3 octaves + stains + 400 fibres) baked once to an offscreen canvas as the screen-space background; paper-multiply overlay at 30% + grain soft-light 12% over everything (landmarks included); burnt edge = radial vignette + feTurbulence-displaced charred SVG border (rendered per resize only) + 2 curled corners, no metal ornaments. Sea: `--sea-400` with noise patches + 512² broken horizontal hatch tile (screen space, drifts 2px/s, fades in a 10px coastal band). Shore halo: land mesh stroked 9px @85% and 18px @30% `--shore-halo`. Land wash: climate fill → multiply noise 22% → soft-light `-hi` interior highlights → 10px inner rim `--ink-700` 18% blur 4px; wash pass blurred 1.5px; borders crisp after. Coastline 1.1px `--ink-700` 80%. Borders 0.8px dashed [2,2.5] at k ≥ 1.6.

**Mountains, rivers, banners, ships:** exactly as in 03-design.md (18 glyph variants, 9px × clamp(k^0.45,1,3.2); river widths 3.2/2.2/1.4 by rank with tapered source; banner SVG with gilt gradients, rolled ends, back flaps, castle 26×18 below, anchor dot + leader line; ships/beasts ink line art 60–110px at k=1).

**Landmarks (replace the sigils), binding detail in 03-design.md "Landmarks":**

| # | Landmark | ISO3 | Lat, Lon | Material |
|---|---|---|---|---|
| 1 | Statue of Liberty | USA | 40.6892, −74.0445 | verdi, stone |
| 2 | Chichén Itzá (El Castillo) | MEX | 20.6829, −88.5686 | stone |
| 3 | Machu Picchu | PER | −13.1631, −72.5450 | leaf, stone |
| 4 | Iguazu Falls | ARG | −25.6953, −54.4367 | water, leaf |
| 5 | Moai of Ahu Tongariki | CHL | −27.1258, −109.2767 | rock, leaf |
| 6 | Stonehenge | GBR | 51.1789, −1.8262 | grey, leaf |
| 7 | Matterhorn | CHE | 45.9763, 7.6586 | rock, snow |
| 8 | Pyramids of Giza | EGY | 29.9792, 31.1342 | stone |
| 9 | Petra (Al-Khazneh) | JOR | 30.3216, 35.4513 | rose |
| 10 | Kilimanjaro | TZA | −3.0674, 37.3556 | rock, snow, leaf |
| 11 | Victoria Falls | ZMB | −17.9243, 25.8572 | water, rock |
| 12 | Taj Mahal | IND | 27.1751, 78.0421 | marble |
| 13 | Great Wall (Jinshanling) | CHN | 40.6764, 117.2450 | stone, leaf |
| 14 | Angkor Wat | KHM | 13.4125, 103.8670 | grey, water |
| 15 | Mount Fuji | JPN | 35.3606, 138.7274 | rock, snow |
| 16 | Uluru | AUS | −25.3444, 131.0369 | ochre |

- **Drawing system:** 64×64 artboard, base line y = 56, art ≤ 56w × 50h (wide subjects ≤ 34h); light from the upper left; three flat tones per material, no gradients except a soft vertical fade on water/spray; 1.6px `--ink-800` outer outline with round joins, 0.9px `--ink-700` interior detail, 2.5px `--parch-100` 70% halo under the outline; deckled ground patch + cast-shadow ellipse (70% width, `--ink-900` 22%, blur 1.5px, offset 3px/2px). Silhouette notes per landmark in 03-design.md are binding (e.g. Kilimanjaro width ≥ 2.2 × height; Matterhorn hooked to the left; Fuji concave cone with jagged snow line). Draw from several photos of the real place; never trace a photo, stock icon or game art.
- **Sizes:** Z0 30px (all 16; labels yield to landmarks), Z1 40px (hidden only on collision with a banner, except Giza), Z2 52px (interior details from here up), Unfurled 52px. Scale with clamp(k^0.35). Mobile 24/34/44px, Z0 shows only Liberty, Machu Picchu, Moai, Stonehenge, Giza, Kilimanjaro, Fuji, Uluru; the rest from k ≥ 1.8.
- **Giza:** at Z2, if it collides with the Cairo banner, it moves 18px south-west with a 1px ink leader line to its true point.
- **Interaction:** DOM `<button aria-label="Machu Picchu, Peru">` overlay. Hover lifts 2px, shadow widens 15% and lightens to 16% (160ms `power2.out`); after 120ms the caption slip appears 10px above (deckled `--parch-100`, −2° tilt, 1px `--ink-700` hairline, tail to the anchor, max 220px): name + caption line from 03-design.md, verbatim. Click/tap pins it (220ms ink drop) and adds "Read the legend of <country title>", which runs the Unfurling. Esc or a click elsewhere unpins. On touch the first tap only pins.
- **Lore page header icon:** the country's landmark at 64px if it holds one, otherwise the capital castle redrawn ink-only (`--ink-700` line, `--parch-100` fill).

**Motion:** GSAP only; four easings (`cubic-bezier(.65,0,.35,1)` camera, `expo.out` paper, `power2.inOut` paint, `back.out(1.4)` banner) plus `power3.out` for the landmark stamp. Calm idle: only ships, serpent humps (6s loop), whale spout and sea-hatch drift move.

**Signature moment:** The Unfurling, timeline above. It is the #1 polish target; if time runs short, cut nice-to-haves, never this.

---

## File/structure sketch
```
apps/fantasy-earth-atlas/
  index.html
  package.json            # scripts: dev, build, preview, data:geo, data:realms, lore:ingest, lore:check (prebuild)
  vite.config.ts
  public/
    data/                 # committed outputs of build-geo (topojson/json)
    og-image.png          # social preview
  scripts/
    build-geo.mjs         # incl. ISO-3 remap + SOL/CYN dissolve
    build-realms.mjs
    realm-meta.csv        # iso3, climate (hand-edited)
    capital-overrides.json
    ingest-lore.mjs       # takes the source path as an argument; never names it
    title-overrides.json  # COG, COD, PRK, KOR display titles
    .cache/               # git-ignored downloads
  src/
    main.ts               # boot, intro, wiring
    state.ts              # app state: view, selected iso3, pinned landmark, zoom level
    assets/ landmarks.svg # 16 <symbol>s, < 40 KB
    data/  realms.json  lore.json  landmarks.json  lanes.ts  oceans.ts
    types/ lore.ts  realm.ts  landmark.ts
    render/
      palette.ts  projection.ts  layers.ts (offscreen cache + compositor)
      parchment.ts  sea.ts  land.ts  rivers.ts  mountains.ts (glyph atlas + placement)
      landmarks.ts (sprite raster per DPR + draw + sepia drain)
      labels.ts (collision, landmarks have priority over labels)  hittest.ts (id-colour canvas)
    overlay/
      banner.ts  landmarkButtons.ts  caption.ts  ships.ts  beasts.ts  frame.ts (burnt edge)  compass.ts
    unfurl/
      timeline.ts (GSAP master)  paintBleed.ts  camera.ts
    ui/
      lorePage.ts  bottomSheet.ts  search.ts (countries + landmarks)  cartouche.ts  hint.ts
    styles/ tokens.css  base.css  lore.css
  README.md
  docs/                   # design direction + this brief
```

---

## Acceptance checklist
- [ ] Loads in < 3s on desktop broadband; the compass-rose loader is the loading state (no spinner)
- [ ] Signature moment works as specified: ink drop → glide → world drains (other landmarks go sepia) → paint bleed from the capital with a wet edge → border gilding → banner unroll + castle → landmark lift (if any) → torn page → ink writing; reverse on close; realm-to-realm travel without zooming out
- [ ] Works & looks intentional at 1440×900 and 390×844 (mobile: country in top 46%, bottom sheet, banner and landmark visible together)
- [ ] No console errors; no visitor API keys needed
- [ ] prefers-reduced-motion respected (all reductions in the design, incl. no landmark lift/stamp); basic keyboard access (Tab to Seek, Compass and the 16 landmark buttons; arrows + Enter in results; Esc closes the page or unpins a caption; focus to page title and back; 2px `--gilt-500` focus ring)
- [ ] README: hero image/GIF of the Unfurling, live link, pitch, stack, how it was built (agent pipeline), data credits (Natural Earth, fonts), note that the lore was written by the author
- [ ] Public GitHub repo + live Vercel URL
- [ ] Paint bleed runs at ~60fps on desktop; on mobile, the fallback (32 vertices, 1× DPR wash) is used if needed
- [ ] Zoom levels: Z0 continents/oceans/~25 labels + 16 landmarks; Z1 all fitting labels + borders; Z2 capital gilt banners with castles, collision-free; threshold fades 250ms
- [ ] Rivers are double-stroked grey ribbons; mountains are lit/shaded ridge glyphs back to front; sea has broken horizontal hatching + shoreline halo; land washes show noise and paper grain (no flat fills)
- [ ] Climate washes from `realms.json`; RUS, CAN, USA, CHN, BRA, AUS show soft latitude bands
- [ ] `src/data/lore.json` has 195 entries; `lore:ingest` confirms every `description` is byte-for-byte identical to the source (trimmed); spot-check 3 entries by eye on the live site
- [ ] Lore page title is the real country name (with only the 4 agreed overrides); no epithet or invented text anywhere on the page
- [ ] Every one of the 195 lore countries opens its page: by click where it has a polygon, and via Seek a realm for all (including microstates such as Monaco, Vatican City, Tuvalu, Nauru)
- [ ] Map areas without lore (decision 1) show "This realm's legend has not yet been written." and still play the full Unfurling
- [ ] Exactly 16 landmarks at their real coordinates, none in a capital; each recognisable from its silhouette alone at 30px; shared light direction, outline weight, base shadow and palette; no emoji, stock icons or traced art; sprite < 40 KB
- [ ] Landmark hover caption, click-to-pin, "Read the legend of …" link, and Seek by landmark name ("Fuji") all work; Giza's offset + leader line works at Z2 next to the Cairo banner
- [ ] 4 ships drift along lanes with bob + wake; serpent humps and whale spout animate; all static under reduced motion
- [ ] Fonts are only Marcellus SC + IM Fell English (plus the glyph-only fallback if `lore:check` found gaps); no lore character renders in a system font; labels in normal case rendered as small caps; no uppercase transforms
- [ ] Gilt only on capitals/selection (and roads if built); no game-studio names, assets or fonts; reference images are not in the repo
- [ ] Footer: "Borders are illustrative. Map data: Natural Earth." (IM Fell italic 12px, bottom-right)
- [ ] Intro is skippable by click; idle state moves only ships, beasts and sea drift
