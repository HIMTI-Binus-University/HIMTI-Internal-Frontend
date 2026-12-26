export interface PixelArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Smallest rectangle that holds every pixel that differs between two images of
 * the same size (one array entry per pixel), or null when they are identical.
 */
export const findChangedArea = (
  before: Uint32Array,
  after: Uint32Array,
  imageWidth: number,
): PixelArea | null => {
  const imageHeight = before.length / imageWidth;
  let left = imageWidth;
  let right = -1;
  let top = -1;
  let bottom = -1;

  for (let y = 0; y < imageHeight; y++) {
    const row = y * imageWidth;
    let first = 0;
    while (first < imageWidth && before[row + first] === after[row + first]) first++;
    if (first === imageWidth) continue;

    let last = imageWidth - 1;
    while (before[row + last] === after[row + last]) last--;

    if (top === -1) top = y;
    bottom = y;
    left = Math.min(left, first);
    right = Math.max(right, last);
  }

  if (top === -1) return null;
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
};
