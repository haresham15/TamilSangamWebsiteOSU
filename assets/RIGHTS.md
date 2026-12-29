# Asset Rights and Attributions

## 1. Join Hero — "The Morning Campus" (`/join`)

### Procedural PBR Textures (`public/textures/join/`)

- **Files**:
  - `limestone_diffuse.png`
  - `limestone_normal.png`
  - `limestone_roughness.png`
  - `cobblestone_diffuse.png`
  - `cobblestone_roughness.png`
- **Origin / Source**: Synthesized procedurally offline using mathematical noise functions (multi-scale value and gradient noise) via `scripts/generate-join-textures.mjs`.
- **License**: **CC0 1.0 Universal (Public Domain Dedication)**.
- **Attribution**: Created specifically for OSU Tamil Sangam. Dedicated to the public domain. Free for commercial, personal, educational, and creative reuse with zero royalties or restrictions.
- **Network Footprint**: 100% self-hosted, offline, zero third-party CDN dependencies.

### Static Poster (`public/join/join-hero-poster.webp`)

- **Origin / Source**: A still frame of the site's own `/join` WebGL scene (gates closed, ungraded), captured headless at 1600×900 and encoded to WebP (quality 80). Shown in place of the canvas for Lite, Tier C and reduced motion.
- **License / Attribution**: Same as the scene's procedural assets above; no third-party imagery.

### Cast Gate Lettering Glyphs (`src/components/join/art/optimerBoldCaps.json`)

- **Origin / Source**: Outlines for eight capitals (T, A, M, I, L, S, N, G) subset from `optimer_bold.typeface.json`, shipped with the installed three.js package (`three/examples/fonts/`). Used to extrude the "TAMIL SANGAM" bronze lettering on the `/join` gate arch. Nothing was downloaded.
- **License**: **MgOpen licence** (permissive, Bitstream Vera style). Copyright © 2004 MAGENTA Ltd. The full licence text is embedded in the JSON file's `license` field, as the licence requires for copies.
- **Attribution**: MgOpen typeface by MAGENTA Ltd. This is not CC0; it is the one third-party item in the `/join` scene.

### Ironwork Lattice Materials

- **Variant A**: High-specular wrought iron (`#1A1A1A`, metalness 0.9, roughness 0.25). Procedural PBR shader.
- **Variant B (Recommended)**: Matte painted collegiate architectural iron (`#141414`, metalness 0.35, roughness 0.42, clearcoat 0.3, clearcoatRoughness 0.4). Procedural PBR shader.
- **Brass Fixtures**: Architectural brushed brass (`#D4AF37`, metalness 1.0, roughness 0.3).

### Cultural Motifs & Typography

- **Tamil Typography**: Mukta Malar (`var(--font-tamil)`), Anek Tamil (`var(--font-display)`), rendered in accordance with classical orthographic rules (no uppercase, no split glyph clusters).

## 1b. Home and Board Hero Static Posters

- **Files**: `public/home/home-hero-poster.webp` (threshold stone and brass அ, early peel) and `public/board/board-hero-poster.webp` (Chola darbar crown view).
- **Origin / Source**: Still frames of the site's own WebGL scenes, rendered headless at 1600×900 with the page UI hidden and encoded to WebP. Shown in place of the canvas for reduced motion, Lite and Tier C.
- **License / Attribution**: Repository-authored procedural geometry, materials and lighting (`src/gl/art/`, `src/components/hero/`, `src/components/board/`). No third-party imagery, textures or models.

## 1c. Board Hero Models (`public/models/board/`)

- **Files**: `crown.glb` (Chola karanda makuta, lotus pedestal, dais), `hall.glb` (granite pillar, side-aisle wall bay), `sanctum.glb` (tiger medallion, flame aureole, lamp sconce).
- **Origin / Source**: Modelled, painted and baked by the repository's own Blender 5.3 scripts in `scripts/blender/`. Each file can be rebuilt with `blender -b --factory-startup --python scripts/blender/board_<name>.py`. No downloaded meshes, textures, scans or generated imagery.
- **License / Attribution**: Repository-authored. The seated tiger (`tiger_relief.py`) is an original drawing after the Chola tiger emblem, not a copy of a specific seal or coin. It is awaiting cultural review.

## 1d. Events Hero Assets (`public/models/events/coin.glb`, `public/events/crowd-atlas.webp`)

- **Origin / Source**: Built by `scripts/blender/events_coin.py` and `scripts/blender/events_crowd.py`. The coin's lettering comes from the site's own `public/coin-face.svg`. The lion on its reverse and on the wall banner (`public/events/lion-stencil.webp`) is an original drawing in code (`scripts/blender/lion_relief.py`), made as a nod to the film *Leo*; it copies no film logo, still or poster. The speakers, lighting towers, drums and oil lamps are built and textured in code (`src/components/gen3/art/`). The crowd is eight figures modelled from scratch; no scans, photographs or likenesses.
- **License / Attribution**: Repository-authored.

## 1e. Guide Hero Assets (`public/models/guide/window.glb`, `public/guide/figure-man.webp`, `public/guide/figure-woman.webp`)

- **Origin / Source**: Built by `scripts/blender/guide_window.py` and `scripts/blender/guide_figures.py`. Both figures are modelled from scratch and seen only as backlit silhouettes; no scans, photographs or likenesses.
- **License / Attribution**: Repository-authored.

