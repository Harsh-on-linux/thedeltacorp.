import { clamp, smoothstep } from './grid-math.js';

// A quiet interval separates the outgoing scene from the incoming scene.
export function sceneState(position, count = 4) {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError('Scene count must be a positive integer.');
  }

  const bounded = clamp(position, 0, count - 1);
  const from = Math.floor(bounded);
  const to = Math.min(from + 1, count - 1);
  const fraction = bounded - from;
  const opacities = Array(count).fill(0);

  if (from === to) {
    opacities[from] = 1;
    return { from, to, gridProgress: 1, active: from, opacities };
  }

  opacities[from] = 1 - smoothstep((fraction - .15) / (.38 - .15));
  opacities[to] = smoothstep((fraction - .62) / (.85 - .62));

  return {
    from,
    to,
    gridProgress: smoothstep((fraction - .22) / (.78 - .22)),
    active: fraction < .5 ? from : to,
    opacities,
  };
}

export function interpolatePoints(from, to, progress) {
  if (from.length !== to.length) {
    throw new RangeError('Point arrays must have matching lengths.');
  }
  const p = clamp(progress);
  return from.map((value, index) => value + (to[index] - value) * p);
}
