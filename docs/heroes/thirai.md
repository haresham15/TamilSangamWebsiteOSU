# Project Thirai

## Local follow-up

The first pass left the Home stone and kolam under a dark matte. The cinematic opening now exposes the powder, slab seams and sunlit bronze earlier. The court and forge have stronger separation between warm lamps and cool fill. About, Join and Guide separate bronze, sunlit foliage and rain-wet steel from their shadows. Suggestions lifts the blueprint grid and Games separates the sky and sand tones behind the coated glass. Camera and scroll tracks remain unchanged.

Home → Events now uses a native year filter form with React handling hydrated clicks. The canvas selects PCF shadows at creation and on updates. The bloom and composite shaders detect non-finite samples by their IEEE 754 exponent to preserve black fallback pixels without ANGLE warning X3577. The loader and spotlight use CSS motion preferences. Home and decorative dividers share the tier provider's server-compatible first render.

React Three Fiber still constructs a deprecated Three.js Clock. The Direct3D compiler also reports X4122 for constant folding in Three.js's PMREMGGXConvolution shader. Both warnings are left visible. The local navigation check covers script insertion, removed shadow modes, X3577 and shader errors.

The performance measurements and provisional scorecards below describe the first pass, before this additional visual tuning. Local development captures are for visual review only.

Open `tests/artifacts/qa/thirai/current.html` locally for matched 1440 × 900 views at 0%, 25% and 50% scroll. The overview is `tests/artifacts/qa/thirai/current.jpg`. All 48 linked files were present. These artifacts stay outside Git.

The follow-up passed Home → Events navigation, keyboard year selection, 375px reduced-motion Home and Events without WebGL. The Guide lab passed the window test. Applying its 9 × 9 median probe to the live opening measured seated-figure separation of 1.74 before, 3.02 after the first lighting change and 5.36 after reducing bloom and reflections. This is a scene comparison, not a text contrast measurement.

Guide initially exceeded the 10-second scroll limit. A WebGL trace found invalid program queries in the asynchronous compiler's readiness check. The station now submits its shaders while detached and joins the scene on the next frame. On a separate live probe, the 90% and 14% targets took 6.3 and 0.3 seconds, down from 23 and 12 seconds. WebGL returned no error on that repeat. These single-run results do not establish a frame-rate improvement.

All 226 unit tests passed on the final single-worker run. Earlier runs missed the station geometry and Aazham phonetic lookup timing budgets. The thresholds remain unchanged. The seven focused Chromium checks passed, including the original reversible Guide scroll test with an added check for invalid shader programs.

## Reference board

These are scene references from the [hero specifications](README.md) and live route implementations. Each row describes what must survive a material or lighting change.

| Route | Light, surfaces and composition | Story and lens |
| --- | --- | --- |
| [Home](home-hero-peel-and-flow-prd.md) | Warm raking sunlight, pale rice powder over worn, damp stone. Bronze bevels need a lit sky to reflect. | Tilted 35° threshold view. Pulli lines open into a wreath around the verse. |
| [Board](board-hero-chola-darbar-prd.md) | Amber oil pools, violet granite shadows, silk portraits and gold zari. | Chola court crane opens from corridor intimacy to crown and halo. |
| [About](about-hero-gopuram-z-scroll-prd.md) | Directional sandstone relief against plum and apricot haze. Dark cutouts separate bronze from sky. | 48° desktop and 62° mobile ascent. Keep five sacred tiers and chapter space. |
| [Join](join-hero-collegiate-gates-prd.md) | Backlit iron against pale masonry, brass, foliage and honey haze. | Nanban. 44° approach through opening gates to whiteout. |
| [Events](events-hero-leo-concert-arena-prd.md) | Cold steel trusses, orange furnace, roof smoke, crowd silhouettes and phone lights. | Leo. Approach concentrates energy on stage and performance reveal. |
| [Guide](guide-hero-v3-station-sequence-prd.md) | Monsoon exterior, glass, wet platform and sodium practicals. | Alaipayuthey. 29–36° crane leaves the window silhouettes for board and FAQ. |
| [Suggestions](suggestions-hero-kaththi-war-room-prd.md) | Dark drafting paper, ruled cyan ink and a brass glint on timber. | Kaththi. Oblique 30° view holds stadium, junction and pins in registration. |
| [Games](games-hero-hybrid-cinematic-prd.md) | Bleached sand and cool ocean behind warm skin, near-black acetate and coated glass. | Locked beach projection. Continuous grip entrance, synchronized focus and finale fade. |

