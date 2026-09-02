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

function environment({ storageFailure = false, cloneFailure = false, ...overrides } = {}) {
  const doc = new Events();
  const win = new Events();
  const reduced = new Events();
  const intro = new Events();
  const skip = new Events();
  const doors = [];
  const timers = new Map();
  const storage = new Map();
  let nextTimer = 0;
  let homeFocusCount = 0;
  const home = { focus(options) { homeFocusCount++; doc.activeElement = home; home.focusOptions = options; } };
  intro.hidden = true;
  intro.contains = element => element === intro || element === skip || doors.includes(element);
  intro.insertBefore = door => doors.push(door);
  intro.querySelectorAll = () => [...doors];
  const template = { content: { firstElementChild: { cloneNode() {
    if (cloneFailure && doors.length === 1) throw new Error('Interrupted setup');
    const door = {
      classList: { add() {} },
      remove() { const index = doors.indexOf(door); if (index >= 0) doors.splice(index, 1); },
    };
    return door;
  } } } };
  doc.documentElement = { classList: { contains: () => overrides.enhanced ?? true } };
  doc.hidden = overrides.hidden ?? false;
  doc.activeElement = {};
  doc.querySelector = selector => ({ '.intro': intro, '#intro-door-template': template, '.skip-intro': skip, '.home-link': home })[selector];
  reduced.matches = overrides.reduced ?? false;
  win.matchMedia = () => reduced;
  win.location = { hash: overrides.hash ?? '' };
  win.scrollY = overrides.scroll ?? 0;
  win.sessionStorage = {
    getItem(key) { if (storageFailure) throw new Error('Storage unavailable'); return storage.get(key); },
    setItem(key, value) { if (storageFailure) throw new Error('Storage unavailable'); storage.set(key, value); },
  };
  win.setTimeout = (callback, delay) => { timers.set(++nextTimer, { callback, delay }); return nextTimer; };
  win.clearTimeout = id => timers.delete(id);
  return {
    doc, win, reduced, intro, skip, home, doors, timers, storage,
    get homeFocusCount() { return homeFocusCount; },
    start() { initIntro({ doc, win }); },
    expire() { for (const { callback } of [...timers.values()]) callback(); },
    assertClean() {
      assert.equal(intro.hidden, true, 'The page is uncovered');
      assert.equal(doors.length, 0, 'Temporary panels are removed');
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
  }
});

test('a finished opening removes panels and prevents a second intro in the session', () => {
  const env = environment();
  env.start();
  assert.equal(env.intro.hidden, false);
  assert.ok(env.doors.length > 0);
  assert.equal(env.timers.size, 1);
  env.intro.emit('animationend', { animationName: 'draw-logo' });
  assert.equal(env.intro.hidden, false, 'Drawing completion must not reveal the page prematurely');
  env.intro.emit('animationend', { animationName: 'open-door' });
  env.assertClean();
  env.start();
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

test('a partial setup failure removes already created panels and the timer', () => {
  const env = environment({ cloneFailure: true });
  assert.doesNotThrow(() => env.start());
  env.assertClean();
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
