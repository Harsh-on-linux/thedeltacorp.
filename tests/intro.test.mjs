import test from 'node:test';
import assert from 'node:assert/strict';
import { initIntro, shouldPlayIntro } from '../js/intro.js';

// Only the DOM/event capabilities used by the controller are modeled here.
class Events {
  listeners = new Map();
  addEventListener(type, handler) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(handler);
    this.listeners.set(type, listeners);
  }
  removeEventListener(type, handler) { this.listeners.get(type)?.delete(handler); }
  emit(type, properties = {}) {
    const event = { target: this, ...properties };
    for (const listener of [...(this.listeners.get(type) ?? [])]) listener(event);
  }
  get listenerCount() { return [...this.listeners.values()].reduce((sum, set) => sum + set.size, 0); }
}

function environment({ storageFailure = false, artFailure = false, ...overrides } = {}) {
  const doc = new Events();
  const win = new Events();
  const reduced = new Events();
  const intro = new Events();
  const skip = new Events();
  const artworks = [];
  const artCalls = [];
  const timers = new Map();
  const storage = new Map();
  let nextTimer = 0;
  let homeFocusCount = 0;
  const home = { focus(options) { homeFocusCount++; doc.activeElement = home; home.focusOptions = options; } };
  intro.hidden = true;
  intro.contains = element => element === intro || element === skip || artworks.includes(element);
  intro.insertBefore = art => artworks.push(art);
  intro.querySelectorAll = selector => selector === '.intro-art' ? [...artworks] : [];
  const template = { content: { firstElementChild: { cloneNode() {
    const art = {
      remove() { const index = artworks.indexOf(art); if (index >= 0) artworks.splice(index, 1); },
    };
    return art;
  } } } };
  function createArt(source, owner, width, height) {
    artCalls.push({ source, owner, width, height });
    if (artFailure) throw new Error('Unable to construct opening');
    return source.content.firstElementChild.cloneNode(true);
  }
  doc.documentElement = { classList: { contains: () => overrides.enhanced ?? true } };
  doc.hidden = overrides.hidden ?? false;
  doc.activeElement = {};
  doc.querySelector = selector => ({ '.intro': intro, '#intro-door-template': template, '.skip-intro': skip, '.home-link': home })[selector];
  reduced.matches = overrides.reduced ?? false;
  win.matchMedia = () => reduced;
  win.location = { hash: overrides.hash ?? '' };
  win.scrollY = overrides.scroll ?? 0;
  win.innerWidth = overrides.width ?? 1280;
  win.innerHeight = overrides.height ?? 720;
  win.sessionStorage = {
    getItem(key) { if (storageFailure) throw new Error('Storage unavailable'); return storage.get(key); },
    setItem(key, value) { if (storageFailure) throw new Error('Storage unavailable'); storage.set(key, value); },
  };
  win.setTimeout = (callback, delay) => { timers.set(++nextTimer, { callback, delay }); return nextTimer; };
  win.clearTimeout = id => timers.delete(id);
  return {
    doc, win, reduced, intro, skip, home, artworks, artCalls, template, timers, storage,
    get homeFocusCount() { return homeFocusCount; },
    start() { initIntro({ doc, win, createArt }); },
    expire() { for (const { callback } of [...timers.values()]) callback(); },
    assertClean() {
      assert.equal(intro.hidden, true, 'The page is uncovered');
      assert.equal(artworks.length, 0, 'Temporary opening artwork is removed');
      assert.equal(timers.size, 0, 'The failsafe timer is cleared');
      for (const target of [intro, skip, win, doc, reduced]) assert.equal(target.listenerCount, 0, 'All temporary listeners are removed');
    },
  };
}

test('intro eligibility respects home, restored scroll, motion, visibility, and session history', () => {
  const eligible = { enhanced: true, reduced: false, hash: '', scroll: 0, seen: false, hidden: false };
  assert.equal(shouldPlayIntro(eligible), true);
  assert.equal(shouldPlayIntro({ ...eligible, hash: '#home', scroll: 1 }), true);
  for (const override of [
    { enhanced: false }, { reduced: true }, { hash: '#work' }, { hash: '#main' },
    { scroll: 2 }, { scroll: 900 }, { seen: true }, { hidden: true },
  ]) assert.equal(shouldPlayIntro({ ...eligible, ...override }), false, JSON.stringify(override));
});

