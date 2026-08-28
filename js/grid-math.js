// Pure geometry helpers shared by the scroll renderer and its tests.
export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(start, end, progress) {
  return start + (end - start) * progress;
}

export function smoothstep(progress) {
  const p = clamp(progress);
  return p * p * (3 - 2 * p);
}

export function interpolateGrid(from, to, progress) {
  const p = clamp(progress);
  return {
    x: from.x.map((value, index) => lerp(value, to.x[index], p)),
    y: from.y.map((value, index) => lerp(value, to.y[index], p)),
  };
}

export function progressFor(scrollY, start, end) {
  if (end <= start) return scrollY >= end ? 1 : 0;
  return clamp((scrollY - start) / (end - start));
}
