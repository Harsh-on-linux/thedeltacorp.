import { clamp, lerp } from './grid-math.js';
import { interpolatePoints, sceneState } from './scene-math.js';

// Every scene reuses the same contour and two dividers, with matching vertices.
const desktopFrames = [
  [[70,210,400,210,400,140,930,140,930,850,70,850,70,210], [700,140,700,360,930,360], [70,740,380,740,380,850]],
  [[70,180,530,180,530,180,930,180,930,850,70,850,70,180], [530,180,530,515,930,515], [70,850,530,850,530,515]],
  [[70,200,350,200,350,200,930,200,930,850,70,850,70,200], [350,200,350,850,350,850], [350,530,650,530,930,530]],
  [[70,260,620,260,620,140,930,140,930,850,70,850,70,260], [620,140,620,420,930,420], [70,750,620,750,620,850]],
];
const mobileFrames = [
  [[70,190,350,190,350,160,930,160,930,870,70,870,70,190], [350,160,350,400,930,400], [70,740,520,740,520,870]],
  [[70,240,500,240,500,240,930,240,930,860,70,860,70,240], [70,446.667,500,446.667,930,446.667], [70,653.333,500,653.333,930,653.333]],
  [[70,160,450,160,450,160,930,160,930,870,70,870,70,160], [70,360,500,360,930,360], [70,560,500,560,930,560]],
  [[70,320,550,320,550,160,930,160,930,870,70,870,70,320], [550,160,550,320,930,320], [70,740,550,740,550,870]],
];

function pathData(points) {
  if (points.length === 6) {
    const [x1, y1, x2, y2, x3, y3] = points.map(value => value.toFixed(3));
    return `M${x1} ${y1} H${x2} V${y2} H${x3} V${y3}`;
  }
  return points.reduce((path, value, index) => index % 2 ? path :
    `${path}${index ? ' L' : 'M'}${value.toFixed(3)} ${points[index + 1].toFixed(3)}`, '');
}

export function initGrid() {
  const flow = document.querySelector('.scene-flow');
  const stage = document.querySelector('.scene-stage');
  const scenes = [...document.querySelectorAll('.scene')];
  const paths = ['frame-outline', 'frame-upper', 'frame-lower'].map(id => document.getElementById(id));
  if (!flow || !stage || !scenes.length || paths.some(path => !path)) return;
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
    const geometry = portrait.matches ? mobileFrames : desktopFrames;
    paths.forEach((path, i) => path.setAttribute('d', pathData(interpolatePoints(
      geometry[state.from][i], geometry[state.to][i], state.gridProgress))));
    scenes.forEach((scene, i) => {
      const opacity = state.opacities[i];
      scene.style.opacity = opacity;
      scene.classList.toggle('is-visible', opacity > .001);
    });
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
      if (measured) scrollTo({ top: start + (previous ? ratio : nearest) * step, behavior: 'instant' });
      position = clamp((scrollY - start) / step, 0, scenes.length - 1);
      draw();
    } else {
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
  addEventListener('pageshow', measure);
  reduced.addEventListener('change', measure);
  suitable.addEventListener('change', measure);
  portrait.addEventListener('change', measure);
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else requestFrame();
  });
  measure();
  const initial = scenes.findIndex(scene => `#${scene.id}` === location.hash);
  if (initial >= 0) navigate(initial, true, false);
}
