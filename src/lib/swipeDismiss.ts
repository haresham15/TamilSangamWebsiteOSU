/** Flick speed that closes a sheet, in px per second (0.11 px per ms). */
const FLICK = 110;

/** Decides whether a downward drag closes the sheet: a quick flick, or a long slow pull. */
export function shouldDismiss(offsetY: number, velocityY: number) {
  // The 24px floor keeps a tap that drifts a little from closing anything.
  return (offsetY > 24 && velocityY > FLICK) || (offsetY > 160 && velocityY >= 0);
}
