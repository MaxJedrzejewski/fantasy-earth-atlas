# Design direction: Fantasy Earth Atlas (working title: "The Painted Atlas of Earth")

## Concept
**The real Earth as a game master's campaign map: a burnt-edged parchment sheet where every country is a painted realm. Touching one makes the cartographer's brush wake up and paint it while the rest of the world falls back to bare paper.**

Every decision comes from one material story. There is **paper** (ochre parchment, burnt edges, fibres), **wash** (watercolour climate tints soaked into the paper), **ink** (dark brown outlines, hatching, landmark outlines, sea beasts) and **gilt** (gold banners and roads, used only for capitals and the selected realm). Nothing on screen is flat UI. Even the controls are made of paper, ink or gilt.

The look comes from a private reference board of hand-painted fantasy maps (a fan-made Netherlands map was the main target): one saturated green country on plain ochre parchment, pale grey ribbon rivers with dark edges, gold roads, a gold scroll banner with a castle, and small-caps labels in pale gold with a dark stroke. The texture comes from a fan-made Italy map on the same board: painted ochre land, rows of small hand-drawn ridges, blue-grey hatched sea. All art is original. No game-studio names, logos, fonts, metal frame corners or assets, and the reference images are never shipped.

## Signature moment: "The Unfurling"
It plays when a visitor clicks or taps a country. Timings are for desktop. One GSAP master timeline drives it, and nothing else on the page animates while it runs, except the drifting ships.

| t (ms) | What happens |
|---|---|
| 0 | **Ink drop.** At the click point, a small dark-ink ring (`--ink-700`, 2px) expands from radius 0 to 28px and fades out over 380ms (`expo.out`). A soft paper-tap sound plays if sound is on. |
| 0–750 | **Camera glide.** d3-zoom transition to the country's bounding box (largest polygon only for countries like France/French Guiana or USA/Alaska), with 12% padding. On desktop it fits into the area left of the lore page (viewport width minus 460px). Easing `cubic-bezier(0.65, 0, 0.35, 1)`. Max k = 18. Microstates fit to a fixed k = 14 box around the capital. |
| 0–600 | **The world drains.** Every other country cross-fades from its climate wash to bare land parchment (`--land-bare`). The sea keeps its colour but desaturates by 25%. Ships keep sailing. |
| 350–1350 | **Paint bleed (the hero frame).** The selected country fills with its climate wash, starting at the capital and growing outward in an irregular watercolour blob: a noisy polar polygon (64 vertices, radius × (1 + 0.18·noise(θ·3, t))) whose radius grows from 0 to the bbox diagonal (`power2.inOut`). A 6px darker "wet edge" (`--wash-edge`, 35% alpha, blurred 3px) rides on the blob boundary, then dries (alpha to 0) 250ms after the blob covers the whole country. Rivers and mountains inside the country are drawn on top from the start, so the paint seems to soak around them. |
| 900–1500 | **Border gilding.** A 1.5px gold line (`--gilt-300`) traces the country outline using a canvas `setLineDash([len, len])` offset from `len` to 0. Under it sits a 5px outer glow (`--gilt-500`, 30% alpha). |
| 1150–1650 | **Banner unrolls.** The capital banner starts as two touching rolled ends at its anchor. The centre band grows from width 0 to full width and the rolled ends travel outward (`back.out(1.4)`, 500ms). The castle icon then drops 6px into place under the banner with a small squash (`scaleY 0.85 → 1`, 160ms). |
| 1200 | **Landmark stamp** (only if the country holds one of the 16 landmarks). The landmark, already on the map, lifts: scale 1 → 1.18 → 1 over 320ms (`power3.out`), its base shadow widens with it, and 5 small ink-spatter dots puff out and fade. Landmarks in every other country drain to sepia with the rest of the world (see Landmarks). |
| 1300–1800 | **Lore page.** A torn parchment page slides in from the right: `x: 40px → 0`, `rotate: 1.8deg → -0.6deg`, opacity 0 → 1, 500ms, `expo.out`. On mobile it is a bottom sheet instead (see Mobile). |
| 1600–3400 | **Writing in ink.** The title is already in place. The lore body reveals line by line, left to right, as if a quill is writing: a CSS mask gradient sweeps each line at about 900 characters per second, capped at 1.8s in total, with lines staggered 90ms apart. A faint, uneven quill-scratch sound loops while it writes. Clicking the page shows all the text at once. |

**Returning:** clicking the sea, pressing Esc or "Close" reverses the timeline. The page tears away, the banner rolls up, the camera pulls back to the previous world view, and the colour flows back into every other country (600ms, no blob, just a cross-fade). If the visitor clicks another country while one is open, the timeline cross-fades straight to the new realm without going back to the world view first. That is the "travel" feel.