[Gallery](gallery-hero-prd.md) is a historical coastal guitar concept. The public URL redirects to the Events photo archives. Keep the redirect test and exclude the dormant scene from measurements.

## Reproduction

Build with `npm run build` and serve with `npm run start -- --hostname 127.0.0.1 --port 3319`. Run `node scripts/hero-qa/thirai.mjs before` against the original build and repeat with `after` against the new build. Optional route names follow the phase. Set `VARIANT` to filter profile names by regular expression. Completed reports are skipped, so use a fresh output directory for a new experiment. Run `node scripts/hero-qa/compare.mjs` and open `tests/artifacts/qa/thirai/comparisons/index.html` locally. Keep captures out of version control.

Profiles use 1440×900, 768×1024 and 375×812 CSS pixels at DPR 1. Tablet and phone emulate touch. A and B include both grade settings. Static has one frame because it has no animated runway or grading pass. The five 3-second graded sweeps use the in-page renderer probe and Chromium script counters. Treat first draw as an upper bound on the first observed draw call, not proof that the hero is ready. Texture MB is an estimate. Geometry counts are not byte sizes. Resource transfer includes deferred assets. These are browser measurements, not physical mobile certification.

Targets are 60 FPS and p95 ≤20 ms for A, 30 FPS and p95 ≤33.3 ms for B, zero offscreen draws, CLS ≤0.1 and LCP ≤2.5 s. Investigate any median regression above 5% under matched conditions before sign-off.

## Desktop rendering costs

Windows Chromium, D3D11, 1440×900, requested A, default cinematic switches. Medians of five in-page runs after one warm-up, captured separately from the videos. Set `REMEASURE=1` to repeat this step over existing reports. The original recording measurements remain in `captureRuns`. For the last two columns, use the highest observed mean calls per frame rounded up and the highest observed per-frame triangle count as review budgets. These numbers reflect adaptive quality on this host.

| Hero | FPS before → after | p95 ms | CPU ms | GPU ms | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 59.7 → 59.0 | 18.3 → 19.2 | 1.20 → 1.19 | 7.45 → 6.60 | 24 | 258,978 |
| Board | 60.0 → 60.0 | 18.1 → 17.9 | 2.26 → 2.18 | 9.81 → 9.49 | 46 | 312,836 |
| About | 59.0 → 59.3 | 18.7 → 19.2 | 1.17 → 1.19 | 7.72 → 7.50 | 28 | 829,364 |
| Join | 60.0 → 60.0 | 18.1 → 18.1 | 2.01 → 2.03 | 8.58 → 8.88 | 65 | 356,401 |
| Events | 60.0 → 59.7 | 18.3 → 18.5 | 1.68 → 1.43 | 7.31 → 6.89 | 43 | 64,666 |
| Guide | 60.0 → 60.0 | 17.9 → 18.0 | 2.40 → 3.88 | 9.95 → 9.60 | 55 | 109,710 |
| Suggestions | 59.0 → 59.0 | 18.0 → 18.4 | 1.37 → 1.43 | 7.26 → 7.34 | 29 | 12,564 |
| Games | 57.4 → 58.7 | 20.8 → 19.9 | 2.21 → 2.28 | 9.73 → 10.25 | 27 | 113,318 |

**Limits on interpretation.** The first four enhanced runs used a preview production build. Events, Guide, Suggestions and Games were rechecked without preview diagnostics. The Games handoff correction happened after profiling. All eight reported zero draws in the 500 ms offscreen sample. Ten navigation cycles per route showed no sustained increase in the sampled GPU object counts. These checks cannot exclude all memory leaks.

