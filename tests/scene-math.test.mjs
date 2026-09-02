import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneState, interpolatePoints } from '../js/scene-math.js';

test('scene endpoints and overscroll hold the first or last scene', () => {
  for (const position of [-100, 0]) {
    assert.deepEqual(sceneState(position), {
      from: 0, to: 1, gridProgress: 0, active: 0, opacities: [1, 0, 0, 0],
    });
  }
  for (const position of [3, 100]) {
    assert.deepEqual(sceneState(position), {
      from: 3, to: 3, gridProgress: 1, active: 3, opacities: [0, 0, 0, 1],
    });
  }
  assert.deepEqual(sceneState(7, 1).opacities, [1]);
});

test('outgoing content clears before incoming content can appear', () => {
  for (let scene = 0; scene < 3; scene++) {
    for (let step = 0; step <= 100; step++) {
      const state = sceneState(scene + step / 100);
      assert.ok(state.opacities.every(value => value >= 0 && value <= 1));
      assert.ok(state.opacities.filter(value => value > 0).length <= 1);
    }
  }
});

test('the grid reshapes during a blank content interval', () => {
  for (const fraction of [.35, .4, .5, .6, .65]) {
    assert.ok(sceneState(1 + fraction).opacities.every(value => value < 1e-12));
  }
  const midpoint = sceneState(1.5);
  assert.equal(midpoint.active, 2);
  assert.ok(Math.abs(midpoint.gridProgress - .5) < 1e-12);
});

test('content fades and grid motion remain strictly sequential', () => {
  for (let scene = 0; scene < 3; scene++) {
    for (let sample = 0; sample < 1000; sample++) {
      const state = sceneState(scene + sample / 1000);
      if (state.gridProgress > 0 && state.gridProgress < 1) {
        assert.ok(state.opacities.every(value => value < 1e-12),
          `Content is visible while scene ${scene}'s grid is moving at sample ${sample}`);
      }
      if (state.opacities[state.to] > 0) {
        assert.equal(state.gridProgress, 1, 'Incoming content must wait for the finished grid');
      }
      if (state.opacities[state.from] > 0) {
        assert.equal(state.gridProgress, 0, 'The grid must wait for outgoing content to clear');
      }
    }
  }
});

test('holds and fades operate only on the two adjacent scenes', () => {
  assert.deepEqual(sceneState(1.1).opacities, [0, 1, 0, 0]);
  const outgoing = sceneState(1.25);
  assert.ok(outgoing.opacities[1] > 0 && outgoing.opacities[1] < 1);
  assert.equal(outgoing.active, 1);
  const incoming = sceneState(1.75);
  assert.ok(incoming.opacities[2] > 0 && incoming.opacities[2] < 1);
  assert.equal(incoming.active, 2);
  assert.deepEqual(sceneState(1.9).opacities, [0, 0, 1, 0]);
  for (const position of [1.1, 1.25, 1.5, 1.75, 1.9]) {
    const { from, to, opacities } = sceneState(position);
    assert.equal(from, 1);
    assert.equal(to, 2);
    assert.equal(opacities[0], 0);
    assert.equal(opacities[3], 0);
  }
});

test('grid easing stays bounded and monotone within a transition', () => {
  let previous = 0;
  for (let step = 0; step < 100; step++) {
    const { gridProgress } = sceneState(step / 100);
    assert.ok(gridProgress >= previous && gridProgress <= 1);
    previous = gridProgress;
  }
  assert.equal(sceneState(.35).gridProgress, 0);
  assert.equal(sceneState(.65).gridProgress, 1);
});

test('point interpolation clamps endpoints and never mutates input geometry', () => {
  const from = [70, 190, 450, 190, 450, 130];
  const to = [70, 130, 620, 130, 620, 350];
  assert.deepEqual(interpolatePoints(from, to, -.5), from);
  assert.deepEqual(interpolatePoints(from, to, 1.5), to);
  const midpoint = interpolatePoints(from, to, .5);
  assert.deepEqual(midpoint, [70, 160, 535, 160, 535, 240]);
  midpoint[0] = -1;
  assert.deepEqual(from, [70, 190, 450, 190, 450, 130]);
  assert.deepEqual(to, [70, 130, 620, 130, 620, 350]);
  assert.throws(() => interpolatePoints([0, 1], [0], .5), RangeError);
});

test('scene counts must describe at least one whole scene', () => {
  for (const count of [0, -1, 1.5]) {
    assert.throws(() => sceneState(0, count), RangeError);
  }
});
