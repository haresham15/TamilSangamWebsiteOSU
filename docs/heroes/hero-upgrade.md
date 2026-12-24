# Hero upgrade: progress and evidence

Branch `feat/hero-upgrade`. All eight live heroes are done. Gallery is untouched. Concepts, copy, camera paths and scroll lengths are unchanged, apart from small reframing of the figure in Guide and the desk lamp in Suggestions.

## Shared

- **Film grade** (`src/gl/grade/sangamLook.ts`, `filmLook.ts`): AgX, then dense blacks, steel shadows, amber light and ivory highlights. Saturated brand colours mostly pass through. Phones get the same look through the renderer's tone mapping. Join has no grade pass and Games has its own compositor.
- **Bloom** starts at 1.0, so only light sources glow. Grain is 2%.
- **Reflections** (`src/gl/art/StudioRig.tsx`): light strips that shift slightly with the pointer.
- **Models** (`scripts/blender/`, `src/gl/art/heroAsset.ts`): one Blender script per GLB, Draco + WebP. A failed model shows the static hero. Sources are in `assets/RIGHTS.md`.

## By hero

| Hero | What changed | New models |
|---|---|---|
| Board | Crown, pedestal, pillars, sconces and medallion with baked relief and wear | 1.14 MB |
| Events | Minted coin, relit stage and steel | 352 KB |
| Guide | Modelled figures and riveted coach window | 131 KB, plus figures |
| Home | Hammered brass letter, tooled stone, slashes of dawn light | 151 KB |
| About | Carved gateways, cast medallion, lamp-lit tower, dusk cloud | 684 KB |
| Join | Forged gate, tooled limestone, leaf canopies, sunrise finale | 379 KB |
| Suggestions | Brass drafting lamp, layered card stadium, desk tools | 268 KB |
| Games | Golden-hour sky, long shadows, tyre tracks, new fire colour | none |

Games keeps its code-built glasses and its existing hand model. The trucks and the fountain are still simple shapes.

## Mid-scroll freezes fixed

- **Guide:** the board's lights appeared at 48% scroll. That changed the light count, so every shader compiled again: about 11 s of blocking on first scroll. The lights now stay in the scene at zero. About 0.7 s remains.
- **Games:** the hand and glasses compiled when they entered, and again when the blast light switched on: about 4 s. They now compile during loading. Under 0.1 s remains.
- `scripts/hero-qa/stalls.mjs` lists shaders that compile while scrolling. The other six heroes have 80 ms or less.

## Speed

Production build, Intel Iris Xe, `scripts/hero-qa/upgrade.mjs perf`. **Other apps were using most of the GPU during the desktop runs**, so these are pessimistic and not comparable with older numbers.

| Desktop 1440×900, Tier A | FPS | p95 | GPU | Calls | Triangles |
|---|---|---|---|---|---|
| Home | 45.4 | 44.5 ms | 10.1 ms | 24 | 208k |
| Board | 48.7 | 28.4 ms | 13.8 ms | 46 | 218k |
| About | 47.2 | 36.0 ms | 11.9 ms | 35 | 306k |
| Join | 56.9 | 22.2 ms | 10.1 ms | 86 | 273k |
| Events | 54.0 | 34.7 ms | 9.3 ms | 39 | 62k |
| Guide | 56.9 | 23.5 ms | 10.4 ms | 58 | 115k |
| Suggestions | 53.5 | 31.6 ms | 8.1 ms | 32 | 15k |
| Games | 50.6 | 28.6 ms | 10.6 ms | 34 | 113k |

Phone size (390×844, Tier B, desktop hardware): all eight run at 60 FPS, p95 18.1–18.9 ms.

**Target not met:** 60 FPS with p95 ≤ 20 ms on desktop. On a quiet GPU Board reached 55.7 FPS, against 53.1 before the upgrade. The other seven have no quiet-GPU or before-upgrade figure. The film grade itself costs about 0.7 ms.

## Checks

- Typecheck, lint, production build, 244 unit tests, frame-delta check and colour gate pass.
- `fallbacks.mjs`: Lite, reduced motion, failed model and 375px overflow pass for all eight.
- `leak.mjs`: no retained GPU resources after ten visits to each hero.
- Browser specs: Guide 9 of 9, Games 19 of 20. The failure, `scrolling back after Skip to Arcade`, expects the arcade within 150 px of the top and gets 176 px. This branch changed no layout file on that page.
- Run the Games specs against a dev server at `localhost`: production has no diagnostics, and Next blocks `127.0.0.1`.
- Console: only the known `THREE.Clock` and X4122 warnings, plus one unexplained `GL_INVALID_VALUE: Program object expected` in a single Join phone capture.

## Open

- Real phones and Safari are untested.
- The tiger relief, crown and gopuram motifs, and the coin design, need review by someone who knows the iconography.
