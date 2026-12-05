import { createIntroArt } from './intro-art.js';

// Initialization belongs to this document, rather than a persisted tab session.
const initialized = new WeakSet();

export function shouldPlayIntro({ enhanced, reduced, hash, scroll, hidden, reload = false, restored = false }) {
  return enhanced && !reduced && !hidden && !restored && (reload || ((!hash || hash === '#home') && scroll < 2));
}

export function initIntro({ doc = document, win = window, createArt = createIntroArt } = {}) {
  const startup = win.tdcIntroStartup;
  const intro = doc.querySelector('.intro');
  const template = doc.querySelector('#intro-door-template');
  if (!intro || !template || startup?.cancelled) { startup?.release(); return; }
  if (initialized.has(intro)) return;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  // Chrome can run this module while pre-opening an address-bar suggestion.
  // That document is hidden until activation; don't spend its intro offscreen.
  if (doc.prerendering) {
    if (reduced.matches) { startup?.release(); return; }
    initialized.add(intro);
    function stopWaiting() {
      doc.removeEventListener('prerenderingchange', activate);
      doc.removeEventListener('visibilitychange', activate);
      win.removeEventListener('pagehide', stopWaiting);
      if (doc.prerendering || doc.hidden) startup?.cancel();
    }
    function activate() {
      // Browsers can update activation and visibility in either order.
      if (doc.prerendering || doc.hidden) return;
      stopWaiting();
      initialized.delete(intro);
      initIntro({ doc, win, createArt });
    }
    doc.addEventListener('prerenderingchange', activate);
    doc.addEventListener('visibilitychange', activate);
    win.addEventListener('pagehide', stopWaiting);
    return;
  }
  let navigation;
  try { navigation = win.performance?.getEntriesByType?.('navigation')?.[0]?.type; } catch { /* Navigation timing is optional. */ }
  const eligible = () => shouldPlayIntro({
    enhanced: doc.documentElement.classList.contains('scenes-ready'),
    reduced: reduced.matches, hash: win.location.hash, scroll: win.scrollY, hidden: doc.hidden,
    reload: navigation === 'reload', restored: navigation === 'back_forward',
  });
  if (!eligible()) { startup?.release(); return; }
  initialized.add(intro);

  let finished = false;
  let queued = false;
  let loading = false;
  let timer;
  let startupTimer;
  let fontTimer;
  let frame = 0;
  const removers = [];
  function on(target, event, handler, options) {
    target.addEventListener(event, handler, options);
    removers.push(() => target.removeEventListener(event, handler, options));
  }
  function finish() {
    if (finished) return;
    finished = true;
    win.clearTimeout(timer);
    win.clearTimeout(startupTimer);
    win.clearTimeout(fontTimer);
    if (frame) win.cancelAnimationFrame?.(frame);
    frame = 0;
    intro.hidden = true;
    startup?.release();
    removers.forEach(remove => remove());
    intro.querySelectorAll('.intro-art').forEach(art => art.remove());
  }

  function start() {
    frame = 0;
    if (finished) return;
    if (startup?.cancelled || !eligible()) { finish(); return; }
    win.clearTimeout(startupTimer);
    win.clearTimeout(fontTimer);
    // A broken animation cannot leave a curtain over the page.
    timer = win.setTimeout(finish, 3900);
    try {
      const art = createArt(template, doc, win.innerWidth, win.innerHeight);
      intro.append(art);
      on(intro, 'animationend', event => {
        if (event.animationName === 'open-shutter') finish();
      });
      // Initial browser/grid scroll and focus restoration have settled now.
      on(win, 'scroll', finish, { passive: true });
      on(doc, 'focusin', event => { if (!intro.contains(event.target)) finish(); });
      intro.hidden = false;
      // The SVG starts fully opaque. Hand off in the same task, with no exposed frame.
      startup?.release();
    } catch {
      finish();
    }
  }

  function queueStart() {
    if (finished || queued) return;
    queued = true;
    win.clearTimeout(fontTimer);
    if (typeof win.requestAnimationFrame !== 'function' || typeof win.cancelAnimationFrame !== 'function') {
      start();
      return;
    }
    function afterFrame(callback) {
      try { frame = win.requestAnimationFrame(callback); } catch { finish(); }
    }
    afterFrame(() => { if (!finished) afterFrame(start); });
  }

  function ready(event) {
    if (event?.persisted) { finish(); return; }
    if (finished || loading) return;
    loading = true;
    const fonts = doc.fonts?.ready;
    if (fonts?.then) {
      // Font-driven grid measurement runs before these callbacks. Never hold
      // startup indefinitely if a font implementation does not settle.
      fontTimer = win.setTimeout(queueStart, 150);
      fonts.then(queueStart, queueStart);
    } else queueStart();
  }

  // User input cancels pending startup as well as visible playback.
  on(win, 'keydown', finish, true);
  on(win, 'pointerdown', finish, true);
  on(win, 'wheel', finish, { passive: true });
  on(win, 'touchstart', finish, { passive: true });
  on(win, 'hashchange', finish);
  on(win, 'resize', finish);
  on(win, 'pagehide', finish);
  on(doc, 'visibilitychange', () => { if (doc.hidden) finish(); });
  on(reduced, 'change', finish);
  on(win, 'pageshow', ready);
  startupTimer = win.setTimeout(finish, 3900);
  if (doc.readyState === 'complete' || !doc.readyState) ready();
}
