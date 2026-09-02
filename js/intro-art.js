import { introGeometry } from './intro-math.js';

const namespace = 'http://www.w3.org/2000/svg';
const pointsAttribute = points => points.map(point => point.join(',')).join(' ');

export function createIntroArt(template, doc, width, height) {
  const geometry = introGeometry(width, height);
  const art = template.content.firstElementChild.cloneNode(true);
  art.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const defs = art.querySelector('defs');
  const lines = art.querySelector('#intro-logo-lines');
  function element(name, attributes, parent) {
    const node = doc.createElementNS(namespace, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    parent.append(node);
    return node;
  }
  geometry.seams.forEach(seam => {
    element('path', {
      class: 'intro-seam', pathLength: 1,
      d: `M${seam.from.join(' ')} L${seam.to.join(' ')}`,
    }, lines);
  });
  element('path', { class: 'intro-center', pathLength: 1, d: `M${geometry.opening.map(point => point.join(' ')).join(' L')}Z` }, lines);
  const openingPoints = pointsAttribute(geometry.opening);
  const gate = element('clipPath', { id: 'intro-reveal-clip', clipPathUnits: 'userSpaceOnUse' }, defs);
  element('polygon', {
    points: openingPoints, class: 'intro-gate',
    style: `transform-origin:${geometry.center[0]}px ${geometry.center[1]}px;--reveal-scale:${geometry.revealScale}`,
  }, gate);
  const mask = element('mask', { id: 'intro-curtain-mask', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width, height, style: 'mask-type:luminance' }, defs);
  element('rect', { width, height, fill: 'white' }, mask);
  const reveal = element('g', { 'clip-path': 'url(#intro-reveal-clip)' }, mask);
  element('rect', { width, height, fill: 'black' }, reveal);

  geometry.shutters.forEach((shutter, i) => {
    const points = pointsAttribute(shutter.points);
    const style = `--door-x:${shutter.travel[0]}px;--door-y:${shutter.travel[1]}px`;
    const group = element('g', { class: 'intro-shutter', style }, reveal);
    element('polygon', { points, fill: 'white', stroke: 'white', 'stroke-width': .6 }, group);
    const clip = element('clipPath', { id: `intro-piece-${i}`, clipPathUnits: 'userSpaceOnUse' }, defs);
    element('polygon', { points }, clip);
  });
  element('polygon', { points: openingPoints, fill: 'white', stroke: 'white', 'stroke-width': .6, class: 'intro-plug' }, reveal);
  element('rect', { width, height, class: 'intro-curtain', mask: 'url(#intro-curtain-mask)' }, art);
  geometry.shutters.forEach((shutter, i) => {
    const group = element('g', { class: 'intro-shutter intro-line-piece', style: `--door-x:${shutter.travel[0]}px;--door-y:${shutter.travel[1]}px` }, art);
    const clipped = element('g', { 'clip-path': `url(#intro-piece-${i})` }, group);
    element('use', { href: '#intro-logo-lines' }, clipped);
  });
  return art;
}
