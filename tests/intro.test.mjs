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
  const artworks = [];
  const artCalls = [];
  const timers = new Map();
  const frames = new Map();
  const storage = new Map();
  let nextTimer = 0;
  let nextFrame = 0;
  let storageAccesses = 0;
  let resolveFonts;
  let homeFocusCount = 0;
  const home = { focus(options) { homeFocusCount++; doc.activeElement = home; home.focusOptions = options; } };
  intro.hidden = true;
  intro.contains = element => element === intro || artworks.includes(element);
  intro.append = art => artworks.push(art);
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
  doc.prerendering = overrides.prerendering ?? false;
  doc.readyState = overrides.readyState ?? 'complete';
  if (overrides.waitForFonts) doc.fonts = { ready: new Promise(resolve => { resolveFonts = resolve; }) };
  doc.activeElement = {};
  doc.querySelector = selector => ({ '.intro': intro, '#intro-door-template': template, '.home-link': home })[selector];
  reduced.matches = overrides.reduced ?? false;
  win.matchMedia = () => reduced;
  win.location = { hash: overrides.hash ?? '' };
  win.scrollY = overrides.scroll ?? 0;
  win.innerWidth = overrides.width ?? 1280;
  win.innerHeight = overrides.height ?? 720;
  win.performance = { getEntriesByType() {
    if (overrides.navigationFailure) throw new Error('Navigation timing unavailable');
    return [{ type: overrides.reload ? 'reload' : overrides.restored ? 'back_forward' : 'navigate' }];
  } };
  if (overrides.frames) {
    win.requestAnimationFrame = callback => { frames.set(++nextFrame, callback); return nextFrame; };
    win.cancelAnimationFrame = id => frames.delete(id);
  }
  win.sessionStorage = {
    getItem(key) { storageAccesses++; if (storageFailure) throw new Error('Storage unavailable'); return storage.get(key); },
    setItem(key, value) { storageAccesses++; if (storageFailure) throw new Error('Storage unavailable'); storage.set(key, value); },
  };
  win.setTimeout = (callback, delay) => { timers.set(++nextTimer, { callback, delay }); return nextTimer; };
  win.clearTimeout = id => timers.delete(id);
  return {
    doc, win, reduced, intro, home, artworks, artCalls, template, timers, frames, storage, resolveFonts,
    get homeFocusCount() { return homeFocusCount; },
    get storageAccesses() { return storageAccesses; },
    start() { initIntro({ doc, win, createArt }); },
    expire() { for (const { callback } of [...timers.values()]) callback(); },
    runTimer(delay) { for (const { callback, delay: wait } of [...timers.values()]) if (delay === wait) callback(); },
    frame() { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); },
    showPage(properties = {}) { doc.readyState = 'complete'; win.emit('pageshow', properties); },
    assertClean() {
      assert.equal(intro.hidden, true, 'The page is uncovered');
      assert.equal(artworks.length, 0, 'Temporary opening artwork is removed');
      assert.equal(timers.size, 0, 'The failsafe timer is cleared');
      assert.equal(frames.size, 0, 'Pending startup frames are cancelled');
      for (const target of [intro, win, doc, reduced]) assert.equal(target.listenerCount, 0, 'All temporary listeners are removed');
    },
  };
}

test('intro eligibility respects home, reloads, restored scroll, motion, and visibility', () => {
  const eligible = { enhanced: true, reduced: false, hash: '', scroll: 0, hidden: false };
  assert.equal(shouldPlayIntro(eligible), true);
  assert.equal(shouldPlayIntro({ ...eligible, hash: '#home', scroll: 1 }), true);
  for (const override of [
    { enhanced: false }, { reduced: true }, { hash: '#work' }, { hash: '#main' },
    { scroll: 2 }, { scroll: 900 }, { hidden: true }, { restored: true },
  ]) assert.equal(shouldPlayIntro({ ...eligible, ...override }), false, JSON.stringify(override));
  assert.equal(shouldPlayIntro({ ...eligible, seen: true }), true, 'Old playback history is ignored');
  for (const hash of ['', '#home', '#work', '#studio', '#contact']) {
    assert.equal(shouldPlayIntro({ ...eligible, hash, scroll: 1800, reload: true }), true, hash);
  }
  for (const override of [{ enhanced: false }, { reduced: true }, { hidden: true }]) {
    assert.equal(shouldPlayIntro({ ...eligible, reload: true, ...override }), false);
  }
});

test('ineligible loads do not cover the page or install temporary work', () => {
  for (const options of [{ enhanced: false }, { reduced: true }, { hash: '#contact' }, { scroll: 900 }, { hidden: true }, { restored: true }]) {
    const env = environment(options);
    env.start();
    env.assertClean();
    assert.equal(env.storage.size, 0);
    assert.equal(env.artCalls.length, 0, 'Ineligible loads do not construct the opening');
  }
});

