import test from 'node:test';
import assert from 'node:assert/strict';
import { brandPlacement } from '../js/brand-math.js';
import { interpolateGrid } from '../js/grid-math.js';
import { desktopGrids, mobileGrids } from '../js/grid.js';

const origin = { x: 388, y: 365, size: 62 };
const defaults = { grid: desktopGrids[0], width: 1440, height: 900, origin, compact: false };
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} should equal ${expected}`);

test('the traveling mark starts exactly at the hero and settles centered on the Home target', () => {
  const start = brandPlacement({ ...defaults, progress: 0 });
  assert.equal(start.x, origin.x);
  assert.equal(start.y, origin.y);
  assert.equal(start.size, origin.size);
  for (const compact of [false, true]) {
    const end = brandPlacement({ ...defaults, compact, progress: 1 });
    close(end.x + end.size / 2, end.dockX);
    close(end.y + end.size * 220 / 252 / 2, end.dockY);
    assert.ok(end.size <= 44, 'The mark fits its Home target');
    assert.ok(end.size < origin.size, 'The docked mark is compact');
  }
  assert.deepEqual(brandPlacement({ ...defaults, progress: -5 }), start);
  assert.deepEqual(brandPlacement({ ...defaults, progress: 5 }), brandPlacement({ ...defaults, progress: 1 }));
});

test('a docked mark follows grid changes and recalculated viewport dimensions', () => {
  const grid = { x: [70, 500, 750, 930], y: [120, 300, 600, 850] };
  const before = brandPlacement({ ...defaults, grid, progress: 1 });
  const shifted = brandPlacement({ ...defaults, grid: { ...grid, x: [100, 500, 750, 930], y: [150, 300, 600, 850] }, progress: 1 });
  close(shifted.dockX - before.dockX, 1440 * .03);
  assert.ok(shifted.dockY > before.dockY, 'The mark follows downward rule motion');
  assert.ok(shifted.dockY <= 56, 'Grid motion cannot move the mark out of the header');
  const resizeGrid = { ...grid, y: [150, 300, 600, 850] };
  const beforeResize = brandPlacement({ ...defaults, grid: resizeGrid, progress: 1 });
  const resized = brandPlacement({ ...defaults, grid: resizeGrid, width: 1920, height: 1100, progress: 1 });
  close(resized.dockX - beforeResize.dockX, (1920 - 1440) * .07);
  assert.ok(resized.dockY > beforeResize.dockY, 'The mark recalculates its vertical offset after resize');
  assert.ok(resized.dockY <= 56, 'A taller viewport still keeps the mark in the header');
  const anotherOrigin = brandPlacement({ ...defaults, grid, origin: { x: 800, y: 700, size: 90 }, progress: 1 });
  for (const property of ['x', 'y', 'size', 'dockX', 'dockY']) close(anotherOrigin[property], before[property]);
});

test('the docked mark and its 44px Home target stay inside mobile and desktop viewports', () => {
  for (const { width, height, compact, presets } of [
    { width: 320, height: 620, compact: true, presets: mobileGrids },
    { width: 392, height: 843, compact: true, presets: mobileGrids },
    { width: 1440, height: 900, compact: false, presets: desktopGrids },
    { width: 2560, height: 1440, compact: false, presets: desktopGrids },
  ]) {
    for (let scene = 0; scene < presets.length - 1; scene++) {
      for (let sample = 0; sample <= 100; sample++) {
        const grid = interpolateGrid(presets[scene], presets[scene + 1], sample / 100);
        const mark = brandPlacement({ width, height, compact, grid, origin, progress: 1 });
        assert.ok(mark.dockX - 22 >= 0 && mark.dockX + 22 <= width);
        assert.ok(mark.dockY - 22 >= 0 && mark.dockY + 22 <= height);
        assert.ok(mark.dockY >= (compact ? 38 : 46) && mark.dockY <= (compact ? 48 : 56),
          'The mark stays within its reserved header band rather than entering scene headings');
        assert.ok(mark.x >= 0 && mark.x + mark.size <= width);
        assert.ok(mark.y >= 0 && mark.y + mark.size * 220 / 252 <= height);
      }
    }
  }
});

test('scrolling backward retraces placement without drift or mutated geometry', () => {
  const gridSnapshot = structuredClone(desktopGrids);
  const originSnapshot = { ...origin };
  const forward = [];
  for (let sample = 0; sample <= 100; sample++) {
    const progress = sample / 100;
    const grid = interpolateGrid(desktopGrids[0], desktopGrids[1], progress);
    forward.push(brandPlacement({ ...defaults, grid, progress }));
  }
  for (let sample = 100; sample >= 0; sample--) {
    const progress = sample / 100;
    const grid = interpolateGrid(desktopGrids[0], desktopGrids[1], progress);
    assert.deepEqual(brandPlacement({ ...defaults, grid, progress }), forward[sample]);
  }
  assert.deepEqual(desktopGrids, gridSnapshot);
  assert.deepEqual(origin, originSnapshot);
});