### First 5 seconds (load sequence, designed, no spinner)
1. **0–0.4s.** Only the parchment sheet shows, with burnt edges and the paper grain. In the lower centre, a compass rose draws itself in ink (SVG `stroke-dashoffset`, 1.2s). This *is* the loader. If data takes longer, the compass needle swings gently (±12°, 2.4s, `sine.inOut`) until the data arrives.
2. **0.6–1.6s.** Coastlines ink in (110m land mesh drawn as an SVG path with `stroke-dashoffset`, all continents at once, `power2.inOut`, in `--ink-700` at 1.2px).
3. **1.4–2.4s.** The sea wash and hatching fade up behind the coastlines (opacity, 700ms). The pale shoreline halo appears.
4. **2.0–3.2s.** Climate washes soak in, one continent after another (stagger 120ms, each a 600ms radial reveal from the continent's centroid, the same blob technique as the Unfurling but quicker). The SVG intro coastline cross-fades into the canvas renderer.
5. **3.0–4.0s.** Mountain ridges pop in back to front (by y, 1.5s in total, each glyph rising 3px from 0 opacity). Continent names letter-space in from 0.6em to their final tracking. From 3.5s the 16 landmarks stamp in west to east (40ms stagger): each drops from scale 1.25 and 0 opacity to 1 in 220ms (`power3.out`), and its base shadow fades in 80ms later, as if set down on the paper.
6. **4.0–5.0s.** The compass rose shrinks to the corner. Ships and sea beasts begin to drift. A one-line hint appears at the bottom in IM Fell italic: *"Touch a realm to read its legend."* It fades out after the first click.

## References
- Fan-made Netherlands map (private reference, look only): **the target**. Take the saturated single-country wash on bare parchment, grey ribbon rivers with dark edges, gold roads, pale-gold small-caps labels with dark outlines, and the banner-plus-castle capital.
- Fan-made Italy map (private reference): rows of small ridge glyphs with lit and shaded faces, ochre land and blue-grey hatched sea, and the ROME banner proportions (banner height about 1.6× the cap height).
- Two regional fantasy maps (private references): climate tint change inside one region (green coast to yellow plains), dense brown ridge ranges, settlement icon scale.
- A fantasy world poster (private reference): the world-view grammar. Pale halo ring around landmasses, horizontal sea hatching, widely letter-spaced region names, a faint compass rose and drifting ship and beast sketches.
- https://en.wikipedia.org/wiki/Carta_marina — Olaus Magnus, 1539. Take the sea-beast attitudes (coiled serpents, whale-islands) for our own ink drawings, in loose line with hatched shading.
- https://www.davidrumsey.com — period cartouches, compass roses and ocean lettering. Take the italic spaced ocean names and the compass-rose construction.
- https://azgaar.github.io/Fantasy-Map-Generator/ — relief-glyph scattering, shoreline halos and curved labels, as technique reference (open source, MIT).
- https://www.redblobgames.com/maps/mapgen4/ — painterly canvas terrain and glyph placement for the "looks hand-painted, is procedural" quality.

## Typography
Two families, both OFL, self-hosted via `@fontsource`:

- **Display, map labels, banners, buttons: Marcellus SC** (Google Fonts, `@fontsource/marcellus-sc`, 400). It is a flared glyphic Roman with true small caps: capitals for initial letters, small caps for the rest. Typed in normal case ("Amsterdam"), it gives exactly the ref's "AMSTERDAM / Groningen" look. **Do not** type labels in all caps; let the small caps do the work. Don't use Cinzel, which is the default fantasy font everywhere.
- **Lore body, captions, ocean names, hint text: IM Fell English** (`@fontsource/im-fell-english`, 400 + 400 italic). These are 17th-century printing types with a rough inked edge, which feels like the cartographer's own hand.

**Scale** (1.250 major-third, desktop base 18px):

| Token | Size / leading / tracking | Use |
|---|---|---|
| `--t-continent` | Marcellus SC 44px, tracking 0.42em, `--ink-600` with a 1px parchment halo | Continents (world view only), curved along a gentle arc (per-glyph canvas placement, radius about 4× text width) |
| `--t-ocean` | IM Fell italic 26px, tracking 0.22em, `--ink-500` at 75% | Oceans and seas |
| `--t-realm` | Marcellus SC 22px (scales with sqrt(k), clamped 14–30px), tracking 0.08em | Country names on land: fill `--label-gilt`, 3px stroke `--ink-900` (`paint-order: stroke`) |
| `--t-realm-bare` | the same size, fill `--ink-800`, 2.5px stroke `--parch-200` | Country names on bare parchment (neighbours in the Unfurled state, like "Belgium" in the ref) |
| `--t-banner` | Marcellus SC 15px (zoom-scaled 12–20px), tracking 0.12em, `--ink-900` | Capital banners |
| `--t-city` | Marcellus SC 12px, tracking 0.06em, `--label-gilt` + 2px `--ink-900` stroke | Secondary cities at Z2 |
| `--t-lore-title` | Marcellus SC 40px / 1.05 | Country name in the lore page |
| `--t-lore-body` | IM Fell English 19px / 1.62, max 38em, `--ink-900` | Lore text (mobile 17px / 1.6) |
| `--t-ui` | Marcellus SC 15px, tracking 0.06em | Close, search, sound toggle |

**Special treatments**
- **Drop cap:** the first letter of the lore body is IM Fell English at 3 lines tall, with a `--wash` colour matching the country's climate and an ink outline. That ties the page to the painted land.
- Labels on the map never wrap. Long names use a smaller tracked size. For names longer than 18 characters, use `--t-realm` at 85%.
- Ocean names are set on a slight curve following the latitude, like the ref posters.

## Color tokens
```css
:root {
  /* Paper */
  --parch-100: #ecdcae;   /* lore page, light paper */
  --parch-200: #ddc38c;   /* sheet highlight */
  --parch-300: #c9a466;   /* sheet base */
  --parch-400: #ad8445;   /* mottled stains */
  --parch-burn: #6b4520;  /* burnt edge inner */
  --parch-char: #2e1a09;  /* burnt edge outer / frame */
  --land-bare: #c39a55;   /* unpainted land in Unfurled state (ref: Belgium/Germany) */

  /* Sea */
  --sea-300: #93a39c;     /* light wash, shallow / near coast */
  --sea-400: #7d8f8c;     /* base sea */
  --sea-500: #66787a;     /* deep patches (noise-modulated) */
  --sea-hatch: #3f4c4a;   /* hatch lines, drawn at 22–32% alpha */
  --shore-halo: #b8bfac;  /* pale ring around land */

  /* Climate washes (land) — base / highlight pairs */
  --wash-temperate:   #6e8f2c; --wash-temperate-hi:   #93ae3f;  /* NL green */
  --wash-tropical:    #3f6a27; --wash-tropical-hi:    #5d8a35;  /* deep emerald */
  --wash-mediterranean:#c8952f; --wash-mediterranean-hi:#ddb04c; /* Italy ochre */
  --wash-steppe:      #b3a23e; --wash-steppe-hi:      #cdbb55;  /* yellow-olive */
  --wash-arid:        #d6bd82; --wash-arid-hi:        #e6d29e;  /* pale sand */
  --wash-boreal:      #4f6a45; --wash-boreal-hi:      #6a8458;  /* dark blue-green pine */
  --wash-highland:    #9a7a45; --wash-highland-hi:    #b8955a;  /* brown upland */
  --wash-polar:       #cfd0be; --wash-polar-hi:       #e6e6d8;  /* frosted cream-grey */
  --wash-edge: #2f3d12;   /* wet-edge rim during paint bleed (35% alpha) */

  /* Water on land */
  --river-fill: #b9c3bd;
  --river-edge: #56645f;
  --lake-fill:  #c2cbc4;

  /* Mountains */
  --peak-lit:   #dcb871;
  --peak-shade: #8a5a2b;
  --peak-ink:   #4a2e14;
  --peak-snow:  #f1ecdc;

  /* Ink */
  --ink-900: #24160a;  /* strongest text, label strokes */
  --ink-800: #3a2812;
  --ink-700: #4b3519;  /* coastlines, sea beasts */
  --ink-600: #5e4523;
  --ink-500: #6f5733;  /* ocean names, hatch accents */
  --border-ink: rgba(58, 40, 18, .38); /* country borders, 0.8px, dash [2,2.5] */

  /* Gilt (capitals + selection only) */
  --gilt-100: #f6e2a0;
  --gilt-300: #e8c35a;  /* roads, selection outline */
  --gilt-500: #c99536;
  --gilt-700: #8a6420;
  --gilt-900: #4a3312;  /* banner outline */
  --label-gilt: #f3dea6; /* pale-gold label fill */
}
```
**Contrast checks.** Lore body `--ink-900` on `--parch-100` is about 13:1. `--ink-600` "Seat of power" line on `--parch-100` is about 6.8:1, and `--ink-900` caption text on the `--parch-100` slip is about 13:1. Banner text `--ink-900` on `--gilt-300` is about 9:1. Map labels rely on the dark stroke: `--label-gilt` text with a 3px `--ink-900` stroke stays readable on every wash, including `--wash-arid` and `--wash-polar`.

**Climate assignment** (as the research recommends, no raster). Each country has a `climate` field. These countries get a `climateBands` override, drawn as a linear gradient clipped to the country path, with stops given in latitude or longitude: Russia (polar → boreal → steppe), Canada (polar → boreal → temperate), USA (temperate east → steppe plains → arid SW; Alaska boreal), China (highland W → arid NW → temperate/tropical SE), Brazil (tropical → mediterranean-ochre savanna S), Australia (tropical N → arid centre → temperate SE), Argentina, Chile, Kazakhstan, India (highland N → tropical S), Mexico. Make the gradient stops soft (8–12% of the span) so they read as paint, not stripes. After the land layer is drawn, apply `filter: blur(1.5px)` to the wash-only pass so climate changes between neighbouring countries bleed slightly. Country borders are drawn after that, crisp.

## Texture, materials & 3D
No 3D. This is a flat paper object, and the depth comes from paint and light.

- **Parchment sheet:** procedural and generated once at runtime into an `OffscreenCanvas` (or baked to a 2048² WebP by a script). Mix `--parch-200`/`--parch-300` with fBm value noise at 3 octaves (scale 1/600px, gain 0.5), add large-scale stains (`--parch-400` at 0–25% alpha, noise scale 1/1400px) and 400 faint fibre strokes (1px, 20–60px long, random angle, 4% alpha). The sheet stays put; it is a screen-space CSS background and does **not** zoom.
- **Paper over paint:** after everything on the map is drawn, a full-screen overlay applies the same parchment texture in `mix-blend-mode: multiply` at 30%, plus a grain layer (`soft-light`, 12%). This is what makes the washes look soaked into the paper.
- **Burnt edges:** a fixed full-viewport overlay. Use an inset radial vignette to `--parch-burn` (35% at the edges), plus an irregular charred border: an SVG `<path>` around the viewport whose inner edge is displaced by `feTurbulence` (baseFrequency 0.018, numOctaves 3) + `feDisplacementMap` (scale 28), filled `--parch-char`, with a 10px `--parch-burn` blur rim inside. Render it once per resize, never during zoom. Add two curled torn corners (top-left, bottom-right) as small static SVG shapes with a highlight gradient, and **no metal ornaments**.
- **Sea:** a base `--sea-400` with noise-modulated `--sea-300`/`--sea-500` patches, so the sea shows lighter cloudy areas like the poster. On top go **horizontal hatching**: a 512×512 pattern tile of lines every 4px, each line broken into segments 12–90px long with 3–10px gaps and a ±0.4px vertical wobble, in `--sea-hatch` at 22–32% alpha. The hatching stays in screen space, so it does not scale with zoom, and is masked to sea only. The hatching fades out in a 10px band next to coasts, which gives the halo zone.
- **Shoreline halo:** under the land, stroke the land mesh with `--shore-halo` at 9px (screen px) and 85% alpha, then at 18px and 30% alpha. That gives the pale ring from the refs.
- **Land wash:** the climate fill, then three passes clipped to the land:
  1. Multiply noise at 22% for a blotchy wash.
  2. Lighter interior: radial `-hi` highlights at random interior points, `soft-light`, so country centres glow like the NL ref.
  3. Darker rim: stroke the coastline inside the clip at 10px, `--ink-700` at 18% alpha with a 4px blur, so the paint pools at its edge.
- **Coastline:** 1.1px `--ink-700` at 80% (screen px; divide `lineWidth` by k).
- **Country borders:** 0.8px dashed `--border-ink`, drawn only when k ≥ 1.6. In the world view, the change in wash colour already separates countries.

**Mountains (procedural ridge glyphs).**
- Generate 18 variants at startup into a glyph atlas (2× DPR). Each glyph has base width w = 1, height 0.55–0.95, and an apex offset of ±0.15.
- Each glyph:
  1. Fill the left face (base-left → apex → a point 35% along the base) with `--peak-lit`.
  2. Fill the right face with `--peak-shade`.
  3. Add a small secondary shoulder peak on 40% of the variants.
  4. Draw a 1.2px `--peak-ink` outline on the left slope and the ridge only. The right slope gets no outline, just the shade, as in the refs.
  5. Add 2–3 short hatch strokes on the shade face, parallel to the right slope.
  6. On snow variants, cap the top 22% with `--peak-snow` and a jagged lower edge.
- **Placement:** use Natural Earth `geography_regions_polys` (`Range/mtn`) and Poisson-disc sample points inside each polygon, with spacing about 0.7× the glyph width. Mark points snow-capped if they fall in the Himalaya, Karakoram, Alps, Andes above 15°S, Alaska Range, Caucasus or Pamir, or above 55° latitude. Give each point a size of 0.8–1.25×, then sort by y and draw back to front. Each glyph also gets a 40% alpha `--peak-shade` "foot" shadow ellipse under its base, which ties it into the wash.
- **LOD:** precompute tier 0 (every 4th point), tier 1 (every 2nd) and tier 2 (all). Glyph screen width = 9px × clamp(k^0.45, 1, 3.2).

**Rivers.** Use NE 50m `rivers_lake_centerlines`. Draw each river twice: first `--river-edge` at width w + 1.6px, then `--river-fill` at width w, with round caps and joins. w by scalerank: rank ≤ 2 → 3.2px, 3–4 → 2.2px, 5–6 → 1.4px (screen px, × clamp(k^0.3, 1, 2)). Taper the source end by splitting each line into 4 segments with increasing width. LOD: Z0 shows ranks ≤ 3, Z1 ≤ 5, Z2 all. Lakes use `--lake-fill` with a 1px `--river-edge` outline. The double stroke gives the ref's "grey ribbon with a dark edge" exactly.

**Gold roads** (Unfurled state only, the Amsterdam signature). For the selected country, draw gentle quadratic curves from the capital to the 2–4 largest other cities in that country (NE populated places). Each road is a 3px `--gilt-700` underlay with a 1.8px `--gilt-300` line on top. Animate the roads drawing outward from the capital with `setLineDash` (400ms, starting at t = 1400). City markers are small gilt dots, 4px with an ink ring.

## Layout & composition
The map is the whole screen. There is no header, no navbar and no hero.

```
┌─────────────────────────────────────────────────────────────┐ burnt, torn edge
│ ⟡ title cartouche                                 seal (snd) │
│                                                             │
│          N O R T H   A M E R I C A        ~serpent~         │
│      ......painted land.......      The Grey Western Deep    │
│                                                     ⛵      │
│                                                             │
│ compass                    ┌ Seek a realm ┐        legend ✕ │
└─────────────────────────────────────────────────────────────┘
```

- **Title cartouche (top-left):** a small engraved-style frame (SVG: a double-line rectangle with scrolled inward corner notches, `--ink-700` lines on a `--parch-200` fill, 2px offset shadow `--parch-burn` at 40%). It contains the app name in Marcellus SC 22px and, under it, IM Fell italic 14px: "The known world, as the old maps would have drawn it." It stays put and never zooms.
- **Sound seal (top-right):** a round wax seal, 44px, `#7a2418` with an embossed eight-point compass star (sound on) or a cracked line (sound off). Hover lifts it 1px. This is the **only** red on the page.
- **Seek a realm (bottom-centre):** a search field drawn as an ink underline, with a placeholder in IM Fell italic: "Seek a realm…". Results drop up as a small paper slip with the 5 best matches in Marcellus SC. Picking one runs the Unfurling. This is also the accessible route to microstates.
- **Compass rose (bottom-left):** after the intro it shrinks to 72px. Clicking it resets the view to the full world.
- **Projection:** `d3.geoMiller()` (d3-geo-projection), cropped to latitudes −57° to 84°, with Antarctica omitted. It is a rectangular "sheet" that fills widescreen viewports better than Natural Earth's curved outline. `translateExtent` keeps the paper edge from ever showing empty space.
- **Unfurled state (desktop ≥ 1024px):** the lore page is a fixed **440px** column on the right, 32px from the top, bottom and right edges, rotated −0.6°. The map's fit target is the remaining left area. Neighbouring countries show their names in `--t-realm-bare` (ink on parchment), and the surrounding seas show names. Rivers and mountains stay visible on neighbouring land but desaturated, `filter: saturate(.35)` on that pass.
- **Tablet (768–1023px):** the lore page is 380px wide and overlaps the map with a `--parch-char` shadow.

### Lore page
```
┌~torn top edge~~~~~~~~~~~~~~~~~~~┐
│ [landmark 64px]           Close │  ← or the ink castle if no landmark
│ Netherlands                      │  ← Marcellus SC 40, the real country name
│ ─── ink rule with a central ◆ ── │
│ T̲he sea was here first, and the │  ← drop cap in climate wash
│ folk of the marsh have been …   │
│ …                                │
│                                  │
│ Seat of power: Amsterdam         │  ← IM Fell italic 15, ink-600
│ ◂ Belgium            Germany ▸   │  ← neighbour links (Marcellus SC 14)
└~torn bottom edge~~~~~~~~~~~~~~~~┘
```
- **Paper:** `--parch-100` with its own subtle noise. Deckled top and bottom edges come from an SVG mask with a jagged polyline (amplitude 3–7px, period 9–20px, random). The left and right sides are straight with a faint 1px `--parch-400` inner line. Shadow: `0 18px 40px rgba(46,26,9,.45), 0 2px 0 rgba(46,26,9,.25)`.
- **Content** comes from the author's lore file (195 entries of `{iso2, iso3, country, description}`), joined to the map by `iso3`. **The title is the real country name** from `country`; there are no fantasy names or epithets, so the epithet line (`--t-lore-epithet`) is dropped from the page. The body is `description`, verbatim. The "Seat of power" line uses the capital from Natural Earth. **Never invent lore.** If a country has no entry, show the name, its header icon and one IM Fell italic line, "This realm's legend has not yet been written.", and still play the full painting moment.
- **Header icon:** the country's landmark at 64px if it holds one (Peru shows Machu Picchu, and so on), otherwise the capital castle icon redrawn in ink only (`--ink-700` line, `--parch-100` fill), so the slot is never empty.
- The **neighbour links** (2 nearest by centroid, ordered west to east) let people travel realm to realm without zooming out. This is the "keep clicking" hook.
- "Close" is set in Marcellus SC with an ink underline on hover. Esc also closes the page. Focus moves to the page's title when it opens and returns to the map afterwards.

### Zoom levels
k is the d3-zoom scale, where 1 fits the world to the viewport. Elements fade in and out over 250ms when they cross a threshold, so nothing pops.

| Level | k | Shows |
|---|---|---|
| **Z0 World** | 1 – 2 | Landmarks at 30px (all 16, the world view's main decoration). Continent names (curved, tracked), ocean names, sea beasts and ships, mountains tier 0, rivers rank ≤ 3, country names only where the label fits inside the country's projected bbox (about 25 countries). No banners. |
| **Z1 Realms** | 2 – 5 | All country names that fit (greedy collision, priority by area). Landmarks at 40px. Mountains tier 1, rivers rank ≤ 5, country borders. Continent names fade out. Ocean names stay. |
| **Z2 Capitals** | ≥ 5 | **Capital banners for all visible capitals** (collision-checked, priority by population; on conflict the banner shows and the country label hides). Secondary cities with pop ≥ 1M as gilt dots with `--t-city` labels. Mountains tier 2, all rivers and lakes, landmarks at 52px. |
| **Unfurled** | fit to country (≤ 18) | Z2 content for the selected country plus gold roads, the gilt border and its own banner always shown. Other countries' banners are hidden. Neighbour names in ink. |

Scale banners, landmarks and labels with clamp(k^0.35) between the per-level sizes above so they grow a little while zooming but never balloon. `scaleExtent [1, 22]`.

### Capital banner (SVG component, drawn on the overlay layer)
Build it with the text width measured first (`T`). Height `H = 22px` at base scale. Padding is 10px on each side, so the centre band width `W = T + 20`.

```svg
<!-- origin = banner centre; castle sits below -->
<g class="banner">
  <!-- back flaps (peek out behind, darker) -->
  <path d="M -W/2-4,-H/2+4 L -W/2-16,-H/2+2 L -W/2-11,0 L -W/2-16,H/2+6 L -W/2-4,H/2+4 Z" fill="var(--gilt-700)" stroke="var(--gilt-900)" stroke-width="1"/>
  <!-- mirror for right flap -->
  <!-- centre band: top edge bows up 2px, bottom bows down 1px -->
  <path d="M -W/2,-H/2 Q 0,-H/2-2 W/2,-H/2 L W/2,H/2 Q 0,H/2+1 -W/2,H/2 Z"
        fill="url(#giltBand)" stroke="var(--gilt-900)" stroke-width="1.2"/>
  <!-- rolled ends: small cylinders -->
  <ellipse cx="-W/2" cy="0" rx="4" ry="H/2+1" fill="url(#giltRoll)" stroke="var(--gilt-900)"/>
  <ellipse cx="W/2"  cy="0" rx="4" ry="H/2+1" fill="url(#giltRoll)" stroke="var(--gilt-900)"/>
  <text text-anchor="middle" dominant-baseline="central" class="t-banner">Amsterdam</text>
</g>
<!-- #giltBand: vertical gradient --gilt-100 0% → --gilt-300 45% → --gilt-500 100%
     #giltRoll: horizontal gradient --gilt-700 → --gilt-100 50% → --gilt-700 -->
```
Add a 1px inner highlight line (`--gilt-100`, 60% alpha) 2px below the top edge and a drop shadow `0 2px 2px rgba(36,22,10,.5)`. The **castle icon** sits centred 3px below the banner, 26×18px: three crenellated towers (the centre tower is taller), with `--gilt-300` lit faces, `--gilt-700` shaded faces on the right side of each tower, a 1px `--ink-900` outline and a dark doorway. One castle shape is used for every capital. The anchor dot (3px `--ink-900` ring) sits at the exact capital coordinate, and a 1px ink leader line joins it to the castle when the banner is offset by collision.

### Landmarks (replaces the per-country sigils)
Sixteen real world landmarks, each painted as an original miniature in the map's style and placed at its true coordinate. The set skips anything inside a capital, because the capital banner and castle already mark those places. It covers every inhabited continent, so the world view reads as a treasure map before anyone clicks.

| # | Landmark | Country (ISO3) | Lat, Lon | Materials | Silhouette that must read at 30px |
|---|---|---|---|---|---|
| 1 | Statue of Liberty | USA | 40.6892, −74.0445 | verdigris, stone | A robed figure on a tall stepped pedestal. Right arm raised with the torch, seven-ray crown, tablet held in the left arm. The pedestal is half the total height. |
| 2 | Chichén Itzá (El Castillo) | MEX | 20.6829, −88.5686 | stone | A nine-terrace step pyramid seen three-quarter on, with a central stair on the lit face and a square temple block on top. |
| 3 | Machu Picchu | PER | −13.1631, −72.5450 | foliage, stone | The Huayna Picchu sugarloaf peak rising behind, with 3–4 terrace lines and a few roofless stone houses on the saddle in front. The peak's hooked profile is the recognisable part. |
| 4 | Iguazu Falls | ARG (on the ARG/BRA border) | −25.6953, −54.4367 | water, foliage | A horseshoe of curtain falls (the Devil's Throat) with 5–6 vertical water ribbons, jungle tufts on the rim and a spray cloud at the base. |
| 5 | Moai of Ahu Tongariki | CHL (Rapa Nui) | −27.1258, −109.2767 | dark volcanic stone, grass | Three moai side by side on a low platform: long heads, heavy brows, long noses, deep-set eye shadow and no visible legs. The middle one is slightly taller. |
| 6 | Stonehenge | GBR | 51.1789, −1.8262 | grey stone, grass | Three trilithons (two uprights and a lintel) in a shallow arc, plus one fallen stone, on a green mound. |
| 7 | Matterhorn | CHE (on the CHE/ITA border) | 45.9763, 7.6586 | rock, snow | A single steep pyramidal horn with its peak hooked to the left (the east face as seen from Zermatt), snow on the lit north-east face and a dark shaded face on the right. |
| 8 | Pyramids of Giza | EGY | 29.9792, 31.1342 | sandstone | Three pyramids staggered in size, from the largest at the back left to the smallest at the front right, with the lit faces on the left. A tiny Sphinx profile in front is optional; leave it out below 40px. |
| 9 | Petra (Al-Khazneh) | JOR | 30.3216, 35.4513 | rose sandstone | A two-storey temple façade carved into a cliff: six columns below, a round tholos with a conical roof between two broken pediments above, and cliff rock framing both sides. |
| 10 | Kilimanjaro | TZA | −3.0674, 37.3556 | rock, snow, savanna | A broad, flat-topped volcano (Kibo) with a ragged snow cap across the summit, plus one flat-topped acacia in the foreground at the left. The width must be at least 2.2 × the height, so it never reads as a second Matterhorn. |
| 11 | Victoria Falls | ZMB (on the ZMB/ZWE border) | −17.9243, 25.8572 | water, rock | A long straight cliff lip with a wide sheet of falling water seen from the side, and a tall plume of spray rising above it (the "smoke"). The plume is the recognisable part. |
| 12 | Taj Mahal | IND | 27.1751, 78.0421 | white marble | An onion dome on a drum, two small chhatri domes at the sides, a pointed central arch (iwan) and four thin minarets at the corners of the plinth. It is symmetrical. |
| 13 | Great Wall (Jinshanling) | CHN | 40.6764, 117.2450 | stone, hills | A crenellated wall snaking over two green ridges, with two square watchtowers on the crests. It is a diagonal composition that rises from the lower left to the upper right. |
| 14 | Angkor Wat | KHM | 13.4125, 103.8670 | grey sandstone | Five lotus-bud towers in a quincunx (the tallest in the centre) over a long gallery base, mirrored faintly in a moat strip at the bottom. |
| 15 | Mount Fuji | JPN | 35.3606, 138.7274 | rock, snow | A perfectly symmetrical cone with concave sides and a snow cap whose lower edge is jagged, with a flat crater top. One small cloud bank crosses the lower slope. |
| 16 | Uluru | AUS | −25.3444, 131.0369 | ochre rock, desert | A long loaf-shaped monolith with a flat top and rounded ends, its flanks streaked by vertical erosion grooves, sitting on a pale sand strip with two spinifex tufts. |

By region: North America 2, Central America 1, South America 2, Pacific 1, Europe 2, Africa 3, Middle East 1, Asia 4, Oceania 1. Giza is the only landmark near a capital (about 12km from Cairo): at Z2, if it collides with the Cairo banner, the landmark moves 18px south-west and a 1px ink leader line joins it to its true point.

**How they are drawn (one system, so all 16 look like they came from the same brush)**
- **Grid and size.** Each landmark is hand-built as an SVG on a **64×64** artboard. The base line sits at y = 56 and the art spans at most 56 wide × 50 tall. Visual weight is equalised by eye: tall, thin subjects (Liberty, Matterhorn) use the full height, and wide ones (Uluru, Great Wall, Victoria Falls) use the full width but at most 34 tall. The anchor is the bottom centre of the base, at the real coordinate.
- **Light.** It always comes from the upper left, the same as the mountain glyphs. Left and top faces are lit, right and under faces are shaded, and 2–4 short parallel hatch lines (0.8px, `--ink-700` at 60%) sit on the shaded side only.
- **Paint.** Every material has exactly three tones (lit, mid, shade) and is painted as flat shapes. Give the fills the same paper texture as the land: draw the icons on the overlay layer **beneath** the global grain and paper multiply pass, so they pick up the paper fibre. Add no gradients except one soft vertical fade on water ribbons and spray.
- **Ink.** The outer silhouette has a 1.6px `--ink-800` outline with round joins. Interior details (columns, terrace lines, stones, faces) use 0.9px `--ink-700`. Under the outline sits a 2.5px `--parch-100` halo at 70% (paint-order stroke), so each icon lifts off any climate wash, as the map labels do.
- **Base shadow.** Every landmark sits on a small irregular ground patch in its local tone (grass, sand, rock or water) with a deckled edge. Under that sits a cast shadow: an ellipse 70% of the art's width, `--ink-900` at 22%, blurred 1.5px, offset 3px right and 2px down (away from the upper-left light).
- **Material palette** (add to `:root`; every tone is drawn from or harmonised with the existing tokens, and none of them is a saturated red):

```css
  /* Landmarks: lit / mid / shade per material */
  --lm-stone-1: #e3cc96; --lm-stone-2: #b8955c; --lm-stone-3: #7a5a32;   /* Giza, Chichén Itzá, Machu Picchu, Great Wall */
  --lm-grey-1:  #d6d0bd; --lm-grey-2:  #a59c86; --lm-grey-3:  #6c6452;   /* Stonehenge, Angkor Wat */
  --lm-rose-1:  #e2b48c; --lm-rose-2:  #c08261; --lm-rose-3:  #85503a;   /* Petra */
  --lm-ochre-1: #d98e55; --lm-ochre-2: #b0643a; --lm-ochre-3: #7a3f22;   /* Uluru: earth ochre, not the wax-seal red */
  --lm-rock-1:  #a89a83; --lm-rock-2:  #7d705e; --lm-rock-3:  #4f4538;   /* Matterhorn, Fuji, Kilimanjaro, moai */
  --lm-marble-1:#f4ecd6; --lm-marble-2:#dccfab; --lm-marble-3:#a8966c;   /* Taj Mahal */
  --lm-verdi-1: #a9c7b2; --lm-verdi-2: #6f9a86; --lm-verdi-3: #3f6656;   /* Statue of Liberty */
  --lm-water-1: #e4eae2; --lm-water-2: #b9c3bd; --lm-water-3: #7d8f8c;   /* falls, moat (= river-fill / sea-400) */
  --lm-leaf-1:  #93ae3f; --lm-leaf-2:  #5d8a35; --lm-leaf-3:  #3f6a27;   /* jungle, grass, acacia (= the washes) */
  --lm-snow:    #f1ecdc;                                                 /* = --peak-snow */
```
- **Originality.** Draw each one from several reference photos of the real place, simplified to the silhouette notes above. Never trace a photo, a stock icon or game art. Ship them as one SVG sprite (`landmarks.svg`, 16 `<symbol>`s, under 40 KB in total) and rasterise each to an offscreen canvas at 1×, 2× and 3× DPR for the map draw.

**When they appear**
| Level | Size (at base scale) | Behaviour |
|---|---|---|
| Z0 World (k 1–2) | 30px | All 16 are shown. They are the world view's main decoration, together with the ships. Country labels give way to them on collision (landmarks have priority). |
| Z1 Realms (k 2–5) | 40px | All in view. Hidden only if they collide with a capital banner (apart from Giza, see above). |
| Z2 Capitals (k ≥ 5) | 52px | All in view. Fine interior details (terrace lines, columns, crown rays) are drawn from this size up. |
| Unfurled | 52px | The selected country's landmark stays in full colour and does the stamp lift (t = 1200). Every other landmark drains to sepia (`filter: sepia(.6) saturate(.4)`, 60% opacity) together with the world. |

Sizes scale smoothly between levels with clamp(k^0.35). On mobile the thresholds shift by +0.5 like the labels, the base sizes are 24 / 34 / 44px, and at Z0 only the 8 landmarks that sit furthest apart are shown (Liberty, Machu Picchu, Moai, Stonehenge, Giza, Kilimanjaro, Fuji, Uluru). The rest appear from k ≥ 1.8.

**Hover and click**
- Landmarks are real `<button>`s in a DOM overlay positioned over the canvas (16 elements, cheap), with `aria-label="Machu Picchu, Peru"`. This gives keyboard focus and screen-reader access for free. They take hit-test priority over the country beneath them.
- **Hover (desktop):** the icon lifts 2px and its cast shadow widens 15% and lightens to 16% (160ms, `power2.out`). After 120ms a **caption slip** appears 10px above the icon: a deckled `--parch-100` slip tilted −2°, with a 1px `--ink-700` hairline and a small tail pointing at the anchor. It holds two lines: the landmark name in Marcellus SC 15px, then one IM Fell italic 13px line with the place and one plain fact (copy below). Its maximum width is 220px.
- **Click or tap:** this is a quick 220ms ink drop, not the Unfurling. The caption pins in place, and a third line appears as an ink-underlined link in Marcellus SC 13px, "Read the legend of Peru", which runs the full Unfurling for that country. Clicking anywhere else, or pressing Esc, unpins the caption. On touch, the first tap pins the caption, and the link is the only route to the lore. This stops a mis-tap from opening a whole page.
- **Seek a realm** also matches landmark names: typing "Fuji" offers "Mount Fuji (Japan)". Picking it glides the camera to k = 6 on the landmark and pins its caption.
- **Sound:** pinning a caption plays a soft paper-tap at −22 dB, if sound is on.
- **`prefers-reduced-motion`:** there is no lift and no stamp. Captions appear with a 120ms opacity fade.

**Caption copy** (factual, written for the map; it is not lore and doesn't replace the author's lore)
| Landmark | Second line |
|---|---|
| Statue of Liberty | New York Harbor, USA. A gift from France, dedicated in 1886. |
| Chichén Itzá | Yucatán, Mexico. El Castillo's four stairs and top step add up to 365. |
| Machu Picchu | Cusco region, Peru. An Inca estate built around 1450. |
| Iguazu Falls | Argentina and Brazil. About 275 drops along nearly 3 km of cliff. |
| Moai of Ahu Tongariki | Rapa Nui, Chile. Fifteen moai stand on this one platform. |
| Stonehenge | Wiltshire, England. Raised in stages from about 3000 BC. |
| Matterhorn | Switzerland and Italy. 4,478 m, first climbed in 1865. |
| Pyramids of Giza | Giza, Egypt. The Great Pyramid was finished around 2560 BC. |
| Petra | Ma'an, Jordan. The Treasury was carved into the cliff 2,000 years ago. |
| Kilimanjaro | Tanzania. 5,895 m, the highest mountain in Africa. |
| Victoria Falls | Zambia and Zimbabwe. Locally Mosi-oa-Tunya, "the smoke that thunders". |
| Taj Mahal | Agra, India. A marble tomb completed around 1653. |
| Great Wall | Jinshanling, China. This stretch was rebuilt under the Ming in the 1570s. |
| Angkor Wat | Siem Reap, Cambodia. Built in the early 12th century. |
| Mount Fuji | Honshu, Japan. 3,776 m, last erupted in 1707. |
| Uluru | Northern Territory, Australia. Sacred to the Aṉangu, 348 m above the plain. |

The data lives in `data/landmarks.json`: `{id, name, iso3, lat, lon, caption, symbolId}`.

### Sea-beasts & ships
- **Ink drawings, hand-built SVG:** 2 ships (a cog with a square sail, and a three-masted carrack), 3 beasts (a coiled sea serpent with 3 humps breaking the water, a whale spouting, and a kraken arm curling out of a whirl), plus a small whirlpool spiral. All are line art in `--ink-700` at 80%, with `--sea-500` hatch shading and a `--shore-halo` water line at the waterline. They are 60–110px at k = 1 and scale with k^0.3.
- **Motion:** about 6 ships follow hand-authored lanes (see research) at 6–10px per second in screen space. They bob (±1.5px, period 3.2s) and turn to face their heading with eased rotation. Each leaves a faint 3-stroke wake. Beasts stay in fixed open-ocean spots. The serpent's humps slowly rise and sink (a 6s loop, morphing the y of the 3 hump paths), and the kraken arm curls once every 12s. Only 3 beasts in total: restraint.
- **Ocean names** (original): North Atlantic = "The Grey Western Deep", South Atlantic = "The Long Southern Water", North Pacific = "The Sea of Quiet Giants", South Pacific = "The Endless Blue", Indian Ocean = "The Monsoon Sea", Arctic = "The White Silence", Southern Ocean = "The Howling Reach", Mediterranean = "The Middle Sea", Caribbean = "The Sea of Wreckers", Baltic = "The Amber Sea". Show the real name in a 13px IM Fell italic line below each one, so geography fans can still orient themselves.

## Motion
- **Library:** GSAP 3 (core; its plugins are free now) for every choreographed timeline. d3-zoom handles camera transitions, with the zoom interpolation driven by GSAP so it can share the master timeline (tween a `{k, x, y}` object and call `zoom.transform` on each tick). No Lenis (nothing scrolls) and no Framer Motion.
- **Easing vocabulary:** only these four.
  - `--ease-glide: cubic-bezier(0.65, 0, 0.35, 1)` for the camera.
  - `expo.out` for paper arriving.
  - `power2.inOut` for paint.
  - `back.out(1.4)` for the banner only.
- **Durations:** micro 160–220ms, state 400–600ms, signature 1.8s in total before reading starts.
- **Calm idle:** after the intro, the only things that move are ships, the serpent, the kraken arm, and a very slow sea shimmer (the hatch pattern offset drifts 2px per second horizontally). No looping UI animations.
- **Rendering while moving:** during zoom and pan gestures, draw cached layer bitmaps with a CSS or canvas transform. Re-render crisp layers 120ms after the gesture ends, with a 150ms cross-fade from the cached to the crisp bitmap so the "sharpening" isn't visible. During the Unfurling, only the selected country's wash layer is re-composited each frame.
- **`prefers-reduced-motion`:**
  - The camera jumps, using a 250ms opacity cross-fade instead of the glide.
  - The paint bleed becomes a 300ms fade.
  - The banner appears without unrolling.
  - Lore text appears whole.
  - Ships and beasts are static.
  - The intro becomes a 600ms fade from compass to finished map.

## Micro-interactions & sound
- **Cursor:** custom, a small inked compass needle (an SVG cursor, 20px) over the map. Over a country it changes to a quill nib.
- **Hover (desktop):**
  - The hovered country's wash brightens: its `-hi` overlay rises to 45% in 160ms.
  - Its outline gets a 1px `--gilt-300` line at 70%.
  - A small paper slip label follows the cursor 14px below-right: country name in Marcellus SC 14px on `--parch-100`, deckled, with a 1px `--ink-700` hairline and a 3° tilt.
  - No other hover effects anywhere.
- **Click on the sea in the world view:** a small concentric ink ripple (two rings) as feedback. Nothing else happens.
- **Hit-testing:** use an offscreen id-colour canvas, as the research suggests. Microstates get a 14px hit radius around their capital at Z1 and above.
- **Loading inside the app:** lore JSON and 50m geometry load lazily after the 110m intro. While they load, the compass needle keeps swinging. There are no spinners anywhere.
- **Keyboard:** Tab reaches Seek, Compass and Seal. In the search results, arrows and Enter work. Esc closes the lore page. Focus rings are a 2px `--gilt-500` outline with 2px offset.
- **Sound (off by default; the wax seal toggles it; CC0 sources only):**
  - Ambient: soft waves and distant gulls at −28 dB, looped with a crossfade.
  - Unfurl: parchment rustle.
  - Banner: a short leathery flap.
  - Writing: quill scratch (looped, random playback rate 0.95–1.05).
  - Close: a page tear.
  - The sound state is stored in `localStorage`.

## Mobile (390×844)
- The map stays full-bleed. The burnt-edge frame is thinner (16px charred band). Pinch to zoom and drag to pan. Taps, not hovers, select countries.
- The intro is shortened to 3.2s: continents soak in together, with no per-continent stagger.
- **Unfurled:**
  - The camera fits the country into the **top 46%** of the screen.
  - The lore page becomes a **bottom sheet**: `--parch-100` with a deckled top edge and 58vh tall. It drags up to 90vh, and dragging down below 30vh closes it.
  - The banner and the country's landmark (if it has one) sit on the visible map above the sheet.
  - The sheet slides up 100% → 0 with `expo.out` (480ms). The ink-writing reveal stays.
- Labels use the zoom thresholds shifted by +0.5 so the map doesn't get cluttered. Only 3 ships and 2 beasts. Ocean names hide below k = 1.5 except the 3 big oceans.
- The cartouche collapses to the app name only (16px). Seek sits at the bottom as a 48px-tall ink-underlined field. The seal is 40px. Every touch target is at least 44px.
- The Unfurling must still be the hero on mobile: test that the paint bleed runs at 60fps on a mid-range phone. If it doesn't, drop the blob vertex count to 32 and render the wash layer at 1× DPR.

## Anti-generic checklist (project-specific)
- [ ] No Cinzel, no Inter, no system font anywhere, buttons included. Only Marcellus SC and IM Fell English.
- [ ] Labels are typed in normal case and rendered in small caps. No CSS `text-transform: uppercase` on labels.
- [ ] No flat colours on land or sea: every fill has noise, grain and paper multiply.
- [ ] Sea has horizontal broken hatching and a pale shoreline halo. Coastlines are not just a stroke on blue.
- [ ] Rivers are double-stroked grey ribbons, not single blue lines.
- [ ] Mountains are lit and shaded ridge glyphs drawn back to front. No triangle emoji, no hillshade raster, no plain brown fill.
- [ ] Capital banners are gilt scrolls with rolled ends and a castle. No pin markers, no Leaflet-style popups.
- [ ] Lore lives on a torn paper page with a drop cap. No modal card, no rounded `border-radius: 12px` box, no grey drop shadow.
- [ ] Gilt (gold) appears only on capitals, roads and the selected realm. Red appears only on the wax seal.
- [ ] No game-studio names, logos, fonts or metal corner ornaments. Nothing traced from the references.
- [ ] No navbar, no centred hero, no buttons with arrows, no emoji. Every icon is a custom ink SVG.
- [ ] The loader is the compass rose drawing itself, never a spinner. The intro is skippable by clicking.
- [ ] The Unfurling plays the paint bleed from the capital, not a plain fade or a fill-colour swap.
- [ ] Missing lore still gets the full painting moment, with no blank or "404" states.
- [ ] Exactly 16 landmarks, none in a capital, each recognisable as the real place from its silhouette alone at 30px. All share one light direction (upper left), outline weight, base shadow and material palette. No emoji, no stock icons, nothing traced.
- [ ] The lore page title is the real country name, and no invented epithet appears.
- [ ] At 390px the bottom sheet, banner and (where present) landmark are all visible together after a tap.
- [ ] `prefers-reduced-motion` is fully honoured, and the sound starts muted.
- [ ] Footer note in IM Fell italic 12px at the bottom-right corner: "Borders are illustrative. Map data: Natural Earth."
