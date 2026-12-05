import test from 'node:test';
import assert from 'node:assert/strict';
import { initGrid } from '../js/grid.js';

function environment({ hash = '#work', height = 1000, flowHeight = 4000, width = 390, largestHeight = height } = {}) {
  const values = new Map();
  const frames = new Map();
  const observers = [];
  const scrollWrites = [];
  let frameId = 0;
  let time = 0;
  let stageReads = 0;
  const events = () => {
    const listeners = new Map();
    return {
      addEventListener(type, listener) {
        const callbacks = listeners.get(type) ?? [];
        callbacks.push(listener);
        listeners.set(type, callbacks);
      },
      emit(type, event = {}) { for (const listener of listeners.get(type) ?? []) listener(event); },
    };
  };
  const windowEvents = events();
  const attributes = () => ({
    attributes: new Map(),
    setAttribute(name, value) { this.attributes.set(name, String(value)); },
    removeAttribute(name) { this.attributes.delete(name); },
  });
  const classList = () => ({ toggle() {}, remove() {} });
  const scenes = ['home', 'work', 'studio', 'contact'].map((id, index) => ({
    ...attributes(), id, style: {}, classList: classList(),
    querySelectorAll: () => [], contains: () => false,
    getBoundingClientRect: () => ({ top: index * 1000 - globalThis.scrollY }),
    focus() { this.focused = true; },
    scrollIntoView() {},
  }));
  const lines = Array.from({ length: 4 }, attributes);
  const flow = { offsetHeight: flowHeight, getBoundingClientRect: () => ({ top: -globalThis.scrollY }) };
  const stage = {
    height, width, largestHeight,
    get offsetHeight() { stageReads++; return this.height; },
    getBoundingClientRect() { return { top: 0, width: this.width, height: this.height }; },
  };
  const document = {
    ...events(), activeElement: {}, hidden: false,
    documentElement: { style: { setProperty() {} }, classList: classList() },
    querySelector: selector => ({ '.scene-flow': flow, '.scene-stage': stage })[selector] ?? null,
    querySelectorAll: selector => ({
      '.scene': scenes, '.grid-vertical line': lines, '.grid-horizontal line': lines,
    })[selector] ?? [],
  };
  const visualViewport = { ...events(), height };
  const globals = {
    document, visualViewport,
    innerHeight: height,
    scrollY: 0,
    location: { hash },
    history: { pushState() {} },
    matchMedia: query => ({ matches: query.includes('min-width'), addEventListener() {} }),
    getComputedStyle: () => ({ height: `${stage.largestHeight}px` }),
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; observers.push(this); }
      observe(target) { this.target = target; }
    },
    requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
    scrollTo: options => { scrollWrites.push(options); globalThis.scrollY = options.top; },
    addEventListener: windowEvents.addEventListener,
  };
  for (const [key, value] of Object.entries(globals)) {
    values.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  return {
    document, visualViewport, stage, flow, scenes, frames, observers, scrollWrites,
    emit: windowEvents.emit,
    get stageReads() { return stageReads; },
    resizeStage(height, largestHeight) {
      stage.height = height;
      if (largestHeight !== undefined) stage.largestHeight = largestHeight;
      observers.forEach(observer => observer.callback([{ target: stage }]));
    },
    flushFrames() {
      let count = 0;
      while (frames.size) {
        assert.ok(count++ < 200, 'Animation work settles');
        const pending = [...frames];
        frames.clear();
        time += 16;
        pending.forEach(([, callback]) => callback(time));
      }
    },
    restore() {
      for (const [key, descriptor] of values) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else delete globalThis[key];
      }
    },
  };
}

test('fresh pageshow restores a hash after native restoration without changing resize or BFCache positions', () => {
  const env = environment();
  try {
    const grid = initGrid();
    const { scenes, emit } = env;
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
    env.flushFrames();
    assert.equal(scrollY, 1750, 'Resize preserves the native position despite the Work hash');
    globalThis.scrollY = 2250;
    emit('pageshow', { persisted: true });
    assert.equal(scrollY, 2250, 'BFCache restores the native position instead of snapping to a hash');

    globalThis.location.hash = '#unknown';
    globalThis.scrollY = 750;
    emit('pageshow', { persisted: false });
    assert.equal(scrollY, 750, 'Unknown anchors leave native restoration alone');
  } finally { env.restore(); }
});

test('dynamic stage growth and shrink recalculate the native range without competing scroll writes', () => {
  const env = environment({ hash: '', height: 700, flowHeight: 2800, largestHeight: 800 });
  try {
    const grid = initGrid();
    assert.equal(env.observers[0].target, env.stage, 'Observe the stage after dynamic viewport CSS changes');
    globalThis.scrollY = 900;
    env.resizeStage(800);
    env.visualViewport.emit('resize');
    env.emit('resize');
    assert.equal(env.frames.size, 1, 'Chrome and stage resize notifications share one measurement');
    env.flushFrames();
    assert.equal(scrollY, 900, 'Collapsed browser chrome leaves native scrolling in control');
    assert.equal(env.scrollWrites.length, 0);
    grid.settle('contact');
    assert.equal(scrollY, 2000, 'Contact maps to the new native bottom of the fixed 400svh flow');
    assert.equal(env.scenes[3].style.opacity, 1);

    env.scrollWrites.length = 0;
    env.resizeStage(700);
    env.flushFrames();
    assert.equal(scrollY, 2000, 'Expanded browser chrome does not snap or restart native scrolling');
    assert.equal(env.scrollWrites.length, 0);
    assert.equal(env.scenes[3].style.opacity, 1, 'Contact remains fully visible near the new bottom');
    grid.settle('contact');
    assert.equal(scrollY, 2000);

    env.scrollWrites.length = 0;
    env.visualViewport.height = 350; // Pinch zoom or a keyboard need not resize the CSS stage.
    env.visualViewport.emit('resize');
    env.flushFrames();
    assert.equal(env.scrollWrites.length, 0);
    grid.settle('contact');
    assert.equal(scrollY, 2000, 'Use the CSS viewport range rather than raw visualViewport height');
  } finally { env.restore(); }
});