test('a finished opening removes its artwork and guards duplicate initialization in one document', () => {
  const env = environment();
  env.start();
  assert.equal(env.intro.hidden, false);
  assert.equal(env.artworks.length, 1);
  assert.equal(env.timers.size, 1);
  env.start();
  assert.equal(env.artCalls.length, 1, 'Duplicate active initialization does not add another opening');
  env.intro.emit('animationend', { animationName: 'draw-mark' });
  assert.equal(env.intro.hidden, false, 'Drawing completion must not reveal the page prematurely');
  env.intro.emit('animationend', { animationName: 'open-shutter' });
  env.assertClean();
  env.start();
  env.assertClean();
  assert.equal(env.artCalls.length, 1, 'Duplicate initialization does not replay within one document');
});

test('the artwork factory receives the current viewport and its instance is removed on cancellation', () => {
  const env = environment({ width: 320, height: 620 });
  env.start();
  assert.deepEqual(env.artCalls, [{ source: env.template, owner: env.doc, width: 320, height: 620 }]);
  assert.equal(env.artworks.length, 1);
  env.win.emit('resize');
  env.assertClean();
});

test('stored playback history does not suppress a new eligible document or any full reload', () => {
  const env = environment();
  env.storage.set('tdc-intro-seen', '1');
  env.storage.set('tdc-intro-seams-v2-seen', '1');
  env.storage.set('tdc-intro-inner-lines-v3-seen', '1');
  env.storage.set('tdc-intro-edge-lines-v4-seen', '1');
  env.start();
  assert.equal(env.intro.hidden, false);
  assert.equal(env.artworks.length, 1);
  assert.equal(env.storageAccesses, 0, 'Playback does not read or write session storage');
  env.win.emit('keydown', { key: 'Escape' });
  env.assertClean();
  for (const hash of ['', '#home', '#work', '#studio', '#contact']) {
    const reload = environment({ reload: true, hash, scroll: 1800, storageFailure: true });
    reload.start();
    assert.equal(reload.intro.hidden, false, `${hash} reload constructs the opening`);
    assert.equal(reload.artCalls.length, 1);
    assert.equal(reload.storageAccesses, 0);
    assert.equal(reload.win.location.hash, hash);
    assert.equal(reload.win.scrollY, 1800, 'The target page position is preserved');
    reload.expire();
    reload.assertClean();
  }
});

test('reload startup waits for page restoration and fonts before two animation frames', async () => {
  const env = environment({ reload: true, hash: '#work', scroll: 720, readyState: 'interactive', frames: true, waitForFonts: true });
  env.start();
  assert.equal(env.intro.hidden, true);
  assert.equal(env.artCalls.length, 0);
  env.win.scrollY = 900;
  env.win.emit('scroll');
  env.doc.emit('focusin', { target: {} });
  env.showPage();
  env.win.emit('scroll'); // The grid's pageshow handler restores its scene.
  assert.equal(env.frames.size, 0, 'Initial font measurement has not settled');
  env.resolveFonts();
  await Promise.resolve();
  assert.equal(env.frames.size, 1);
  env.frame();
  assert.equal(env.artCalls.length, 0, 'One frame leaves time for queued restoration');
  env.win.emit('scroll');
  env.frame();
  assert.equal(env.intro.hidden, false);
  assert.equal(env.artCalls.length, 1);
  assert.equal(env.win.location.hash, '#work');
  assert.equal(env.win.scrollY, 900);
  env.win.emit('scroll');
  env.assertClean();
});

test('the prepaint cover stays up through restoration and hands off only to opaque artwork', async () => {
  const env = environment({ reload: true, readyState: 'interactive', frames: true, waitForFonts: true });
  let covered = true;
  env.win.tdcIntroStartup = {
    cancelled: false,
    release() {
      assert.equal(env.intro.hidden, false, 'Artwork is visible before removing the prepaint cover');
      assert.equal(env.artworks.length, 1);
      covered = false;
    },
  };
  env.start();
  assert.equal(covered, true);
  env.showPage();
  env.resolveFonts();
  await Promise.resolve();
  env.frame();
  assert.equal(covered, true);
  env.frame();
  assert.equal(covered, false);
  env.win.tdcIntroStartup.release = () => { covered = false; };
  env.expire();
  env.assertClean();
});

test('input or a failure deadline before module startup prevents a delayed opening', () => {
  const env = environment();
  let released = false;
  env.win.tdcIntroStartup = { cancelled: true, release() { released = true; } };
  env.start();
  assert.equal(released, true);
  assert.equal(env.artCalls.length, 0);
  env.assertClean();
  const pending = environment({ frames: true });
  pending.win.tdcIntroStartup = { cancelled: false, release() {} };
  pending.start();
  pending.win.tdcIntroStartup.cancelled = true;
  pending.frame();
  pending.frame();
  assert.equal(pending.artCalls.length, 0);
  pending.assertClean();
});

