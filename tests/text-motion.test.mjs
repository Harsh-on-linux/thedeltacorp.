import test from 'node:test';
import assert from 'node:assert/strict';
import { textUnitState } from '../js/text-motion-math.js';
import { createTextMotion } from '../js/text-motion.js';
import { sceneState } from '../js/scene-math.js';

test('downward scrolling lifts outgoing text and raises incoming text into place', () => {
  const outgoing = textUnitState({ position: 1.25, scene: 1 });
  const incoming = textUnitState({ position: 1.75, scene: 2 });
  assert.ok(outgoing.y < 0 && outgoing.opacity > 0 && outgoing.opacity < 1);
  assert.ok(incoming.y > 0 && incoming.opacity > 0 && incoming.opacity < 1);
  assert.deepEqual(textUnitState({ position: 1.1, scene: 1 }), { y: 0, opacity: 1 });
  assert.deepEqual(textUnitState({ position: 1.9, scene: 2 }), { y: 0, opacity: 1 });
});

test('reverse scroll retraces each unit without a direction-change jump', () => {
  const positions = Array.from({ length: 101 }, (_, index) => 1 + index / 100);
  const forward = positions.map(position => textUnitState({ position, scene: 2, unit: 4, units: 9 }));
  const reverse = [...positions].reverse().map(position => textUnitState({ position, scene: 2, unit: 4, units: 9 }));
  assert.deepEqual(forward, reverse.reverse());
  const leavingDownward = textUnitState({ position: 1.78, scene: 2 });
  const leavingUpward = textUnitState({ position: 1.72, scene: 2 });
  assert.ok(leavingUpward.y > leavingDownward.y, 'The next scene exits downward when scrolling up');
  assert.ok(leavingUpward.opacity < leavingDownward.opacity);
});

test('letter staggering finishes within both existing scene fades', () => {
  const earlier = textUnitState({ position: .75, scene: 1, unit: 0, units: 20 });
  const later = textUnitState({ position: .75, scene: 1, unit: 19, units: 20 });
  assert.ok(earlier.opacity > later.opacity);
  for (let unit = 0; unit < 20; unit++) {
    assert.equal(textUnitState({ position: .35, scene: 0, unit, units: 20 }).opacity, 0);
    assert.equal(textUnitState({ position: .65, scene: 1, unit, units: 20 }).opacity, 0);
    assert.equal(textUnitState({ position: .85, scene: 1, unit, units: 20 }).opacity, 1);
  }
});

test('text motion retains the blank interval and never reveals overlapping scenes', () => {
  for (let step = 0; step <= 3000; step++) {
    const position = step / 1000;
    const state = sceneState(position);
    const visible = Array.from({ length: 4 }, (_, scene) => {
      const unit = textUnitState({ position, scene, unit: 5, units: 13 });
      return state.opacities[scene] * unit.opacity;
    });
    assert.ok(visible.filter(opacity => opacity > 1e-12).length <= 1);
    if (state.gridProgress > 0 && state.gridProgress < 1) {
      assert.ok(visible.every(opacity => opacity < 1e-12));
    }
  }
});

test('letter travel stays local and holds its endpoints during overscroll', () => {
  for (const position of [-20, ...Array.from({ length: 301 }, (_, index) => index / 100), 20]) {
    for (let scene = 0; scene < 4; scene++) {
      for (const unit of [0, 5, 12]) {
        const state = textUnitState({ position, scene, unit, units: 13, distance: .4 });
        assert.ok(Math.abs(state.y) <= .4);
        assert.ok(state.opacity >= 0 && state.opacity <= 1);
      }
    }
  }
  assert.deepEqual(textUnitState({ position: -20, scene: 0 }), { y: 0, opacity: 1 });
  assert.deepEqual(textUnitState({ position: 20, scene: 3 }), { y: 0, opacity: 1 });
  assert.deepEqual(textUnitState({ position: 0, scene: 0, scenes: 1 }), { y: 0, opacity: 1 });
});

function fixture() {
  let writes = 0;
  class Node {
    constructor(tag, content = '') {
      this.tagName = tag.toUpperCase();
      this.nodeType = tag === '#text' ? 3 : 1;
      this.value = content;
      this.childNodes = [];
      this.attributes = new Map();
      this.classes = new Set();
      this.classList = { contains: name => this.classes.has(name), add: name => this.classes.add(name) };
      this.style = {
        values: new Map(),
        setProperty(name, value) { this.values.set(name, value); writes++; },
        removeProperty(name) { this.values.delete(name); },
      };
    }
    append(...children) {
      for (const child of children) {
        if (child.parent) child.parent.childNodes.splice(child.parent.childNodes.indexOf(child), 1);
        child.parent = this;
        this.childNodes.push(child);
      }
    }
    setAttribute(name, value) { this.attributes.set(name, value); }
    get textContent() { return this.nodeType === 3 ? this.value : this.childNodes.length ? this.childNodes.map(child => child.textContent).join('') : this.value; }
    set textContent(value) { this.value = value; this.childNodes = []; }
  }
  const doc = { createElement: tag => new Node(tag), createTextNode: text => new Node('#text', text) };
  const heading = doc.createElement('h1');
  heading.classes.add('wordmark');
  const first = doc.createTextNode('Small tools');
  const br = doc.createElement('br');
  const second = doc.createTextNode('for every day.');
  heading.append(first, br, second);
  const copy = doc.createElement('p');
  copy.append(doc.createTextNode('Three people building software.'));
  const scenes = [{ querySelectorAll: () => [heading, copy] },
    ...Array.from({ length: 3 }, () => ({ querySelectorAll: () => [] }))];
  const controller = createTextMotion(scenes, { doc });
  return { heading, copy, controller, first, br, second, writes: () => writes };
}

function units(element) {
  return element.childNodes[1].childNodes.flatMap(word => word.childNodes ?? []);
}

test('splitting keeps original readable content and marks only its visual copy aria-hidden', () => {
  const env = fixture();
  const original = env.heading.childNodes[0];
  const visual = env.heading.childNodes[1];
  assert.equal(original.className, 'text-original');
  assert.deepEqual(original.childNodes, [env.first, env.br, env.second]);
  assert.equal(original.attributes.has('aria-hidden'), false);
  assert.equal(visual.attributes.get('aria-hidden'), 'true');
  assert.equal(visual.childNodes.filter(child => child.tagName === 'BR').length, 1);
  assert.equal(units(env.heading).length, 'Smalltoolsforeveryday.'.length);
  assert.equal(units(env.copy).length, 4, 'Supporting copy animates by word');
});

test('disabling motion clears every visual property and re-enabling recomputes current position', () => {
  const env = fixture();
  env.controller.render(.25);
  const unit = units(env.heading)[0];
  assert.ok(Number(unit.style.values.get('--text-y')) < 0);
  env.controller.render(.25, false);
  for (const element of [env.heading, env.copy]) for (const item of units(element)) {
    assert.equal(item.style.values.size, 0);
  }
  env.controller.render(0);
  assert.equal(Number(unit.style.values.get('--text-y')), 0);
  assert.equal(Number(unit.style.values.get('--text-opacity')), 1);
});

test('static holds avoid rewriting styles for every repeated grid draw', () => {
  const env = fixture();
  env.controller.render(0);
  const writes = env.writes();
  env.controller.render(.1);
  env.controller.render(.15);
  assert.equal(env.writes(), writes);
  env.controller.render(.25);
  assert.ok(env.writes() > writes);
});
