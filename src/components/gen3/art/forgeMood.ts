// Shared colour and timing of the Events hero's "Naa Ready" night: sodium amber from above,
// crimson from the sides, cold steel only as a faint edge (docs/heroes/film-references.md).
import * as THREE from "three";

/** Tuned under the film grade, which cools shadows: the reds sit hotter here than on screen. */
export const FORGE = {
  void: "#080506",
  fog: "#1c0807",
  amber: "#ff7b00",
  gold: "#ffd166",
  crimson: "#d90429",
  ember: "#6a040f",
  coldEdge: "#8fb8e8",
  ice: "#cfe4ff",
} as const;

/** The song's groove, about 130 beats a minute. */
export const BEATS_PER_SECOND = 130 / 60;
/** The fountains fire on every eighth beat (3.7 s): far below any flash limit. */
export const BURST_PERIOD = 8 / BEATS_PER_SECOND;

/** Scroll window over which the back doors part and the light turns from gold to ice. */
export const DOORS_FROM = 0.8;
export const doorsOpen = (p: number) => THREE.MathUtils.smootherstep(p, DOORS_FROM, 1);
/** 1 = straight from the furnace, 0 = cold gold. */
export const coinHeat = (p: number) => 1 - THREE.MathUtils.smoothstep(p, 0.04, 0.6);

/** Mains-lamp flicker between 0.85 and 1: slow drift plus a small irregular tremble. */
export function lampFlicker(t: number, seed = 0) {
  const n = Math.sin(t * 2.1 + seed) * 0.5 + Math.sin(t * 5.3 + seed * 2.7) * 0.3 + Math.sin(t * 8.9 + seed * 5.1) * 0.2;
  return 0.925 + 0.075 * n;
}

/** Climax hit, 1 → 0: set by the camera rig as the scroll passes into the last push. */
export const climax = { hit: 0 };