test('hidden-page viewport changes defer geometry work until the page is visible', () => {
  const env = environment({ hash: '', height: 700, flowHeight: 2800 });
  try {
    const grid = initGrid();
    const reads = env.stageReads;
    env.document.hidden = true;
    env.document.emit('visibilitychange');
    env.resizeStage(800);
    env.emit('resize');
    assert.equal(env.frames.size, 0, 'Do not queue layout work in a hidden document');
    assert.equal(env.stageReads, reads);
    env.document.hidden = false;
    env.document.emit('visibilitychange');
    assert.ok(env.stageReads > reads, 'Refresh the dynamic stage on return');
    assert.equal(env.scrollWrites.length, 0);
    grid.settle('contact');
    assert.equal(scrollY, 2000, 'Navigation uses the refreshed range');
  } finally { env.restore(); }
});

test('full viewport growth and clamped shrink preserve Contact instead of landing in a blank interval', () => {
  const env = environment({ hash: '#contact', height: 664, flowHeight: 2656 });
  try {
    initGrid();
    assert.equal(scrollY, 1992);
    env.scrollWrites.length = 0;
    env.flow.offsetHeight = 3376;
    env.resizeStage(844, 844);
    env.emit('resize');
    env.flushFrames();
    assert.equal(scrollY, 2532);
    assert.equal(env.scenes[3].style.opacity, 1);
    assert.equal(env.scenes[3].inert, false);
    assert.equal(env.scrollWrites.length, 1, 'Only the changed layout writes a new normalized position');

    env.flow.offsetHeight = 2656;
    globalThis.scrollY = 1992; // Native browser clamping can precede resize measurement.
    env.emit('scroll'); // An already queued scroll frame must use the new range too.
    env.resizeStage(664, 664);
    env.flushFrames();
    assert.equal(scrollY, 1992);
    assert.equal(env.scenes[3].style.opacity, 1, 'Clamping must not turn Contact into the previous blank interval');
    assert.equal(env.scenes[3].inert, false);

    const writes = env.scrollWrites.length;
    env.resizeStage(664); // ResizeObserver's unchanged notification.
    env.emit('pageshow', { persisted: true });
    env.flushFrames();
    assert.equal(env.scrollWrites.length, writes, 'Repeated measurements do not restart scrolling');
  } finally { env.restore(); }
});

test('full viewport resize keeps Work interactive for an open gallery', () => {
  const env = environment({ hash: '#work', height: 664, flowHeight: 2656 });
  try {
    initGrid();
    assert.equal(scrollY, 664);
    env.flow.offsetHeight = 3376;
    env.resizeStage(844, 844);
    env.flushFrames();
    assert.equal(scrollY, 844);
    assert.equal(env.scenes[1].style.opacity, 1);
    assert.equal(env.scenes[1].attributes.get('aria-hidden'), 'false', 'Gallery background remains active');
    assert.equal(env.scenes[1].inert, false);

    env.stage.width = 844;
    env.resizeStage(844);
    env.flushFrames();
    assert.equal(scrollY, 844, 'A width-only layout change preserves the Work scene');
    assert.equal(env.scenes[1].style.opacity, 1);
    assert.equal(env.scenes[1].inert, false);
  } finally { env.restore(); }
});

test('stable large viewport scene stops survive a complete toolbar expansion and collapse', () => {
  const env = environment({ hash: '', height: 620, flowHeight: 2480, largestHeight: 844 });
  try {
    const grid = initGrid();
    for (const [index, scene] of env.scenes.entries()) {
      grid.settle(scene.id);
      const stop = scrollY;
      env.scrollWrites.length = 0;
      for (const height of [844, 620]) {
        env.resizeStage(height);
        env.visualViewport.emit('resize');
        env.emit('resize');
        env.flushFrames();
        assert.equal(scrollY, stop, `${scene.id}: browser chrome does not move native scroll`);
        assert.equal(env.scrollWrites.length, 0, `${scene.id}: no competing scroll writes`);
        assert.equal(scene.style.opacity, 1, `${scene.id}: settled content never fades`);
        assert.equal(scene.inert, false, `${scene.id}: controls remain interactive`);
        env.scenes.forEach((other, otherIndex) => {
          if (otherIndex !== index) assert.equal(other.style.opacity, 0);
        });
      }
    }

    globalThis.scrollY = 1860; // Native bottom with toolbars expanded: 2480 - 620.
    env.emit('scroll');
    env.flushFrames();
    assert.equal(env.scenes[3].style.opacity, 1, 'The extra native bottom range holds Contact');
    env.scrollWrites.length = 0;
    globalThis.scrollY = 1636; // Browser clamps to 2480 - 844 as toolbars collapse.
    env.resizeStage(844);
    env.flushFrames();
    assert.equal(env.scenes[3].style.opacity, 1, 'Contact remains visible after native clamping');
    env.resizeStage(620);
    env.flushFrames();
    assert.equal(env.scenes[3].style.opacity, 1, 'Expanding chrome again cannot fade Contact');
    assert.equal(env.scrollWrites.length, 0);
  } finally { env.restore(); }
});
