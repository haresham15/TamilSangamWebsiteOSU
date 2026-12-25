// Alaipayuthey: as the train pulls out, each lit window that passes throws its light over the
// couple and across the wet platform. The positions are the real windows of the coaches.
import { COACH } from "./layout";

const PITCH = COACH.length + 1.5;

/** x of every lit window in the train group: hero coach and the two coupled neighbours. */
export const WINDOW_X: readonly number[] = [-1, 0, 1].flatMap((c) => [...COACH.sideWindowX, 0].map((x) => x + c * PITCH)).sort((a, b) => a - b);

/** 0..1 light at world `x` from the nearest passing window, with the train moved to `trainX`. */
export function windowGlow(x: number, trainX: number) {
  let glow = 0;
  for (const w of WINDOW_X) {
    const d = (w + trainX - x) / 0.95;
    glow = Math.max(glow, Math.exp(-d * d));
  }
  return glow;
}

/** How much the passing light counts: nothing at rest, full once the train rolls. */
export const rolling = (trainX: number) => Math.min(1, Math.abs(trainX) / 0.8);
