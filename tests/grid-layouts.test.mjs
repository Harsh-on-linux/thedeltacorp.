import test from 'node:test';
import assert from 'node:assert/strict';
import { desktopGrids, mobileGrids } from '../js/grid.js';
import { interpolateGrid } from '../js/grid-math.js';

test('production desktop and mobile grids stay ordered and in bounds throughout every morph', () => {
  function check(grid, label) {
    for (const axis of ['x', 'y']) {
      assert.equal(grid[axis].length, 4, `${label}: four ${axis} rules`);
      grid[axis].forEach((value, index, values) => {
        assert.ok(Number.isFinite(value), `${label}: finite ${axis} position`);
        assert.ok(value >= 0 && value <= 1000, `${label}: ${axis} stays inside the viewport`);
        if (index > 0) assert.ok(value > values[index - 1], `${label}: ${axis} rules never cross`);
      });
    }
  }

  for (const [name, presets] of [['desktop', desktopGrids], ['mobile', mobileGrids]]) {
    assert.equal(presets.length, 4, `${name}: one grid for each scene`);
    presets.forEach((grid, index) => check(grid, `${name} scene ${index}`));
    for (let scene = 0; scene < presets.length - 1; scene++) {
      for (let sample = 0; sample <= 100; sample++) {
        check(interpolateGrid(presets[scene], presets[scene + 1], sample / 100),
          `${name} transition ${scene}, sample ${sample}`);
      }
    }
  }
});
