# Film references in the heroes

Each film-based hero nods to its film with light and camera movement. Nothing copies a film still, logo, poster or
actor. Effects follow the scroll and run backwards on the way up. Reduced motion and Lite show the still image.

| Hero | Film | What happens | Where to look |
|---|---|---|---|
| Events | *Leo* | Amber lamp, crimson sides, smoke, sparks on the beat, a packed hall, the lion, and doors opening onto snow | 0, 30, 60, 80, 100% |
| Board | *Ponniyin Selvan* | The comet omen: a pale light crosses the hall once, the oil lamps shrink, then burn higher for the tiger | 40 to 65%, 100% |
| Guide | *Alaipayuthey* | Each lit window of the departing train passes over the man on the platform and the wet paving | 45 to 75% |
| Suggestions | *Kaththi* | Water fills the main on the blueprint until it reaches the coin | 10 to 50% |
| Join | *Nanban* | The sun breaks through as the gates open and their shadow sweeps the path | 0 to 75% |
| About | *Aayirathil Oruvan* | Each bronze medallion throws its pattern on the paving ahead | 8, 24, 40, 56, 72% |
| Games | *Jailer 2* | A glint crosses the lenses, then the blast lights glass and hand | 58 to 72% |

Home has no film. Gallery is frozen.

## Events

- **Coin:** TAMIL SANGAM on the front, an original roaring lion on the back. The foil is peeled back at the top right
  over a chocolate coin, with chocolate running from the fold. It glows from the furnace and cools as you scroll.
- **Three references only:** the lion (coin and back-wall banner), crates marked COFFEE and COCOA, the snow outside.
- **Beat:** the crowd and sparks share one clock at 130 beats a minute (`src/components/gen3/art/forgeMood.ts`).
- **Left out:** smoking, tobacco, weapons, and the condensed display font, red and cyan text split and headline slam
  from the video's titles. The last three would break the site's typography.

## Speed

Median change against the previous build at 1440 x 900. The limit was 1 ms of GPU time and 3% FPS.

| Hero | GPU | FPS |
|---|---|---|
| Events | +0.57 ms | -2.0% |
| Board | +0.29 ms | -1.8% |
| Guide | +0.77 ms | +0.3% |
| Suggestions | +0.95 ms | -1.7% |
| Join | +0.02 ms | -0.7% |
| About | +0.13 ms | -0.2% |
| Games | -0.11 ms | -0.8% |

Cut to stay inside it: smaller smoke layers and a thinner crowd (68% of the first layout) on Events, two Events lights
merged into others, no floor reflection of the banner, crates, bulbs and particles, and a glow quad instead of a
point light on Suggestions.

## First visit

Heroes used to freeze while their shaders were built inside the first drawn frames. Measured with the browser's shader
cache off: Games 13.9 s, Join 8.4 s, Board 8.0 s, Events 4.7 s, Home 3.8 s. Each scene now stays undrawn, behind its
still, until its shaders are ready (`src/gl/warmScene.ts`, `useWarmup`). Those waits are gone. What is left is loading
work: pauses of up to about a second and a half, longest on Guide, which builds its station geometry on the page.

`scripts/hero-qa/freeze.mjs` lists every pause on a first visit.

## Sources

- The comet: <https://www.dailymotion.com/video/x8f3wk1>
- The pipeline protest: <https://en.wikipedia.org/wiki/Kaththi>
- The *Leo* look follows a written description of the "Naa Ready" video.
- About's shadow marking the way comes from general memory of the film. It is not confirmed.

## Tools

- `scripts/hero-qa/samples.mjs` reads canvas colours along a hero's scroll as numbers and counts brightness swings.
- `scripts/blender/events_coin.py` and `scripts/blender/lion_relief.py` rebuild the coin and the lion.
- `scripts/hero-qa/contrast.mjs` measures the Events headline against the live scene (lowest measured: 6.1:1).
