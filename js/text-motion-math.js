import { clamp, smoothstep } from './grid-math.js';

// The same absolute scroll position produces the same letter positions in
// either direction. Every unit completes inside the scene's existing fades.
export function textUnitState({ position, scene, unit = 0, units = 1, scenes = 4, distance = .55 }) {
  const bounded = clamp(position, 0, scenes - 1);
  const rank = units > 1 ? clamp(unit / (units - 1)) : 0;
  const delay = rank * .22;
  const local = bounded - scene;
  const entering = local < 0;
  const progress = entering ? clamp((local + .35) / .2) : clamp((local - .15) / .2);
  const eased = smoothstep((progress - delay) / (1 - .22));
  const opacity = entering ? eased : 1 - eased;
  return {
    opacity,
    y: (entering ? distance * (1 - eased) : -distance * eased) || 0,
  };
}