## 1f. Home Hero Letter (`public/models/home/letter.glb`)

- **Origin / Source**: Built by `scripts/blender/home_letter.py` from the அ outline in the site's own `public/fonts/mukta-malar-tamil.json` (Mukta Malar, SIL Open Font License).
- **License / Attribution**: Model repository-authored; letterform under the font's licence.

## 1g. About Hero Models (`public/models/about/`)

- **Origin / Source**: Built by `scripts/blender/about_gateway.py` and `scripts/blender/about_medallion.py`. Ornament is generic Dravidian vocabulary already used on the page (kapota, kudu, lotus, full pot, shrine parapet); no deity figures and no copy of a specific temple.
- **License / Attribution**: Repository-authored.

## 1h. Join hero models and foliage

| File | Source | Rights |
|---|---|---|
| `public/models/join/gate.glb` | Modelled and baked in this repo by `scripts/blender/join_gate.py`. No third-party meshes or textures. | Project-owned |
| `public/join/leaf-cluster.webp` | Rendered in this repo by `scripts/blender/join_leaves.py`. | Project-owned |

## 1i. Suggestions hero models

| File | Source | Rights |
|---|---|---|
| `public/models/suggestions/desk.glb` | Modelled and baked in this repo by `scripts/blender/suggestions_desk.py`. The coin is an invented design, not a copy of any currency. | Project-owned |

## 2. Sensory Layer — Color Grading & Audio Synthesis

### Color Grade LUT (`public/luts/heritage-33.png`, `public/luts/identity-33.cube`)

- **Origin / Source**: In-house mathematical generation and DaVinci Resolve target curve (sRGB/Rec.709 display-referred warm heritage tone). Compacted from `.cube` to 1089x33 PNG strip via `scripts/cube-to-strip.mjs`.
- **License**: **CC0 1.0 Universal (Public Domain Dedication)**.
- **Attribution**: Authored specifically for OSU Tamil Sangam. Dedicated to the public domain. Neutral identity fallback synthesized procedurally via `scripts/make-identity-lut.mjs`.

### Acoustic Audio Synthesis (`src/audio/`)

- **Origin / Source**: 100% synthesized in Web Audio API code (`AudioController.ts`). Zero external audio samples, ripped files, or third-party audio assets.
- **Attribution**: Custom procedural synthesis (mechanical relay thud, Solari flap clacks, Karplus-Strong strings, shutter swells).

## 3. Games Hybrid Offline Candidate (`/games`)

Production source and exact downloaded-file hashes live in [the source manifest](../art/games-hybrid/source-manifest.json); reproduction and unfinished art gates are in [the production README](../art/games-hybrid/README.md). Download date: 2026-10-27. All delivered files are self-hosted; source maps are used offline only.

- **Anatomical hand**: MakeHuman core `base.obj`, credited in its own header to Data Collection AB, Joel Palmius and Jonas Hauquier. Source: [official core mesh](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj). License: CC0 1.0, verified from that header and [official asset license](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md); [unmodified local license text](../art/games-hybrid/licenses/MAKEHUMAN-CC0.md). Changes: cropped right hand/forearm, fixed grip deformation, subdivision, repacked UVs, original skin candidate maps. Output: `public/models/games/hand-grip.glb` and original still renders. No attribution is required by CC0; source credit is retained here.
- **Sand**: [Coast Sand 02](https://polyhaven.com/a/coast_sand_02), Rob Tuytel / Poly Haven, 1K diffuse and OpenGL normal maps. **Wall plaster**: [Rough Plaster 03](https://polyhaven.com/a/rough_plaster_03), Rob Tuytel / Poly Haven, 1K diffuse map. License: CC0 1.0 under [Poly Haven's asset license](https://polyhaven.com/license). Changes: original Blender material scaling, geometry, lighting and rendering; no website example renders used. Outputs: `public/media/games-hybrid/v1/landscape/*.webp` and `posters/*.webp`. No attribution is required by CC0; creator credits are retained here.
- **Original scene and maps**: repository-authored unbranded vehicles, wall/fountain, palm geometry, glasses poster geometry, generated skin maps and deterministic volumetric fire/smoke/dust. Source: `scripts/render-games-hybrid.py` and `scripts/games-hybrid-assets.mjs`. These are original repository contributions; no new CC0 dedication or external license claim is asserted. Blender's GPL does not impose GPL on rendered artwork; see [Blender licensing](https://www.blender.org/about/license/).
- **Beach props**: `public/models/games/props.glb` (truck, dry fountain, coconut palm), modelled in this repo by `scripts/blender/games_props.py`. Geometry only: no third-party meshes and no textures. The truck is an invented, unbranded design.
- **Posters**: original Blender renders from the same calibrated scene, including foreground where visible. Portrait images use the separate calibrated portrait camera. Legacy `j1`–`j4` images originate from repository `scripts/generate-games-stills.mjs` SVG authoring; new runtime paths replace them with these original renders.

No film frames, film posters, extracted footage, actor likenesses, copied logos or film audio were downloaded or used. Procedural skin and volume shading are explicitly art candidates; the records establish provenance, not photoreal quality or approval of the PRD's gas-simulation gate.