test('font readiness has a short fallback and a late resolution cannot replay the opening', async () => {
  const env = environment({ reload: true, frames: true, waitForFonts: true });
  env.start();
  assert.equal(env.frames.size, 0);
  env.runTimer(150);
  env.frame();
  env.frame();
  assert.equal(env.intro.hidden, false);
  assert.equal(env.artCalls.length, 1);
  env.resolveFonts();
  await Promise.resolve();
  assert.equal(env.frames.size, 0);
  assert.equal(env.artCalls.length, 1);
  env.expire();
  env.assertClean();
});

test('pending startup is cancelled immediately by input, navigation, resize, or hiding', async () => {
  for (const event of ['keydown', 'pointerdown', 'wheel', 'touchstart', 'hashchange', 'resize', 'pagehide']) {
    const env = environment({ reload: true, readyState: 'interactive', frames: true, waitForFonts: true });
    env.start();
    env.win.emit(event);
    env.showPage();
    env.resolveFonts();
    await Promise.resolve();
    env.frame();
    env.frame();
    env.assertClean();
    assert.equal(env.artCalls.length, 0, event);
  }
  const hidden = environment({ reload: true, frames: true });
  hidden.start();
  hidden.doc.hidden = true;
  hidden.doc.emit('visibilitychange');
  hidden.frame();
  hidden.assertClean();
});

test('a pending load or animation frame cannot retain listeners past its startup deadline', () => {
  for (const options of [{ readyState: 'interactive' }, { frames: true }]) {
    const env = environment({ reload: true, ...options });
    env.start();
    env.expire();
    env.showPage();
    env.frame();
    env.assertClean();
    assert.equal(env.artCalls.length, 0);
  }
});

test('back-forward cache restoration does not play a pending reload opening', () => {
  const env = environment({ reload: true, readyState: 'interactive', frames: true });
  env.start();
  env.showPage({ persisted: true });
  env.frame();
  env.assertClean();
  assert.equal(env.artCalls.length, 0);
});

test('startup rechecks eligibility and handles unavailable timing or animation scheduling', () => {
  const changed = environment({ frames: true });
  changed.start();
  changed.win.scrollY = 900;
  changed.frame();
  changed.frame();
  changed.assertClean();
  assert.equal(changed.artCalls.length, 0);
  const timing = environment({ navigationFailure: true });
  assert.doesNotThrow(() => timing.start());
  assert.equal(timing.intro.hidden, false);
  timing.expire();
  timing.assertClean();
  const frameFailure = environment({ frames: true });
  frameFailure.win.requestAnimationFrame = () => { throw new Error('Scheduling unavailable'); };
  assert.doesNotThrow(() => frameFailure.start());
  frameFailure.assertClean();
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

test('Escape dismisses without a visible control or focus change and cleanup is idempotent', () => {
  const env = environment();
  env.start();
  const focused = env.doc.activeElement;
  env.win.emit('keydown', { key: 'Escape' });
  env.assertClean();
  assert.equal(env.doc.activeElement, focused);
  env.win.emit('keydown', { key: 'Escape' });
  env.expire();
  env.assertClean();
  assert.equal(env.homeFocusCount, 0);
});

test('focus entering site content cancels the cover while focus inside the intro does not', () => {
  const env = environment();
  env.start();
  env.doc.activeElement = env.artworks[0];
  env.doc.emit('focusin', { target: env.artworks[0] });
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

test('a prerendered home visit waits for foreground activation and plays exactly once', () => {
  for (const visibilityFirst of [false, true]) {
    const env = environment({ hidden: true, prerendering: true, frames: true });
    env.start();
    env.start();
    assert.equal(env.artCalls.length, 0);
    assert.equal(env.timers.size, 0, 'The intro deadline must not run in the hidden preview');
    if (visibilityFirst) {
      env.doc.hidden = false;
      env.doc.emit('visibilitychange');
      assert.equal(env.frames.size, 0);
      env.doc.prerendering = false;
      env.doc.emit('prerenderingchange');
    } else {
      env.doc.prerendering = false;
      env.doc.emit('prerenderingchange');
      assert.equal(env.frames.size, 0);
      env.doc.hidden = false;
      env.doc.emit('visibilitychange');
    }
    env.frame();
    env.frame();
    assert.equal(env.intro.hidden, false);
    assert.equal(env.artCalls.length, 1);
    env.doc.emit('prerenderingchange');
    env.intro.emit('animationend', { animationName: 'open-shutter' });
    env.assertClean();
  }
});

test('activation still honors deep links and reduced motion; discarded previews clean up', () => {
  for (const options of [{ hash: '#work' }, { reduced: true }]) {
    const env = environment({ hidden: true, prerendering: true, ...options });
    env.start();
    env.doc.prerendering = false;
    env.doc.hidden = false;
    env.doc.emit('prerenderingchange');
    env.assertClean();
    assert.equal(env.artCalls.length, 0);
  }
  const discarded = environment({ hidden: true, prerendering: true });
  discarded.start();
  discarded.win.emit('pagehide');
  discarded.assertClean();
});
