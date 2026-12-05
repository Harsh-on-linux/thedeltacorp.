import test from 'node:test';
import assert from 'node:assert/strict';
import { initGrid } from '../js/grid.js';

test('fresh pageshow restores a hash after native restoration without changing resize or BFCache positions', () => {
  const values = new Map();
  const listeners = new Map();
  const sceneIds = ['home', 'work', 'studio', 'contact'];
  const attributes = () => ({
    attributes: new Map(),
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    removeAttribute(name) { this.attributes.delete(name); },
  });
  const classList = () => ({ toggle() {}, remove() {} });
  const scenes = sceneIds.map((id, index) => ({
    ...attributes(), id, style: {}, classList: classList(),
    querySelectorAll: () => [], contains: () => false,
    getBoundingClientRect: () => ({ top: index * 1000 - globalThis.scrollY }),
    focus() { this.focused = true; },
    scrollIntoView() {},
  }));
  const lines = Array.from({ length: 4 }, attributes);
  const flow = { offsetHeight: 4000, getBoundingClientRect: () => ({ top: -globalThis.scrollY }) };
  const stage = { offsetHeight: 1000 };
  const document = {
    activeElement: {}, hidden: false,
    documentElement: { style: { setProperty() {} }, classList: classList() },
    querySelector: selector => ({ '.scene-flow': flow, '.scene-stage': stage })[selector] ?? null,
    querySelectorAll: selector => ({
      '.scene': scenes, '.grid-vertical line': lines, '.grid-horizontal line': lines,
    })[selector] ?? [],
    addEventListener() {},
  };
  const globals = {
    document,
    innerHeight: 1000,
    scrollY: 0,
    location: { hash: '#work' },
    history: { pushState() {} },
    matchMedia: query => ({ matches: query.includes('min-width'), addEventListener() {} }),
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    scrollTo: options => { globalThis.scrollY = options.top; },
    addEventListener: (event, listener) => {
      const callbacks = listeners.get(event) ?? [];
      callbacks.push(listener);
      listeners.set(event, callbacks);
    },
  };
  function emit(type, event = {}) { for (const listener of listeners.get(type) ?? []) listener(event); }
  for (const [key, value] of Object.entries(globals)) {
    values.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  try {
    const grid = initGrid();
    assert.equal(scrollY, 1000, 'Initial module navigation reaches Work');
    globalThis.scrollY = 0; // The user agent restores after the module runs.
    emit('pageshow', { persisted: false });
    assert.equal(scrollY, 1000, 'Fresh pageshow restores the Work deep link');
    assert.equal(scenes[1].style.opacity, 1);
    assert.equal(scenes[0].style.opacity, 0);
    assert.equal(scenes.some(scene => scene.focused), false, 'Loading a hash does not move keyboard focus');

    globalThis.scrollY = 1250;
    grid.settle('work');
    assert.equal(scrollY, 1000, 'Opening a gallery can settle its background scene without stealing focus');
    assert.equal(scenes[1].style.opacity, 1);
    grid.settle('missing');
    assert.equal(scrollY, 1000, 'Unknown scene requests leave scroll unchanged');

    globalThis.scrollY = 1750;
    emit('resize');
    assert.equal(scrollY, 1750, 'Resize preserves progress despite the Work hash');
    globalThis.scrollY = 2250;
    emit('pageshow', { persisted: true });
    assert.equal(scrollY, 2250, 'BFCache restores the native position instead of snapping to a hash');

    globalThis.location.hash = '#unknown';
    globalThis.scrollY = 750;
    emit('pageshow', { persisted: false });
    assert.equal(scrollY, 750, 'Unknown anchors leave native restoration alone');
  } finally {
    for (const [key, descriptor] of values) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
