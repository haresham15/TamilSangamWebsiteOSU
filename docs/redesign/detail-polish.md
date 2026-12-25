# Detail polish: results (December 2026)

Branch `feat/detail-polish`, one commit per step and one per page. Measured on production builds, original (`4cde260`) against final, with `scripts/hero-qa/audit.mjs`: 20 pages, 1440 and 375 px, full and Lite (80 checks).

| Measure | Before | After | Target |
|---|---|---|---|
| Largest layout shift | 0.933 | 0.039 | 0.05 |
| Checks above 0.05 shift | 19 | 0 | 0 |
| Text under 12 px | 2,001 | 0 | 0 |
| Tap areas under 44 px | 1,250 | 0 | 0 |
| Tamil without `lang="ta"` | 503 | 0 | 0 |
| Low-contrast text | 156 | 9 (see below) | 0 |
| Sideways overflow, page errors | 0 | 0 | 0 |

Counts add up all 80 checks, so a shared header or footer item counts once per check. The nine contrast flags are loader and title letters in full-motion mode. They land on different pages each run, which points to text measured mid-fade; none appears in Lite or reduced motion.

## Speed

Scroll sweeps on one laptop, old and new alternating, nothing else running.

| Scene | Compared with | FPS | GPU time | Pairs |
|---|---|---|---|---|
| Home | original | 47.6 → 48.0 | 10.66 → 10.98 ms | 12 |
| Games props only | the commit before the props | 51.2 → 51.9 | 9.98 → 10.55 ms | 6 |

Limit: 1 ms of GPU time and 3% FPS. The first version of the props failed it (6% fewer FPS): four truck buffers were rewritten on every scroll frame. They now share one buffer, written only while a truck rocks. Draw calls went from 34 to 37 and triangles from 113k to 161k.

## Risk decisions

- **Kolam size on the left:** the outer strands may run off the left edge before the camera pulls back far. Centre and brass அ stay in frame at all six sizes tested.
- **Truck detail:** the trucks are about 90 px wide on a 1912 px frame, so the budget went to silhouette, grille, lamps and wheels, and to the palms, which are larger on screen.
- **No Poly Haven textures on the props:** the beach's procedural dust and stone materials already cover them. The file is geometry only, 161 KB against a 700 KB limit.
- **Trimmed after measuring:** palm leaflets and tyre tread were reduced, and the lamps merged into the chrome part.
- **Props load only with the scene:** Lite and reduced motion download nothing. A missing file shows the poster.

## Tests

- Typecheck and build pass. Lint: 0 errors, 141 warnings.
- Unit tests: 251 of 253. The two failures are the known time limits (`aazhamQualityAudit`, guide `art.test.ts`).
- Games hero spec: 19 of 20. `scrolling back after Skip to Arcade` failed before this work too.
- Other page specs: 14 failed in the first run. Eleven of them also fail on the original build. Two of the rest pass when run alone. The last, `Home to Events`, depends on a click that takes 7 to 12 s under the spec's software graphics on both builds, against a 10 s limit; it takes about 1 to 5 s on the real GPU.
- No WebGL memory growth over ten visits to Home and Games.
- Tab key on 19 pages at 768 px with reduced motion: no overflow or script errors.

## Found, not changed

- `/docs/constitution-2026-2027.pdf` is linked from the site (`src/data/siteConfig.ts`) but the file does not exist.
- Pillar pages say "OF 05" and "Five Pillars", but there are three pillars and two blueprints.
- Daily games are prerendered at build time with that day's puzzle, so a later visit can log a hydration mismatch.