test('ineligible loads do not cover the page or install temporary work', () => {
  for (const options of [{ enhanced: false }, { reduced: true }, { hash: '#contact' }, { scroll: 900 }, { hidden: true }]) {
    const env = environment(options);
    env.start();
    env.assertClean();
    assert.equal(env.storage.size, 0);
    assert.equal(env.artCalls.length, 0, 'Ineligible loads do not construct the opening');
  }
});

test('a finished opening removes its artwork and prevents a second intro in the session', () => {
  const env = environment();
  env.start();
  assert.equal(env.intro.hidden, false);
  assert.equal(env.artworks.length, 1);
  assert.equal(env.timers.size, 1);
  env.intro.emit('animationend', { animationName: 'draw-mark' });
  assert.equal(env.intro.hidden, false, 'Drawing completion must not reveal the page prematurely');
  env.intro.emit('animationend', { animationName: 'open-shutter' });
  env.assertClean();
  env.start();
  env.assertClean();
  assert.equal(env.artCalls.length, 1, 'A replay does not reconstruct the opening');
});

test('the artwork factory receives the current viewport and its instance is removed on cancellation', () => {
  const env = environment({ width: 320, height: 620 });
  env.start();
  assert.deepEqual(env.artCalls, [{ source: env.template, owner: env.doc, width: 320, height: 620 }]);
  assert.equal(env.artworks.length, 1);
  env.win.emit('resize');
  env.assertClean();
});

test('playback history for the replaced opening does not suppress the corrected version', () => {
  const env = environment();
  env.storage.set('tdc-intro-seen', '1');
  env.storage.set('tdc-intro-seams-v2-seen', '1');
  env.storage.set('tdc-intro-inner-lines-v3-seen', '1');
  env.start();
  assert.equal(env.intro.hidden, false);
  assert.equal(env.artworks.length, 1);
  env.win.emit('keydown', { key: 'Escape' });
  env.assertClean();
});

test('Tab cancels synchronously without preventing native keyboard navigation', () => {
  const env = environment();
  env.start();
  let prevented = false;
  env.win.emit('keydown', { key: 'Tab', preventDefault() { prevented = true; } });
  env.assertClean();
  assert.equal(prevented, false);
  assert.equal(env.homeFocusCount, 0, 'Focus outside the intro is preserved');
});

test('skip restores focus to Home when dismissing the focused intro', () => {
  const env = environment();
  env.start();
  env.doc.activeElement = env.skip;
  env.skip.emit('click');
  env.assertClean();
  assert.equal(env.doc.activeElement, env.home);
  assert.deepEqual(env.home.focusOptions, { preventScroll: true });
  env.skip.emit('click');
  env.expire();
  assert.equal(env.homeFocusCount, 1, 'Cleanup is idempotent');
});

test('focus entering site content cancels the cover while focus inside the intro does not', () => {
  const env = environment();
  env.start();
  env.doc.activeElement = env.skip;
  env.doc.emit('focusin', { target: env.skip });
  assert.equal(env.intro.hidden, false);
  const externalLink = {};
  env.doc.activeElement = externalLink;
  env.doc.emit('focusin', { target: externalLink });
  env.assertClean();
  assert.equal(env.doc.activeElement, externalLink);
  assert.equal(env.homeFocusCount, 0);
});

test('a missing animation completion still uncovers the site within the failsafe deadline', () => {
  const env = environment();
  env.start();
  const [{ delay }] = [...env.timers.values()];
  assert.ok(delay > 0 && delay <= 4000);
  env.expire();
  env.assertClean();
});

test('an artwork construction failure leaves the page uncovered without listeners or timers', () => {
  const env = environment({ artFailure: true });
  assert.doesNotThrow(() => env.start());
  env.assertClean();
  assert.equal(env.artCalls.length, 1);
  assert.equal(env.storage.size, 0, 'Failed construction is not recorded as playback');
});

test('unavailable session storage does not prevent the opening or its cleanup', () => {
  const env = environment({ storageFailure: true });
  assert.doesNotThrow(() => env.start());
  assert.equal(env.intro.hidden, false);
  env.expire();
  env.assertClean();
});

test('motion changes, hiding, navigation, and native interaction immediately uncover the site', () => {
  for (const event of ['pointerdown', 'wheel', 'touchstart', 'scroll', 'hashchange', 'resize', 'pagehide']) {
    const env = environment();
    env.start();
    env.win.emit(event);
    env.assertClean();
  }
  const motion = environment();
  motion.start();
  motion.reduced.matches = true;
  motion.reduced.emit('change');
  motion.assertClean();
  const visibility = environment();
  visibility.start();
  visibility.doc.hidden = true;
  visibility.doc.emit('visibilitychange');
  visibility.assertClean();
});
