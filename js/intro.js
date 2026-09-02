const SESSION_KEY = 'tdc-intro-seen';

export function shouldPlayIntro({ enhanced, reduced, hash, scroll, seen, hidden }) {
  return enhanced && !reduced && (!hash || hash === '#home') && scroll < 2 && !seen && !hidden;
}

export function initIntro({ doc = document, win = window } = {}) {
  const intro = doc.querySelector('.intro');
  const template = doc.querySelector('#intro-door-template');
  const skip = doc.querySelector('.skip-intro');
  if (!intro || !template || !skip) return;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let seen = false;
  try { seen = win.sessionStorage.getItem(SESSION_KEY) === '1'; } catch { /* Storage is optional. */ }
  if (!shouldPlayIntro({
    enhanced: doc.documentElement.classList.contains('scenes-ready'),
    reduced: reduced.matches, hash: win.location.hash, scroll: win.scrollY, seen, hidden: doc.hidden,
  })) return;

  let finished = false;
  let timer;
  const removers = [];
  function on(target, event, handler, options) {
    target.addEventListener(event, handler, options);
    removers.push(() => target.removeEventListener(event, handler, options));
  }
  function finish() {
    if (finished) return;
    finished = true;
    win.clearTimeout(timer);
    const hadFocus = intro.contains(doc.activeElement);
    if (hadFocus) doc.querySelector('.home-link')?.focus({ preventScroll: true });
    intro.hidden = true;
    removers.forEach(remove => remove());
    intro.querySelectorAll('.intro-door').forEach(door => door.remove());
  }

  // A broken or unsupported animation cannot leave a curtain over the page.
  timer = win.setTimeout(finish, 3200);
  try {
    for (const direction of ['top', 'right', 'bottom', 'left']) {
      const door = template.content.firstElementChild.cloneNode(true);
      door.classList.add(`intro-door-${direction}`);
      intro.insertBefore(door, skip);
    }
    on(intro, 'animationend', event => {
      if (event.animationName === 'open-door') finish();
    });
    on(skip, 'click', finish);
    // Finish before Tab/focus or a native scrolling gesture reaches the site.
    on(win, 'keydown', finish, true);
    on(win, 'pointerdown', finish, true);
    on(win, 'wheel', finish, { passive: true });
    on(win, 'touchstart', finish, { passive: true });
    on(win, 'scroll', finish, { passive: true });
    on(win, 'hashchange', finish);
    on(win, 'resize', finish);
    on(win, 'pagehide', finish);
    on(doc, 'focusin', event => { if (!intro.contains(event.target)) finish(); });
    on(doc, 'visibilitychange', () => { if (doc.hidden) finish(); });
    on(reduced, 'change', finish);
    intro.hidden = false;
    try { win.sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* Still works without storage. */ }
  } catch {
    finish();
  }
}
