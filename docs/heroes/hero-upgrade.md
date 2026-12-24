# Hero upgrade: progress and evidence

Branch `feat/hero-upgrade`. Board is the pilot. The other seven heroes have not been changed.

## What changed on Board

- **Models:** crown, pedestal, pillars, walls, sconces, medallion and aureole are now Blender-built GLBs with baked relief, soot and edge wear (`scripts/blender/`, `public/models/board/`). Total 1.14 MB.
- **Colour:** AgX with a shared "Sangam look" (`src/gl/grade/sangamLook.ts`). Bloom starts at 1.0, so only light sources bloom. Only the `darbar-torch` profile uses it; the other eight profiles are still ACES.
- **Light:** strip reflections (`src/gl/art/StudioRig.tsx`) that turn slightly with the pointer. The crown has its own, stronger reflections. Hemisphere fill went from 0.8 to 0.28.
- **Motion:** the crown leans toward the pointer on a spring and hovers. It no longer spins.
- **Failure:** if a model fails to load, the static poster is shown.

Departures from the plan: the violet kicker is a pair of reflection strips, because a violet spotlight tinted the gold purple. The Fresnel rim shader was dropped for the same reason.

## Measurements

Production build, Intel Iris Xe, `scripts/hero-qa/upgrade.mjs perf`.

| Desktop 1440×900, Tier A | Before | After |
|---|---|---|
| FPS | 53.1 | 55.7 |
| p95 frame | 23.3 ms | 22.5 ms |
| GPU | 12.4 ms | 11.2 ms |
| CPU | 2.2 ms | 2.6 ms |
| Draw calls | 50 | 46 |
| Triangles | 312,836 | 218,137 |

Phone-size 390×844, Tier B, after only (no baseline was recorded): 60.0 FPS, p95 17.8 ms, 37 calls.

**Not met:** the plan's desktop target of 60 FPS with p95 ≤ 20 ms. The old scene missed it on this machine too.

## Checks

- Typecheck, unit tests, production build, frame-delta check and colour gate pass. Worst brand ΔE is 3.94, from the untouched `leo-forge` profile.
- `scripts/hero-qa/board-fallbacks.mjs`: failed model, reduced motion, Lite and 375px overflow pass.
- `scripts/hero-qa/leak.mjs`: no retained GPU resources over ten visits.
- Console: only the existing `THREE.Clock` and X4122 warnings.

## Open

- Real phones and Safari have not been tested; phone figures are desktop emulation.
- The tiger relief and crown motifs need review by someone who knows Chola iconography.
- `?cinematic=0` keeps its own models, light and reflections, but shares the new AgX grade.
