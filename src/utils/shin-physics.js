// The physics Shin needs to live on a page: plain numbers in, plain numbers out, so Node can test it.

export const GRAVITY = 1900; // px/s²

/** Launch speed for a jump from here to (dx, dy), y down, that always clears the higher end; `room` is the free height overhead. */
export function leap(dx, dy, room = Infinity, gravity = GRAVITY) {
  const higher = Math.max(0, -dy), rise = higher + Math.min(130, Math.max(34, Math.abs(dx) * .3), Math.max(14, room - higher)), up = Math.sqrt(2 * rise / gravity), time = up + Math.sqrt(2 * (rise + dy) / gravity);
  return { vx: dx / time, vy: -gravity * up, time };
}

export const PACE = { swing: 33, leg: .196 }; // Degrees either side of upright, and hip-to-sole length in rig metres.
/** One leg over a stride (0–1): the planted half moves back at the speed of the ground, the other half lifts and returns. */
export function pace(phase) {
  const p = phase - Math.floor(phase), reachable = Math.sin(PACE.swing * Math.PI / 180);
  if (p < .5) return [-Math.asin(reachable * (1 - 4 * p)) * 180 / Math.PI, 0];
  const k = (t => t * t * (3 - 2 * t))((p - .5) * 2);
  return [PACE.swing * (1 - 2 * k), Math.sin(Math.PI * k) * 34];
}
