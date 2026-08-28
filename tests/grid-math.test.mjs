import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, lerp, smoothstep, interpolateGrid, progressFor } from '../js/grid-math.js';

test('clamp contains negative and overscrolled progress, including custom ranges', () => {
  assert.equal(clamp(-0.4), 0);
  assert.equal(clamp(1.8), 1);
  assert.equal(clamp(0.35), 0.35);
  assert.equal(clamp(-20, 10, 90), 10);
  assert.equal(clamp(120, 10, 90), 90);
});

test('lerp reaches both endpoints and the midpoint in either direction', () => {
  assert.equal(lerp(100, 500, 0), 100);
  assert.equal(lerp(100, 500, 1), 500);
  assert.equal(lerp(500, 100, 0.5), 300);
});

test('smoothstep eases near the endpoints and clamps out-of-range progress', () => {
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(0), 0);
  assert.equal(smoothstep(0.5), 0.5);
  assert.equal(smoothstep(1), 1);
  assert.equal(smoothstep(2), 1);
  assert.ok(smoothstep(0.1) < 0.1);
  assert.ok(smoothstep(0.9) > 0.9);
});

const hero = { x: [60, 325, 505, 585, 760, 940], y: [100, 412, 435, 572, 900] };
const work = { x: [60, 225, 400, 600, 775, 940], y: [100, 220, 460, 700, 900] };

test('grid interpolation clamps to its endpoints and returns fresh arrays', () => {
  const from = { x: [...hero.x], y: [...hero.y] };
  const to = { x: [...work.x], y: [...work.y] };
  assert.deepEqual(interpolateGrid(from, to, -0.5), hero);
  assert.deepEqual(interpolateGrid(from, to, 1.5), work);
  const midpoint = interpolateGrid(from, to, 0.5);
  assert.deepEqual(midpoint.x, [60, 275, 452.5, 592.5, 767.5, 940]);
  assert.deepEqual(midpoint.y, [100, 316, 447.5, 636, 900]);
  midpoint.x[0] = -1;
  midpoint.y[0] = -1;
  assert.deepEqual(from, hero);
  assert.deepEqual(to, work);
});

test('realistic grid transitions keep both axes ordered without crossing lines', () => {
  for (const progress of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
    const grid = interpolateGrid(hero, work, progress);
    for (const axis of [grid.x, grid.y]) {
      assert.ok(axis.every((value, index) => index === 0 || value > axis[index - 1]));
    }
  }
});

test('scroll progress reaches endpoints and clamps negative and overscrolled positions', () => {
  assert.equal(progressFor(-100, 200, 800), 0);
  assert.equal(progressFor(200, 200, 800), 0);
  assert.equal(progressFor(500, 200, 800), 0.5);
  assert.equal(progressFor(800, 200, 800), 1);
  assert.equal(progressFor(1200, 200, 800), 1);
});

test('zero-length and reversed scroll ranges resolve without dividing by zero', () => {
  assert.equal(progressFor(199, 200, 200), 0);
  assert.equal(progressFor(200, 200, 200), 1);
  assert.equal(progressFor(201, 200, 200), 1);
  assert.equal(progressFor(99, 200, 100), 0);
  assert.equal(progressFor(100, 200, 100), 1);
});
