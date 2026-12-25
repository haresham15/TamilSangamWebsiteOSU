# Hero upgrade: progress and evidence

Branch `feat/hero-upgrade`. All eight live heroes are done. Gallery is untouched. Concepts, copy, camera paths and scroll lengths are unchanged, apart from small reframing of the figure in Guide and the desk lamp in Suggestions.

## Shared

- **Film grade** (`src/gl/grade/sangamLook.ts`, `filmLook.ts`): ACES (AgX until 24 Dec 2026), then dense blacks, steel shadows, amber light and ivory highlights. Saturated brand colours mostly pass through. Phones get the same look through the renderer's tone mapping. Join has no grade pass and Games has its own compositor.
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

## Second pass, 24 Dec 2026: the 12-point PBR brief

| Technique | Where |
|---|---|
| ACES tone mapping | All eight, with the film grade kept on top |
| Screen-space AO | Home, Board, About, Events, Guide, Suggestions. Join and Games have no grade pass and keep baked AO |
| Planar reflection | Home (letter), Events (damp concrete), Join (damp paving) |
| Caustics | Home (damp stone), Games (shoreline) |
| Fresnel rim | Board crown, Events steel and coin, Home letter, About medallion, Suggestions brass, Games glasses |
| Light wrap (soft SSS) | Board silk, Home powder, About stucco, Join limestone, Suggestions cards |
| New soft key shadow | Guide |

Noise, normal maps, roughness, fog and bloom above 1.0 were already in place. No new dependencies. `?fx=0` turns AO, reflections, caustics, rim and wrap off for comparison.

**Cut or different from the brief**

- **Board reflection:** cost about 5% FPS after three reductions, so the painted flame streaks are back.
- **Guide reflection and caustics:** the camera never shows the platform floor.
- **Games fountain caustics:** the fountain is dry stone.
- **Extra light shafts** on Board and About: not needed in the frames.
- **`PCFSoftShadowMap`:** removed in three r186. `PCFShadowMap` is used.
- **`EffectComposer`, `Bloom`, `N8AO`, `MeshReflectorMaterial`:** they do not fit the shared canvas and custom floor shaders. The same effects live in `GradeRig` and `src/gl/art`.
- **Vertex displacement:** not added; it would fight the baked normals.

**Speed, effects off to on** (1440x900, Iris Xe). Another app was using the GPU, so single runs swing by several percent.

| Hero | FPS | GPU ms | Runs each way |
|---|---|---|---|
| Home | 50.3 to 50.8 | 10.5 to 11.4 | 1 |
| Board, reflection cut | 54.4 to 52.6 | 12.4 to 12.1 | 4 |
| About | 47.6 to 51.8 | 11.4 to 11.0 | 1 |
| Join | 60.0 to 60.0 | 8.5 to 8.8 | 1 |
| Events, trimmed | 53.4 to 52.5 | 10.3 to 9.3 | 2 |
| Guide | 59.9 to 59.5 | 10.9 to 11.4 | 1 |
| Suggestions | 57.0 to 60.0 | 5.9 to 6.2 | 1 |
| Games | 54.4 to 52.9 | 10.6 to 10.0 | 1 |

Limit: 1 ms GPU and 3% FPS. Board averages 3.3% lower, which these runs cannot separate from noise. Phone size: 60 FPS on all eight, on desktop hardware.

**Checks**

- Production build, lint (0 errors), colour gate, frame-delta check, `fallbacks.mjs` and `leak.mjs` pass.
- Unit tests: 248 pass, 2 fail. Both are time limits (`aazhamQualityAudit`, `art.test.ts` coach build) on code this pass did not change, on a slowed-down laptop. Not rerun on a cool machine.
- Guide specs: 9 of 9 (two timed out in the full run and passed alone). Games: 19 of 20, with the same known failure.
- Scrolling: Guide still compiles 0.6 to 0.8 s of shaders, as before. Join compiled about 0.9 s in one of five runs, when scrolling began before loading ended.
- Small white text on Games' sky has a median contrast of about 2.7:1, the same as before this pass.

**Modified files** (posters aside)

- `docs/heroes/hero-upgrade.md`
- `scripts/test-color-pipeline.mjs`
- `src/components/about/GopuramArtScene.tsx`
- `src/components/board/CholaCrownArt.tsx`
- `src/components/board/CorridorTreadmill.tsx`
- `src/components/board/TapestryBanners.tsx`
- `src/components/games-hero/EyeglassHandRig.tsx`
- `src/components/games-hero/GamesFocusScene.tsx`
- `src/components/games-hero/beach/BeachWorld.tsx`
- `src/components/games-hero/beach/beachWorldBuild.ts`
- `src/components/games-hero/beach/fxShaders.ts`
- `src/components/games-hero/compositor/LayeredFocusCompositor.ts`
- `src/components/gen3/art/ForgeArena.tsx`
- `src/components/gen3/art/StruckCoin.tsx`
- `src/components/gen3/art/forgeMaterials.ts`
- `src/components/guide-hero/station/art/StationSet.tsx`
- `src/components/hero/DigitalKolamHero.tsx`
- `src/components/hero/peelConveyorShader.ts`
- `src/components/hero/thresholdStone.ts`
- `src/components/join/JoinHeroCanvas.tsx`
- `src/components/join/art/ArtGate.tsx`
- `src/components/join/art/PavedApproach.tsx`
- `src/components/suggestions/BlueprintSceneGL.tsx`
- `src/config/heroCinematicFlags.ts`
- `src/engine/qualityGovernor.ts`
- `src/gl/art/Atmosphere.tsx`
- `src/gl/art/ContactShadow.tsx`
- `src/gl/art/PlanarReflectionPass.tsx`
- `src/gl/art/caustics.ts`
- `src/gl/art/heroFx.test.ts`
- `src/gl/art/planarReflection.ts`
- `src/gl/art/surface.ts`
- `src/gl/grade/GradePass.tsx`
- `src/gl/grade/gradeConfig.ts`
- `src/gl/grade/gradeShaders.ts`
- `src/gl/grade/gradeTargets.ts`
- `src/gl/grade/sangamLook.ts`

## Open

- Real phones and Safari are untested.
- The tiger relief, crown and gopuram motifs, and the coin design, need review by someone who knows the iconography.
