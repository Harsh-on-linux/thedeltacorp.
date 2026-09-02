import { clamp, lerp } from './grid-math.js';

// The mark is persistent chrome; scene content still clears before grid motion.
export function brandPlacement({ grid, width, height, origin, progress, compact }) {
  const p = clamp(progress);
  const size = lerp(origin.size, compact ? 26 : 30, p);
  // Occupy the left edge of the first content cell with a 44px Home target.
  const dockX = clamp(grid.x[0] * width / 1000 + 22, 22, width - 22);
  const top = compact ? 38 : 46;
  const dockY = clamp(top + (grid.y[0] - 120) * height / 10000, top, compact ? 48 : 56);
  return {
    x: lerp(origin.x, dockX - size / 2, p),
    y: lerp(origin.y, dockY - size * 220 / 252 / 2, p),
    size,
    dockX,
    dockY,
    progress: p,
  };
}
