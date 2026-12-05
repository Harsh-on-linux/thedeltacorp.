import { clamp, interpolateGrid, lerp } from './grid-math.js';
import { sceneState } from './scene-math.js';
import { brandPlacement } from './brand-math.js';
import { createTextMotion } from './text-motion.js';

// Full-page rules retain the reference's quiet grid, with our own proportions.
export const desktopGrids = [
  { x: [240, 640, 810, 940], y: [120, 380, 500, 870] },
  { x: [70, 530, 730, 930], y: [160, 180, 515, 850] },
  { x: [70, 350, 890, 970], y: [120, 200, 530, 850] },
  { x: [70, 620, 760, 940], y: [120, 260, 710, 850] },
];
export const mobileGrids = [
  { x: [70, 170, 830, 930], y: [120, 360, 520, 870] },
  { x: [70, 170, 830, 930], y: [240, 446.667, 653.333, 860] },
  { x: [70, 100, 900, 930], y: [160, 360, 560, 870] },
  { x: [70, 830, 900, 930], y: [120, 320, 740, 870] },
];

export function initGrid() {
  const flow = document.querySelector('.scene-flow');
  const stage = document.querySelector('.scene-stage');
  const scenes = [...document.querySelectorAll('.scene')];
  const vertical = [...document.querySelectorAll('.grid-vertical line')];
  const horizontal = [...document.querySelectorAll('.grid-horizontal line')];
  const brand = document.querySelector('.brand-mark');
  const traveler = document.querySelector('.grid-brand');
  const home = document.querySelector('.home-link');
  const rootStyle = document.documentElement.style;
  if (!flow || !stage || !scenes.length || vertical.length !== 4 || horizontal.length !== 4) return;
  const textMotion = createTextMotion(scenes);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const suitable = matchMedia('(min-width: 320px) and (min-height: 620px)');
  const portrait = matchMedia('(max-width: 767px)');
  const links = [...document.querySelectorAll('a[href^="#"]')].filter(link => scenes.some(scene => `#${scene.id}` === link.hash));
  const navLinks = [...document.querySelectorAll('.site-header a')];
  let enabled = false;
  let measured = false;
  let start = 0;
  let step = innerHeight;
  let position = 0;
  let frame = 0;
  let lastTime = 0;
  let focusTarget = null;
  let accessibleScene = -1;
  let brandOrigin;
  let homeOrigin;
  let stageSize;

  function setAccess(index) {
    if (accessibleScene === index) return;
    scenes.forEach((scene, i) => {
      const active = i === index;
      // Move focus before making its former scene inert; never focus on scroll.
      if (!active && scene.contains(document.activeElement)) {
        document.querySelector('.home-link').focus({ preventScroll: true });
      }
      scene.inert = !active;
      scene.setAttribute('aria-hidden', String(!active));
    });
    accessibleScene = index;
  }

  function draw() {
    const state = sceneState(position, scenes.length);
    const geometry = portrait.matches ? mobileGrids : desktopGrids;
    const grid = interpolateGrid(geometry[state.from], geometry[state.to], state.gridProgress);
    vertical.forEach((line, i) => {
      line.setAttribute('x1', grid.x[i]);
      line.setAttribute('x2', grid.x[i]);
    });
    horizontal.forEach((line, i) => {
      line.setAttribute('y1', grid.y[i]);
      line.setAttribute('y2', grid.y[i]);
    });
    if (brandOrigin) {
      const placement = brandPlacement({
        grid, ...stageSize, origin: brandOrigin,
        progress: state.from === 0 ? state.gridProgress : 1, compact: portrait.matches,
      });
      rootStyle.setProperty('--brand-x', `${placement.x}px`);
      rootStyle.setProperty('--brand-y', `${placement.y}px`);
      rootStyle.setProperty('--brand-size', `${placement.size}px`);
      rootStyle.setProperty('--home-label-opacity', 1 - placement.progress);
      rootStyle.setProperty('--home-x', `${(placement.dockX - homeOrigin.x) * placement.progress}px`);
      rootStyle.setProperty('--home-y', `${(placement.dockY - homeOrigin.y) * placement.progress}px`);
    }
    scenes.forEach((scene, i) => {
      const opacity = state.opacities[i];
      scene.style.opacity = opacity;
      scene.classList.toggle('is-visible', opacity > .001);
    });
    textMotion.render(position);
    const visible = state.opacities.findIndex(opacity => opacity > .5);
    setAccess(visible);
    navLinks.forEach(link => {
      if (link.hash === `#${scenes[state.active].id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (focusTarget !== null && state.opacities[focusTarget] > .99 && Math.abs(position - focusTarget) < .01) {
      scenes[focusTarget].focus({ preventScroll: true });
      focusTarget = null;
    }
  }

  function tick(time) {
    frame = 0;
    if (!enabled || document.hidden) return;
    const target = clamp((scrollY - start) / step, 0, scenes.length - 1);
    const delta = lastTime ? Math.min(time - lastTime, 64) : 16;
    lastTime = time;
    position = lerp(position, target, 1 - Math.exp(-delta / 65));
    if (Math.abs(position - target) < .0005) position = target;
    draw();
    if (position !== target) requestFrame();
  }

  function requestFrame() {
    if (!frame && enabled && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function measure() {
    const previous = enabled;
    const ratio = measured ? clamp((scrollY - start) / step, 0, scenes.length - 1) : 0;
    const nearest = !previous && measured ? scenes.reduce((best, scene, index) =>
      Math.abs(scene.getBoundingClientRect().top) < Math.abs(scenes[best].getBoundingClientRect().top) ? index : best, 0) : 0;
    enabled = suitable.matches && !reduced.matches;
    document.documentElement.classList.toggle('scenes-ready', enabled);
    accessibleScene = null;
    if (enabled) {
      start = flow.getBoundingClientRect().top + scrollY;
      step = (flow.offsetHeight - stage.offsetHeight) / (scenes.length - 1);
      if (brand && traveler && home) {
        rootStyle.setProperty('--home-x', '0px');
        rootStyle.setProperty('--home-y', '0px');
        const markRect = brand.getBoundingClientRect();
        const homeRect = home.getBoundingClientRect();
        const stageRect = stage.getBoundingClientRect();
        brandOrigin = { x: markRect.left, y: markRect.top - stageRect.top, size: markRect.width };
        homeOrigin = { x: homeRect.left + homeRect.width / 2, y: homeRect.top + homeRect.height / 2 };
        stageSize = { width: stageRect.width, height: stageRect.height };
      }
      if (measured) scrollTo({ top: start + (previous ? ratio : nearest) * step, behavior: 'instant' });
      position = clamp((scrollY - start) / step, 0, scenes.length - 1);
      draw();
    } else {
      brandOrigin = null;
      textMotion.render(position, false);
      cancelAnimationFrame(frame);
      frame = 0;
      scenes.forEach(scene => {
        scene.inert = false;
        scene.removeAttribute('aria-hidden');
        scene.style.opacity = '';
        scene.classList.remove('is-visible');
      });
      navLinks.forEach(link => link.removeAttribute('aria-current'));
      if (previous) scenes[Math.round(ratio)].scrollIntoView({ behavior: 'instant', block: 'start' });
    }
    measured = true;
  }

  function navigate(index, instant = false, focus = true) {
    if (!enabled) return;
    focusTarget = focus ? index : null;
    scrollTo({ top: start + step * index, behavior: instant ? 'instant' : 'smooth' });
    if (instant) { position = index; draw(); }
    requestFrame();
  }

  links.forEach(link => link.addEventListener('click', event => {
    if (!enabled || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const index = scenes.findIndex(scene => `#${scene.id}` === link.hash);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    navigate(index);
  }));
  addEventListener('hashchange', () => {
    const index = scenes.findIndex(scene => `#${scene.id}` === location.hash);
    if (index >= 0) navigate(index);
  });
  addEventListener('scroll', requestFrame, { passive: true });
  addEventListener('resize', measure);
  addEventListener('pageshow', event => {
    measure();
    // A fresh load can restore native scroll after the module's first draw.
    // Reapply its deep link once; BFCache restores and resizes keep their place.
    if (!event.persisted) {
      const index = scenes.findIndex(scene => `#${scene.id}` === location.hash);
      if (index >= 0) navigate(index, true, false);
    }
  });
  reduced.addEventListener('change', measure);
  suitable.addEventListener('change', measure);
  portrait.addEventListener('change', measure);
  document.fonts?.ready.then(measure);
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else requestFrame();
  });
  measure();
  const initial = scenes.findIndex(scene => `#${scene.id}` === location.hash);
  if (initial >= 0) navigate(initial, true, false);
  return {
    settle(id) {
      const index = scenes.findIndex(scene => scene.id === id);
      if (index >= 0) navigate(index, true, false);
    },
  };
}
