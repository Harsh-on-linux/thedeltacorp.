import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../js/intro-startup.js', import.meta.url), 'utf8');

function boot(options = {}) {
  function events(target = {}) {
    const listeners = new Map();
    return Object.assign(target, {
      addEventListener(type, handler) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(handler);
      },
      removeEventListener(type, handler) { listeners.get(type)?.delete(handler); },
      emit(type, event = {}) { for (const handler of [...listeners.get(type) ?? []]) handler(event); },
      get listenerCount() { return [...listeners.values()].reduce((sum, entries) => sum + entries.size, 0); },
    });
  }
  const classes = new Set();
  const timers = new Map();
  let nextTimer = 0;
  const reduced = events({ matches: options.reduced ?? false });
  const document = events({
    hidden: options.hidden ?? false, prerendering: options.prerendering ?? false,
    documentElement: { classList: { add: value => classes.add(value), remove: value => classes.delete(value) } },
  });
  const window = events();
  const context = {
    document, window, scrollY: options.scroll ?? 0, location: { hash: options.hash ?? '' },
    matchMedia: query => query.includes('reduced-motion') ? reduced : { matches: options.suitable ?? true },
    performance: { getEntriesByType: () => [{ type: options.reload ? 'reload' : options.restored ? 'back_forward' : 'navigate' }] },
    setTimeout: (callback, delay) => { timers.set(++nextTimer, { callback, delay }); return nextTimer; },
    clearTimeout: id => timers.delete(id),
  };
  runInNewContext(source, context);
  return {
    document, window, reduced, timers,
    get covered() { return classes.has('intro-pending'); },
    get startup() { return window.tdcIntroStartup; },
    assertClean() {
      assert.equal(classes.size, 0);
      assert.equal(timers.size, 0);
      for (const target of [document, window, reduced]) assert.equal(target.listenerCount, 0);
    },
  };
}

test('the head bootstrap covers eligible first paint before any body or module exists', () => {
  for (const options of [{}, { reload: true, hash: '#work', scroll: 1800 }]) {
    const env = boot(options);
    assert.equal(env.covered, true);
    assert.equal(env.startup.cancelled, false);
    env.startup.release(); // The fully opaque artwork has been installed.
    assert.equal(env.startup.cancelled, false);
    env.assertClean();
  }
});

test('deep links, restored visits, hidden pages, motion and natural-flow fallbacks never get a cover', () => {
  for (const options of [{ hash: '#work' }, { scroll: 800 }, { restored: true }, { hidden: true }, { reduced: true }, { suitable: false }]) {
    const env = boot(options);
    assert.equal(env.startup.cancelled, true);
    env.assertClean();
  }
});

test('missing modules time out within 3.9 seconds and cannot trigger a late intro', () => {
  const env = boot();
  assert.equal(env.timers.size, 1);
  const [{ callback, delay }] = [...env.timers.values()];
  assert.equal(delay, 3900);
  callback();
  assert.equal(env.startup.cancelled, true);
  env.assertClean();
});

test('native input before module loading uncovers the page without consuming the event', () => {
  for (const event of ['keydown', 'pointerdown', 'wheel', 'touchstart', 'hashchange', 'resize', 'pagehide']) {
    const env = boot();
    env.window.emit(event, { preventDefault() { assert.fail('Input must stay native'); } });
    assert.equal(env.startup.cancelled, true, event);
    env.assertClean();
  }
  const motion = boot();
  motion.reduced.emit('change');
  motion.assertClean();
  const hidden = boot();
  hidden.document.hidden = true;
  hidden.document.emit('visibilitychange');
  hidden.assertClean();
});

test('prerender activation already has a cover and starts its deadline only in the foreground', () => {
  const env = boot({ hidden: true, prerendering: true });
  assert.equal(env.covered, true);
  assert.equal(env.timers.size, 0);
  env.document.prerendering = false;
  env.document.emit('prerenderingchange');
  assert.equal(env.timers.size, 0);
  env.document.hidden = false;
  env.document.emit('visibilitychange');
  assert.equal(env.covered, true);
  assert.equal(env.timers.size, 1);
  env.startup.release();
  env.assertClean();
});
