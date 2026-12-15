// Shape of the winding road. The road repeats every WAVE pixels; each repeat
// is one cubic curve with control points at its thirds, so x grows linearly
// with the curve parameter and the height at any x can be computed exactly.
export const WAVE = 600;
export const CANVAS_HEIGHT = 600;
export const MID = CANVAS_HEIGHT / 2;
const BEND = 400; // how far the control points pull away from the middle line

export const FIRST_X = 180;
export const SPACING = 220;

export function roadPath(width) {
  const parts = [`M 0 ${MID}`];
  for (let x = 0; x < width + WAVE; x += WAVE) {
    parts.push(`C ${x + WAVE / 3} ${MID - BEND}, ${x + (2 * WAVE) / 3} ${MID + BEND}, ${x + WAVE} ${MID}`);
  }
  return parts.join(" ");
}

export function roadY(x) {
  const t = (x % WAVE) / WAVE;
  return MID - 3 * BEND * t * (1 - t) * (1 - 2 * t);
}

export const canvasWidth = (count) => Math.max(960, FIRST_X * 2 + Math.max(0, count - 1) * SPACING);

export function milestonePosition(index) {
  const x = FIRST_X + index * SPACING;
  return { x, y: roadY(x) };
}