The p95 medians hide outliers. Guide had a roughly nine-second stall during its first sweep, then held 60 FPS. CPU and script time rose. Home, Events and Suggestions had lower 1% lows and Games GPU time rose about 5%. The adaptive renderer, cold programs and host load complicate attribution. Retain the full individual reports for investigation. CLS exceeded 0.1 on Board, About, Join and Games. No blanket speedup or performance sign-off.

### Touch and delivery checks

On Chromium with a 375×812 touch viewport, Tier B, default grade and DPR 1, all eight five-run medians were 60 FPS to one decimal. The p95 medians were 17.9 ms for Home, Board and Join and 17.8 ms for About, Events, Guide, Suggestions and Games. The sampled 1% lows ranged from 52.6 to 54.4 FPS. Zero sampled offscreen draws. This was emulation on the same computer, with other browser checks running during part of the sweep. The original touch path stopped the clock, so a quantitative touch speedup cannot be calculated.

- Native touch moved the page on every hero. The same live pages rendered after resizing to 768×1024, 1024×768 and 1920×800. No horizontal overflow in those checks. Tier C captures cover desktop, tablet and phone. Reduced motion and disabled WebGL were checked separately at 375px.
- Deliberately losing the Guide WebGL context switched to the station still. Reloading brought live rendering back. In-place restoration was not demonstrated.
- The first desktop viewport shifted as the decorative section below the 100svh loader moved out of view when the live runway mounted. The Arcade handoff change reduced this displacement on Games. The other loader shifts remain open.
- Across the eight routes, external Next.js script tags in initial HTML totalled 586–663 KiB after individual gzip compression. About 571 KiB was shared by all eight routes. The remaining route-specific portion was 15–92 KiB. The full initial payload exceeded 170 KiB. This estimate excludes inline data and dynamic imports. Sampled desktop LCP was 276–1,488 ms. These are local loads.
- Desktop A graded comparisons include nine common stops, extra transitions, reverse frames, two recordings and magnified detail. Use the scrubber to compare equivalent progress. The first Join capture without network access exposed a missing gate. A second baseline capture with the original glyph service available supplies the visual comparison.
- The local package contains 624 graded frames across desktop A before and after and mobile B after. The 128 ungraded desktop A captures cover 0%, 25%, 50% and 75% in both directions on both builds. Mobile B has no comparable live baseline because the previous native touch clock froze.
- The full cross-product of viewport, grade and tier was not recorded. Physical phones, sustained thermal performance, exact geometry bytes and individual shader compile timings remain unverified. Board's constitution PDF request also returned 404 on the original build.

### Verification scope

The standard production build, typecheck, affected-file ESLint, 226 unit tests, 90 frame callbacks and nine Guide tests passed. Browser runs used Playwright Chromium with ANGLE D3D11. The desktop and 375px render tests covered all eight routes. A separate disabled-WebGL check exercised both Events carousel controls. Games passed static selection, keyboard skip, ordinary scrolling, reverse wheel and native touch. Preview diagnostics also confirmed identical forward and reverse poses at matched progress, visibility suspension and final fade calibration.

The broader Playwright run was not green. It included assertions for removed content, earlier membership form copy and diagnostic hooks absent from standard production. The focused reruns covered hero behavior. The remaining editorial, membership and archive assertions were outside this pass.

## Visual review and rollback boundaries

The table records a visual assessment of the sampled views. Each route has its own changes under `src/components`. Reverse only the listed Thirai changes for an individual rollback. Preserve other working-tree edits, especially in the shared providers. No camera path, scroll length, focal calibration, scan timing or copy change.

