import { textUnitState } from './text-motion-math.js';

const targets = [
  'h1', 'h2', 'h3', '.home-description', '.scroll-link', '.work-heading p',
  '.project-caption > span', '.studio-heading p', '.studio-copy', '.team dt',
  '.team dd', '.contact-label', '.email-link', '.copy-email', '.github-link', '.copyright',
].join(', ');

function prepareText(element, doc) {
  if (element.classList.contains('text-motion')) return null;
  const originalNodes = [...element.childNodes];
  if (!originalNodes.some(node => node.textContent.trim())) return null;
  const original = doc.createElement('span');
  original.className = 'text-original';
  const visual = doc.createElement('span');
  visual.className = 'text-visual';
  visual.setAttribute('aria-hidden', 'true');
  const letters = /^H[123]$/.test(element.tagName);
  const units = [];

  function appendVisual(node, parent) {
    if (node.nodeType !== 3) {
      if (node.tagName === 'BR') parent.append(doc.createElement('br'));
      else for (const child of node.childNodes) appendVisual(child, parent);
      return;
    }
    for (const token of node.textContent.split(/(\s+)/)) {
      if (!token) continue;
      if (/^\s+$/.test(token)) {
        parent.append(doc.createTextNode(token));
        continue;
      }
      const word = doc.createElement('span');
      word.className = 'text-word';
      for (const text of letters ? Array.from(token) : [token]) {
        const unit = doc.createElement('span');
        unit.className = 'text-unit';
        unit.textContent = text;
        units.push(unit);
        word.append(unit);
      }
      parent.append(word);
    }
  }

  for (const node of originalNodes) appendVisual(node, visual);
  original.append(...originalNodes);
  element.append(original, visual);
  element.classList.add('text-motion');
  return { units, distance: element.classList.contains('wordmark') ? .4 : .55, previous: [] };
}

export function createTextMotion(scenes, { doc = document } = {}) {
  const groups = scenes.map(scene => [...scene.querySelectorAll(targets)]
    .map(element => prepareText(element, doc)).filter(Boolean));
  let active = false;

  return {
    render(position, enabled = true) {
      if (!enabled) {
        if (active) for (const scene of groups) for (const group of scene) {
          for (const unit of group.units) {
            unit.style.removeProperty('--text-y');
            unit.style.removeProperty('--text-opacity');
          }
          group.previous = [];
        }
        active = false;
        return;
      }
      active = true;
      groups.forEach((scene, sceneIndex) => scene.forEach(group => {
        group.units.forEach((unit, index) => {
          const state = textUnitState({
            position, scene: sceneIndex, unit: index, units: group.units.length,
            scenes: scenes.length, distance: group.distance,
          });
          const value = `${state.y.toFixed(4)},${state.opacity.toFixed(4)}`;
          if (group.previous[index] === value) return;
          unit.style.setProperty('--text-y', state.y.toFixed(4));
          unit.style.setProperty('--text-opacity', state.opacity.toFixed(4));
          group.previous[index] = value;
        });
      }));
    },
  };
}
