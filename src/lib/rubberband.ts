/**
 * iOS-style overscroll resistance curve: grows responsively near zero and
 * asymptotically approaches `dimension` so pulling feels weighted and bounded.
 */
export function rubberband(distance: number, dimension: number, constant = 0.55): number {
  if (dimension <= 0 || distance === 0) return 0;
  const absDistance = Math.abs(distance);
  return Math.sign(distance) * (1 - 1 / ((absDistance * constant) / dimension + 1)) * dimension;
}

/**
 * Converts wheel deltaY into approximate CSS pixels across DOM_DELTA modes.
 */
export function normalizeWheelDeltaY(
  deltaY: number,
  deltaMode: number,
  viewportHeight: number
): number {
  if (deltaMode === 1) return deltaY * 16;
  if (deltaMode === 2) return deltaY * viewportHeight;
  return deltaY;
}