| Route and scope | Result and remaining limitation |
| --- | --- |
| Home · `hero` | Softer powder edges, worn joints, deeper bronze bevels and sky reflections. The floor still reads as broad slabs in distant shots. Skips fully transparent skirt draws. |
| Board · `board` | Warmer lamp pools and better separation of the crown and textile edges. The deepest side bays remain dark. Reuses paired sconce indices during traversal. |
| About · `about` | Extra ledges, stone weathering and skylight make the recesses easier to read. The repeated tiers remain visible. Culls passed instances while retaining nearby shadow casters. |
| Join · `join` and Join WebP | Iron hinges, masonry and the inscription read against the foliage. The former remote glyph request could leave the entire campus blank. The local font shapes the Tamil line together. Narrow views crop the outer masonry. |
| Events · `gen3/art` and `events/EventsClientView.tsx` | Cooler truss highlights, grounded sparks and soot around the stage. Rear steel remains dim. The list carousel now uses the same poster selection and controls in static mode. |
| Guide · `guide-hero/board/cellMaterial.ts`, `guide-hero/station` and Guide WebP | Less glare over the seated figure, better hinge shading and controlled rain. The first pass can still stall. |
| Suggestions · `suggestions` | Filtered minor grid and grain preserve line hierarchy at a grazing angle. The additional coin lip is small in the wide shot. Choreography checks cover the scan, pins and pipe coordinates. |
| Games · `games-hero` and `src/app/games/GamesClient.tsx` | Subtler acetate and finger highlights. Skips lens work under zero opacity. Arcade clears the still controls. Distant scenery stays intentionally soft. |

Shared changes keep the master tick active on native touch, skip WebGL probing for a saved static tier and exercise the real renderer instead of retired scene IDs. The FAQ contract assertions are shared between Vitest and Playwright so the browser runner can collect its tests.

The local comparison package includes a `thirai.patch` for each route. All eight passed `git apply --reverse --check` against the delivery tree. Each patch omits shared infrastructure. The Join patch includes only the lighting hunk from the already modified canvas file. Check again before reversing a patch after further edits. These patches and browser captures stay under ignored `tests/artifacts/qa/thirai`.

### Provisional scorecards

Subjective ratings out of ten, before → after. A single number means unchanged. Weights are 20/20/15/10/15/10/10 in column order. Scores reflect the available desktop captures, mobile spot checks and fallback behavior. Art review and physical device acceptance remain open.

| Hero | Material | Light | Depth | Geometry | Fidelity | Motion | Responsive | Weighted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 7.9 → 8.9 | 8.4 → 8.9 | 8.1 → 8.6 | 8.5 → 8.8 | 9.7 | 8.5 | 8.4 → 8.8 | 8.47 → 8.92 |
| Board | 8.4 → 9 | 8.6 → 9.1 | 8.6 → 9 | 8.6 → 9 | 9.6 | 8.8 | 8.1 → 8.7 | 8.68 → 9.06 |
| About | 7.9 → 8.6 | 8.2 → 8.7 | 8.5 → 8.9 | 8.1 → 8.7 | 9.5 | 8.3 → 8.4 | 8 → 8.4 | 8.36 → 8.77 |
| Join | 8 → 8.9 | 8 → 9 | 8 → 9 | 8.3 → 9.1 | 9.3 → 9.5 | 8.2 → 8.9 | 7.7 → 8.7 | 8.21 → 9.02 |
| Events | 7.8 → 8.5 | 8.4 → 8.9 | 8.1 → 8.6 | 8 → 8.4 | 9.4 | 8.3 → 8.4 | 8 → 8.5 | 8.29 → 8.71 |
| Guide | 8.2 → 8.8 | 8.2 → 9 | 8.5 → 8.9 | 8.6 → 8.8 | 9.6 | 8.2 | 7.9 → 8.4 | 8.46 → 8.88 |
| Suggestions | 8.2 → 8.9 | 8.5 → 8.9 | 8.5 → 8.8 | 8.2 → 8.9 | 9.7 | 8.5 | 8.3 → 8.6 | 8.57 → 8.94 |
| Games | 8.5 → 8.9 | 8.7 → 8.9 | 8.7 → 8.8 | 8.8 | 9.7 | 8 → 8.4 | 7.8 → 8.5 | 8.66 → 8.91 |
