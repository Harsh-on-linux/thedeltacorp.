import test from 'node:test';
import assert from 'node:assert/strict';
import { aperture, introGeometry, seamEnds } from '../js/intro-math.js';

const viewports = [[320, 620], [392, 843], [1440, 900], [2560, 1080], [767, 1600]];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const subtract = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const close = (actual, expected, tolerance = 1e-7) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should equal ${expected}`);

function area(points) {
  return Math.abs(points.reduce((sum, point, i) => sum + cross(point, points[(i + 1) % points.length]), 0)) / 2;
}

function onBoundary(point, points) {
  return points.some((a, i) => {
    const edge = subtract(points[(i + 1) % points.length], a);
    const relative = subtract(point, a);
    return Math.abs(cross(edge, relative)) <= 1e-7 * Math.hypot(...edge)
      && dot(relative, edge) >= -1e-7 && dot(relative, edge) <= dot(edge, edge) + 1e-7;
  });
}

function inside(point, points) {
  let result = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if ((a[1] > point[1]) !== (b[1] > point[1])
      && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
  }
  return result;
}

test('shutters meet on the logo aperture and continue along its actual outgoing seams', () => {
  for (const [width, height] of viewports) {
    const geometry = introGeometry(width, height);
    assert.equal(geometry.shutters.length, 4);
    geometry.shutters.forEach(({ points }, i) => {
      const next = (i + 1) % 4;
      assert.deepEqual(points[0], geometry.opening[i]);
      assert.deepEqual(points.at(-1), geometry.opening[next]);
      for (const [hit, corner] of [[points[1], i], [points.at(-2), next]]) {
        const start = geometry.opening[corner];
        const seam = subtract(seamEnds[corner], aperture[corner]);
        const ray = subtract(hit, start);
        close(cross(ray, seam) / Math.hypot(...seam), 0);
        assert.ok(dot(ray, seam) > 0, 'A seam extends outward from its logo corner');
        assert.ok(Math.min(Math.abs(hit[0]), Math.abs(hit[0] - width), Math.abs(hit[1]), Math.abs(hit[1] - height)) < 1e-7,
          'Each seam reaches the viewport boundary');
      }
      points.forEach(([x, y]) => {
        assert.ok(Number.isFinite(x) && Number.isFinite(y));
        assert.ok(x >= -1e-7 && x <= width + 1e-7 && y >= -1e-7 && y <= height + 1e-7);
      });
    });
    geometry.opening.forEach(([x, y], i) => {
      close((x - geometry.logo.x) / geometry.logo.scale, aperture[i][0]);
      close((y - geometry.logo.y) / geometry.logo.scale, aperture[i][1]);
    });
  }
});

test('drawing lines start at screen edges and travel inward to their aperture corners', () => {
  for (const [width, height] of viewports) {
    const { seams, opening, logo } = introGeometry(width, height);
    assert.equal(seams.length, 4);
    seams.forEach(({ from, to }, i) => {
      assert.ok(Math.min(Math.abs(from[0]), Math.abs(from[0] - width), Math.abs(from[1]), Math.abs(from[1] - height)) < 1e-7,
        `${width}×${height}: drawing begins at a screen edge`);
      assert.deepEqual(to, opening[i], 'Drawing finishes at the matching central rectangle corner');
      const inward = subtract(to, from);
      const logoInward = subtract(aperture[i], seamEnds[i]);
      close(cross(inward, logoInward) / Math.hypot(...logoInward), 0);
      assert.ok(dot(inward, logoInward) > 0, 'Path direction runs inward along the actual logo seam');
      assert.ok(Math.hypot(...inward) > Math.hypot(...logoInward) * logo.scale + 1,
        'The drawing reaches beyond the former short seam inside the logo');
      assert.ok(from[0] < logo.x || from[0] > logo.x + 252 * logo.scale
        || from[1] < logo.y || from[1] > logo.y + 220 * logo.scale,
      'The starting point lies outside the logo silhouette bounds');
      for (const progress of [0, .25, .5, .75, 1]) {
        const point = from.map((value, axis) => value + inward[axis] * progress);
        assert.ok(point[0] >= -1e-7 && point[0] <= width + 1e-7
          && point[1] >= -1e-7 && point[1] <= height + 1e-7,
        'The drawing remains inside the viewport on its way to the rectangle');
      }
    });
  }
});

test('shutters cover the viewport exactly once outside the actual center rectangle', () => {
  for (const [width, height] of viewports) {
    const { opening, shutters, center } = introGeometry(width, height);
    const polygons = shutters.map(shutter => shutter.points);
    close(polygons.reduce((sum, polygon) => sum + area(polygon), 0) + area(opening), width * height, width * height * 1e-10);
    let checked = 0;
    for (let row = 0; row < 57; row++) {
      for (let column = 0; column < 63; column++) {
        const point = [(column + .37) / 63 * width, (row + .61) / 57 * height];
        if ([opening, ...polygons].some(polygon => onBoundary(point, polygon))) continue;
        const owners = polygons.filter(polygon => inside(point, polygon)).length;
        assert.equal(owners, inside(point, opening) ? 0 : 1, `${width}×${height} at ${point}: no gaps or overlapping shutters`);
        checked++;
      }
    }
    assert.ok(checked > 3000);
    // Grid samples may miss this small aperture, so inspect its interior directly.
    for (const corner of opening) {
      const point = corner.map((value, axis) => center[axis] + (value - center[axis]) * .4);
      assert.ok(inside(point, opening));
      assert.equal(polygons.filter(polygon => inside(point, polygon)).length, 0);
    }
  }
});

test('each shutter moves away from its own aperture edge and completely clears the viewport', () => {
  for (const [width, height] of viewports) {
    const { opening, shutters, center } = introGeometry(width, height);
    shutters.forEach(({ points, travel }, i) => {
      const edge = subtract(opening[(i + 1) % 4], opening[i]);
      const midpoint = opening[i].map((value, axis) => (value + opening[(i + 1) % 4][axis]) / 2);
      close(dot(edge, travel) / Math.hypot(...edge), 0);
      assert.ok(dot(subtract(midpoint, center), travel) > 0, 'Travel opens the central rectangle');
      const translated = points.map(point => point.map((value, axis) => value + travel[axis]));
      const xs = translated.map(point => point[0]);
      const ys = translated.map(point => point[1]);
      assert.ok(Math.max(...xs) < 0 || Math.min(...xs) > width || Math.max(...ys) < 0 || Math.min(...ys) > height,
        `${width}×${height}: a completed shutter cannot remain over the page`);
    });
  }
});

test('the reveal grows the same rectangle about its center until all viewport corners are uncovered', () => {
  for (const [width, height] of viewports) {
    const { opening, center, revealScale } = introGeometry(width, height);
    assert.ok(Number.isFinite(revealScale) && revealScale > 1);
    const expand = scale => opening.map(point => point.map((value, axis) => center[axis] + (value - center[axis]) * scale));
    const final = expand(revealScale);
    for (const corner of [[0, 0], [width, 0], [width, height], [0, height]]) {
      assert.ok(inside(corner, final), `${width}×${height}: reveal reaches ${corner}`);
    }
    let previousArea = area(opening);
    for (let step = 1; step <= 20; step++) {
      const scale = 1 + (revealScale - 1) * step / 20;
      const grown = expand(scale);
      assert.ok(area(grown) > previousArea);
      previousArea = area(grown);
      opening.forEach((point, i) => {
        close(cross(subtract(point, center), subtract(grown[i], center)), 0, 1e-6);
      });
    }
  }
});

test('invalid viewport dimensions are rejected without constructing broken geometry', () => {
  for (const invalid of [0, -1, NaN, Infinity, -Infinity, undefined, null, '320']) {
    assert.throws(() => introGeometry(invalid, 900), RangeError);
    assert.throws(() => introGeometry(1440, invalid), RangeError);
  }
});
