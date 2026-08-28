import { clamp, interpolateGrid, lerp, progressFor, smoothstep } from './grid-math.js';

/** Scroll changes geometry, never the visitor's scroll position. */
export function initGrid() {
  const svg = document.querySelector('#grid-lines');
  const work = document.querySelector('.work');
  const stage = document.querySelector('.work-stage');
  if (!svg || !work || !stage) return;

  const vertical = [...svg.querySelectorAll('.grid-vertical line')];
  const horizontal = [...svg.querySelectorAll('.grid-horizontal line')];
  const projects = [...document.querySelectorAll('.project')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 901px) and (min-height: 680px)');
  let geometry;
  let frame = 0;
  let previousTime = 0;
  let currentScroll = scrollY;
  let enabled = false;

  function measure() {
    enabled = desktop.matches && !reduced.matches;
    document.documentElement.classList.toggle('motion-ready', enabled);
    projects.forEach(project => { project.style.transform = ''; });
    const width = document.documentElement.clientWidth;
    const height = innerHeight;
    const asX = x => x / width * 1000;
    const asY = y => y / height * 1000;
    const identity = document.querySelector('.hero-identity').getBoundingClientRect();
    const title = document.querySelector('#hero-title').getBoundingClientRect();
    const caption = document.querySelector('.wordmark-caption').getBoundingClientRect();
    const definition = document.querySelector('.hero-definition').getBoundingClientRect();
    const header = document.querySelector('.site-header').getBoundingClientRect();
    const grid = document.querySelector('.project-grid');
    const bounds = grid.getBoundingClientRect();
    const stageBounds = stage.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    const column = parseFloat(getComputedStyle(grid).gridTemplateColumns) || bounds.width / 2;
    const split = bounds.left + column;
    const gridTop = bounds.top - stageBounds.top;
    const workStart = work.getBoundingClientRect().top + scrollY;
    geometry = {
      home: {
        x: [60, asX(identity.left), 505, 585, 760, 940],
        y: [asY(header.height), asY(title.bottom + scrollY + 5),
          asY(caption.bottom + scrollY + 7), asY(definition.bottom + scrollY + 18), 900],
      },
      work: {
        x: [asX(bounds.left), asX((bounds.left + split) / 2), asX(split),
          asX(split + gap), asX((split + gap + bounds.right) / 2), asX(bounds.right)],
        y: [100, asY(gridTop), asY(gridTop + (bounds.height - gap) / 2),
          asY(gridTop + (bounds.height + gap) / 2), asY(gridTop + bounds.height)],
      },
      studio: { x: [60, 324, 500, 588, 764, 940], y: [100, 240, 440, 650, 900] },
      start: workStart - height * .85,
      formed: workStart + height * .42,
      release: workStart + work.offsetHeight - height,
      height,
    };
    currentScroll = scrollY;
    requestFrame();
  }

  function draw(y) {
    const { home, work: workGrid, studio, start, formed, release, height } = geometry;
    let grid = home;
    if (enabled) {
      grid = interpolateGrid(home, workGrid, smoothstep(progressFor(y, start, formed)));
      grid = interpolateGrid(grid, studio, smoothstep(progressFor(y, release, release + height * .8)));
      const unfold = smoothstep(progressFor(y, start + height * .35, formed));
      projects.forEach((project, index) => {
        const amount = smoothstep(clamp((unfold - index * .09) / (1 - index * .09)));
        const x = (index === 0 ? -1 : 1) * (1 - amount) * 36;
        project.style.transform = `translate3d(${x}px, ${(1 - amount) * (75 + index * 24)}px, 0)`;
      });
    }
    vertical.forEach((line, index) => {
      line.setAttribute('x1', grid.x[index]);
      line.setAttribute('x2', grid.x[index]);
    });
    horizontal.forEach((line, index) => {
      line.setAttribute('y1', grid.y[index]);
      line.setAttribute('y2', grid.y[index]);
    });
  }

  function tick(time) {
    frame = 0;
    if (document.hidden || !geometry) return;
    const delta = previousTime ? Math.min(time - previousTime, 64) : 16;
    previousTime = time;
    currentScroll = enabled ? lerp(currentScroll, scrollY, 1 - Math.exp(-delta / 75)) : scrollY;
    if (Math.abs(currentScroll - scrollY) < .2) currentScroll = scrollY;
    draw(currentScroll);
    if (currentScroll !== scrollY) requestFrame();
  }

  function requestFrame() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  addEventListener('scroll', requestFrame, { passive: true });
  addEventListener('resize', measure);
  addEventListener('pageshow', measure);
  reduced.addEventListener('change', measure);
  desktop.addEventListener('change', measure);
  document.addEventListener('visibilitychange', () => {
    previousTime = 0;
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else measure();
  });
  document.fonts.ready.then(measure);
  measure();
}
