// Run before the page can paint; the module keeps restoration and artwork work deferred.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let navigation;
  try { navigation = performance.getEntriesByType('navigation')[0]?.type; } catch { /* Optional timing API. */ }
  const eligible = matchMedia('(min-width: 320px) and (min-height: 620px)').matches && !reduced.matches &&
    (!document.hidden || document.prerendering) &&
    navigation !== 'back_forward' &&
    (navigation === 'reload' || ((!location.hash || location.hash === '#home') && scrollY < 2));
  let timer;
  const removers = [];
  const startup = window.tdcIntroStartup = {
    cancelled: !eligible,
    release() {
      clearTimeout(timer);
      root.classList.remove('intro-pending');
      removers.splice(0).forEach(remove => remove());
    },
    cancel() {
      startup.cancelled = true;
      startup.release();
    },
  };
  if (!eligible) return;
  function on(target, event, handler, options) {
    target.addEventListener(event, handler, options);
    removers.push(() => target.removeEventListener(event, handler, options));
  }
  function deadline() {
    if (document.hidden || document.prerendering || timer) return;
    // A missing/broken module must never leave a black page or play a late opening.
    timer = setTimeout(startup.cancel, 3900);
  }
  root.classList.add('intro-pending');
  for (const event of ['keydown', 'pointerdown', 'wheel', 'touchstart']) on(window, event, startup.cancel, { passive: true, capture: true });
  for (const event of ['hashchange', 'resize', 'pagehide']) on(window, event, startup.cancel);
  on(reduced, 'change', startup.cancel);
  on(document, 'visibilitychange', () => {
    if (document.hidden && !document.prerendering) startup.cancel();
    else deadline();
  });
  on(document, 'prerenderingchange', deadline);
  deadline();
})();
