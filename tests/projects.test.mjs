import test from 'node:test';
import assert from 'node:assert/strict';
import { galleryFrame, galleryReveal, initProjects, projectMedia } from '../js/projects.js';

class Events {
  listeners = new Map();
  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }
  emit(type, properties = {}) {
    const event = { target: this, button: 0, defaultPrevented: false, ...properties };
    for (const listener of [...(this.listeners.get(type) ?? [])]) listener(event);
  }
}

function environment({ reduced = true, hidden = false, modal = true, deferredAnimation = false, nativeFocusScroll = false, beforeOpen } = {}) {
  const doc = new Events();
  const win = new Events();
  const motion = new Events();
  const created = [];
  const animations = [];
  const observers = [];
  const resizeObservers = [];
  doc.activeElement = {};
  doc.hidden = hidden;
  doc.documentElement = { classList: { contains: () => true } };
  win.innerWidth = 1440;
  win.innerHeight = 900;
  win.scrollX = 0;
  win.scrollY = 0;
  win.scrollCalls = [];
  win.scrollTo = options => {
    win.scrollCalls.push(options);
    win.scrollX = options.left;
    win.scrollY = options.top;
  };
  motion.matches = reduced;
  win.matchMedia = () => motion;
  const computed = new Map();
  win.getComputedStyle = element => computed.get(element) ?? {};
  win.MutationObserver = class {
    constructor(callback) { observers.push(callback); }
    observe() {}
  };
  win.ResizeObserver = class {
    constructor(callback) { this.callback = callback; resizeObservers.push(this); }
    observe(target) { this.target = target; }
  };
  function node(tag = 'div') {
    const result = new Events();
    result.tagName = tag.toUpperCase();
    result.children = [];
    result.attributes = new Map();
    result.style = { setProperty(name, value) { this[name] = value; } };
    result.dataset = {};
    result.isConnected = true;
    const classes = new Set();
    result.classList = {
      add(...names) { names.forEach(name => classes.add(name)); },
      remove(...names) { names.forEach(name => classes.delete(name)); },
      contains(name) { return classes.has(name); },
    };
    result.append = child => result.children.push(child);
    result.replaceChildren = (...children) => { result.children = children; };
    result.setAttribute = (name, value) => result.attributes.set(name, String(value));
    result.getAttribute = name => result.attributes.get(name) ?? null;
    result.removeAttribute = name => {
      result.attributes.delete(name);
      if (name === 'src') result.src = '';
    };
    result.querySelectorAll = selector => {
      const descendants = result.children.flatMap(child => [child, ...child.querySelectorAll(selector)]);
      return descendants.filter(child => child.tagName?.toLowerCase() === selector);
    };
    result.querySelector = selector => result.querySelectorAll(selector)[0] ?? null;
    result.focusCount = 0;
    result.focus = options => { result.focusCount++; result.focusOptions = options; doc.activeElement = result; };
    result.getBoundingClientRect = () => ({ left: 100, top: 160, right: 1340, bottom: 760, width: 1240, height: 600 });
    if (tag === 'video') {
      result.playCount = 0;
      result.pauseCount = 0;
      result.loadCount = 0;
      result.play = () => { result.playCount++; return Promise.resolve(); };
      result.pause = () => { result.pauseCount++; };
      result.load = () => { result.loadCount++; };
    }
    return result;
  }
  doc.createElement = tag => { const element = node(tag); created.push(element); return element; };
  const dialog = node('dialog');
  dialog.open = false;
  if (modal) dialog.showModal = () => {
    dialog.open = true;
    if (nativeFocusScroll) win.scrollY += 159;
  };
  dialog.close = () => {
    dialog.open = false;
    if (nativeFocusScroll) win.scrollY += 95;
  };
  function animate(keyframes, timing) {
    let resolve;
    let reject;
    const animation = {
      keyframes, timing, currentTime: 0,
      finished: new Promise((done, fail) => { resolve = done; reject = fail; }),
      finish() { resolve(); },
      cancel() { reject(new Error('Animation cancelled')); },
    };
    animations.push(animation);
    if (!deferredAnimation) animation.finish();
    return animation;
  }
  dialog.animate = animate;
  const title = node('h3');
  const visit = node('a');
  const closeButton = node('button');
  const content = node();
  const cover = node();
  cover.append(node('img'));
  cover.animate = content.animate = animate;
  const viewer = node();
  const thumbnails = node();
  const status = node('p');
  const body = node();
  const parts = {
    '#gallery-title': title, '.gallery-visit': visit, '.gallery-close': closeButton, '.gallery-content': content,
    '.gallery-transition-cover': cover, '.gallery-viewer': viewer, '.gallery-thumbnails': thumbnails,
    '.gallery-status': status, '.gallery-body': body,
  };
  dialog.querySelector = selector => parts[selector] ?? null;
  const grid = node();
  const work = node();
  work.inert = false;
  const links = Object.keys(projectMedia).map(key => {
    const link = node('a');
    const card = node('article');
    card.getBoundingClientRect = () => ({ left: 100, top: 160, right: 700, bottom: 760, width: 600, height: 600 });
    link.dataset.project = key;
    link.closest = selector => selector === '.project' ? card : null;
    return link;
  });
  doc.querySelector = selector => ({ '.project-gallery': dialog, '.project-grid': grid, '.scene-work': work })[selector] ?? null;
  doc.querySelectorAll = selector => selector === '.project-open' ? links : [];
  const controller = initProjects({ doc, win, beforeOpen });
  return { doc, win, motion, dialog, grid, work, links, viewer, thumbnails, closeButton, content, cover, title, visit, created, animations, computed, observers, resizeObservers, controller };
}

test('gallery expansion uses the Work grid when available and stays within every viewport', () => {
  const grid = { left: 100, top: 160, right: 1340, bottom: 760 };
  assert.deepEqual(galleryFrame(grid, 1440, 900, true), { left: 100, top: 160, width: 1240, height: 600 });
  for (const [width, height] of [[320, 620], [392, 843], [1440, 900], [2560, 1080], [320, 400]]) {
    for (const enhanced of [true, false]) {
      for (const source of [grid, { left: -500, top: -100, right: 3500, bottom: 1800 }, { left: 2500, top: 2000, right: 2600, bottom: 2100 }]) {
        const frame = galleryFrame(source, width, height, enhanced);
        assert.ok(frame.left >= 0 && frame.top >= 0);
        assert.ok(frame.width > 0 && frame.height > 0);
        assert.ok(frame.left + frame.width <= width && frame.top + frame.height <= height);
      }
    }
  }
});

test('the reveal starts at the card edges and the cover fills the final frame without stretching', () => {
  const source = { left: 720, top: 430, width: 620, height: 330 };
  const frame = { left: 100, top: 160, width: 1240, height: 600 };
  const reveal = galleryReveal(source, frame);
  assert.equal(reveal.clip, 'inset(270px 0px 0px 620px)');
  assert.equal(reveal.card, 'translate(620px, 270px) scale(1)');
  assert.equal(reveal.expanded, 'translate(0px, -30px) scale(2)');
});

test('without native dialog support project links keep their normal navigation behavior', () => {
  const env = environment({ modal: false });
  assert.equal(env.controller, undefined);
  for (const link of env.links) {
    assert.equal(link.getAttribute('aria-haspopup'), null);
    let prevented = false;
    link.emit('click', { preventDefault() { prevented = true; } });
    assert.equal(prevented, false);
  }
});

test('unknown projects and inactive Work scenes cannot open or load gallery media', async () => {
  const env = environment();
  assert.equal(await env.controller.open('unknown', env.links[0]), false);
  env.work.inert = true;
  assert.equal(await env.controller.open('hacko', env.links[0]), false);
  assert.equal(env.dialog.open, false);
  assert.equal(env.created.length, 0);
});

test('native dialog focus cannot shift the background scene during opening or closing', async () => {
  for (const reduced of [true, false]) {
    const env = environment({ reduced, deferredAnimation: !reduced, nativeFocusScroll: true });
    env.win.scrollY = 620;
    env.win.scrollX = 17;
    const opening = env.controller.open('samcon', env.links[2]);
    assert.equal(env.dialog.open, true);
    assert.equal(env.win.scrollY, 620, 'Focus scrolling is undone before the opening yields');
    assert.equal(env.win.scrollX, 17);
    if (!reduced) env.animations.forEach(track => track.finish());
    assert.equal(await opening, true);
    assert.equal(env.win.scrollY, 620);
    assert.equal(env.doc.activeElement, env.closeButton);
    await env.controller.close({ animate: false });
    assert.equal(env.dialog.open, false);
    assert.equal(env.win.scrollY, 620, 'Native opener restoration preserves page scroll');
    assert.equal(env.doc.activeElement, env.links[2]);
    assert.deepEqual(env.win.scrollCalls, [
      { left: 17, top: 620, behavior: 'instant' },
      { left: 17, top: 620, behavior: 'instant' },
    ]);
  }
});

test('opening settles the active scene before measuring the expansion or preserving scroll', async () => {
  let settled = 0;
  const env = environment({ beforeOpen: () => {
    settled++;
    env.win.scrollY = 620;
  } });
  env.win.scrollY = 732;
  const card = env.links[2].closest('.project');
  const bounds = card.getBoundingClientRect;
  card.getBoundingClientRect = () => {
    assert.equal(settled, 1, 'Scene settling happens before card geometry is read');
    assert.equal(env.win.scrollY, 620);
    return bounds();
  };
  assert.equal(await env.controller.open('samcon', env.links[2]), true);
  assert.equal(settled, 1);
  assert.equal(env.win.scrollY, 620);
  assert.deepEqual(env.win.scrollCalls[0], { left: 0, top: 620, behavior: 'instant' },
    'Opening cancels a pending smooth scroll even when native focus has not moved yet');
  await env.controller.open('hacko', env.links[0]);
  assert.equal(settled, 1, 'An already open gallery does not settle another scene');
  await env.controller.close({ animate: false });
  env.work.inert = true;
  await env.controller.open('samcon', env.links[2]);
  assert.equal(settled, 1, 'Inactive scene guards run before settling');
});

test('image galleries load the selected project and allow switching screenshots', async () => {
  const project = projectMedia['ad-aangan'];
  const original = project.video;
  project.video = null;
  try {
    const env = environment();
    assert.equal(await env.controller.open('ad-aangan', env.links[1]), true);
    assert.equal(env.dialog.open, true);
    assert.equal(env.title.textContent, project.name);
    assert.equal(env.visit.href, project.url);
    assert.equal(env.viewer.children[0].src, project.images[0].src);
    assert.equal(env.created.filter(element => element.tagName === 'VIDEO').length, 0);
    env.thumbnails.children[2].emit('click');
    assert.equal(env.viewer.children[0].src, project.images[2].src);
    assert.deepEqual(env.thumbnails.children.map(button => button.getAttribute('aria-pressed')),
      env.thumbnails.children.map((button, i) => String(i === 2)));
    await env.controller.close({ animate: false });
    assert.equal(env.dialog.open, false);
    assert.equal(env.viewer.children.length, 0);
    assert.equal(env.doc.activeElement, env.links[1]);
    assert.equal(env.links[1].getAttribute('aria-expanded'), 'false');
  } finally { project.video = original; }
});

test('video starts only after opening, pauses when hidden, and is released on selection and close', async () => {
  const original = projectMedia.hacko.video;
  projectMedia.hacko.video = 'assets/work/hacko-demo.mp4';
  try {
    const env = environment({ reduced: false });
    assert.equal(env.created.length, 0, 'Initialization does not load media');
    await env.controller.open('hacko', env.links[0]);
    const first = env.viewer.children[0];
    assert.equal(first.tagName, 'VIDEO');
    assert.equal(first.playCount, 1);
    assert.equal(first.muted, true);
    assert.equal(first.controls, true);
    assert.equal(first.playsInline, true);
    env.doc.hidden = true;
    env.doc.emit('visibilitychange');
    assert.equal(first.pauseCount, 1);
    env.doc.hidden = false;
    env.doc.emit('visibilitychange');
    assert.equal(first.playCount, 1, 'Returning to the tab does not unexpectedly resume motion');
    env.thumbnails.children[1].emit('click');
    assert.equal(first.src, '');
    assert.equal(first.loadCount, 1);
    env.thumbnails.children[0].emit('click');
    const second = env.viewer.children[0];
    assert.notEqual(first, second);
    assert.equal(second.playCount, 1);
    await env.controller.close({ animate: false });
    assert.ok(second.pauseCount > 0);
    assert.equal(second.src, '');
    assert.equal(second.loadCount, 1);
    assert.equal(env.viewer.children.length, 0);
  } finally { projectMedia.hacko.video = original; }
});

test('reduced motion and hidden documents retain a playable video without autoplay', async () => {
  const original = projectMedia.hacko.video;
  projectMedia.hacko.video = 'assets/work/hacko-demo.mp4';
  try {
    for (const options of [{ reduced: true }, { reduced: false, hidden: true }]) {
      const env = environment(options);
      await env.controller.open('hacko', env.links[0]);
      assert.equal(env.viewer.children[0].playCount, 0);
      assert.equal(env.viewer.children[0].controls, true);
      await env.controller.close({ animate: false });
    }
  } finally { projectMedia.hacko.video = original; }
});

test('Escape closes the gallery and restores its opener; leaving Work closes without focusing inert content', async () => {
  const env = environment();
  await env.controller.open('samcon', env.links[2]);
  let prevented = false;
  env.dialog.emit('cancel', { preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(env.dialog.open, false);
  assert.equal(env.doc.activeElement, env.links[2]);
  await env.controller.open('samcon', env.links[2]);
  const focusCount = env.links[2].focusCount;
  env.work.inert = true;
  env.observers.forEach(callback => callback());
  assert.equal(env.dialog.open, false);
  assert.equal(env.links[2].focusCount, focusCount);
  assert.equal(env.viewer.children.length, 0);
});

test('cancelling during expansion releases staged media and invalidates stale animation', async () => {
  const env = environment({ reduced: false, deferredAnimation: true });
  const opening = env.controller.open('hacko', env.links[0]);
  assert.equal(env.dialog.open, true);
  assert.equal(env.content.inert, true, 'Hidden controls are unavailable during expansion');
  assert.equal(env.viewer.children[0].src, projectMedia.hacko.images[0].src, 'First image is ready as content fades in');
  await env.controller.close({ animate: false });
  assert.equal(await opening, false);
  env.animations[0].finish();
  await Promise.resolve();
  assert.equal(env.dialog.open, false);
  assert.equal(env.content.inert, false);
  assert.equal(env.viewer.children.length, 0);
  assert.equal(env.created.filter(element => element.tagName === 'VIDEO').length, 0);
});

test('an external native dialog close releases video and restores its opener', async () => {
  const original = projectMedia.hacko.video;
  projectMedia.hacko.video = 'assets/work/hacko-demo.mp4';
  try {
    const env = environment({ reduced: false });
    await env.controller.open('hacko', env.links[0]);
    const player = env.viewer.children[0];
    env.dialog.close();
    env.dialog.emit('close');
    assert.equal(player.src, '');
    assert.ok(player.pauseCount > 0);
    assert.equal(player.loadCount, 1);
    assert.equal(env.viewer.children.length, 0);
    assert.equal(env.thumbnails.children.length, 0);
    assert.equal(env.links[0].getAttribute('aria-expanded'), 'false');
    assert.equal(env.doc.activeElement, env.links[0]);
    const focusCount = env.links[0].focusCount;
    env.dialog.emit('close');
    assert.equal(player.loadCount, 1, 'Repeated native close events do not release media twice');
    assert.equal(env.links[0].focusCount, focusCount);
  } finally { projectMedia.hacko.video = original; }
});

test('an external close during expansion invalidates the unfinished opening', async () => {
  const env = environment({ reduced: false, deferredAnimation: true });
  const opening = env.controller.open('hacko', env.links[0]);
  env.dialog.close();
  env.dialog.emit('close');
  assert.equal(await opening, false);
  env.animations[0].finish();
  await Promise.resolve();
  assert.equal(env.dialog.open, false);
  assert.equal(env.viewer.children.length, 0);
  assert.equal(env.thumbnails.children.length, 0);
  assert.equal(env.content.inert, false);
  assert.equal(env.doc.activeElement, env.links[0]);
});

test('resizing an open gallery updates bounds while preserving its selected screenshot', async () => {
  const project = projectMedia['ad-aangan'];
  const original = project.video;
  project.video = null;
  try {
    const env = environment();
    await env.controller.open('ad-aangan', env.links[1]);
    env.thumbnails.children[2].emit('click');
    const selectedImage = env.viewer.children[0];
    const createdCount = env.created.length;
    env.win.innerWidth = 392;
    env.win.innerHeight = 843;
    env.grid.getBoundingClientRect = () => ({ left: 27, top: 203, right: 365, bottom: 725, width: 338, height: 522 });
    env.win.emit('resize');
    assert.equal(env.dialog.open, true);
    assert.equal(env.dialog.style.left, '27px');
    assert.equal(env.dialog.style.top, '203px');
    assert.equal(env.dialog.style.width, '338px');
    assert.equal(env.dialog.style.height, '522px');
    assert.equal(env.viewer.children[0], selectedImage, 'Resizing retains the active media element');
    assert.equal(env.created.length, createdCount, 'Resizing does not reload the gallery');
    assert.equal(env.thumbnails.children[2].getAttribute('aria-pressed'), 'true');
    assert.equal(env.content.inert, false);
    await env.controller.close({ animate: false });
  } finally { project.video = original; }
});

test('resizing during expansion settles an interactive gallery without stale animation work', async () => {
  const project = projectMedia['ad-aangan'];
  const original = project.video;
  project.video = null;
  try {
    const env = environment({ reduced: false, deferredAnimation: true });
    const opening = env.controller.open('ad-aangan', env.links[1]);
    assert.equal(env.content.inert, true);
    const first = env.viewer.children[0];
    env.win.innerWidth = 320;
    env.win.innerHeight = 620;
    env.win.emit('resize');
    assert.equal(await opening, false, 'The old frame expansion is invalidated');
    assert.equal(env.dialog.open, true);
    assert.equal(env.content.inert, false);
    assert.equal(env.viewer.children[0], first, 'Settling on resize preserves the first image');
    assert.equal(env.doc.activeElement, env.closeButton);
    const selected = env.viewer.children[0];
    env.animations[0].finish();
    await Promise.resolve();
    assert.equal(env.viewer.children[0], selected, 'The cancelled animation cannot load another media instance');
    assert.ok(parseFloat(env.dialog.style.left) + parseFloat(env.dialog.style.width) <= 320);
    assert.ok(parseFloat(env.dialog.style.top) + parseFloat(env.dialog.style.height) <= 620);
    await env.controller.close({ animate: false });
  } finally { project.video = original; }
});

test('late Work grid resizing updates gallery bounds without a window event or media reload', async () => {
  const env = environment({ reduced: false });
  assert.equal(env.resizeObservers[0].target, env.grid);
  await env.controller.open('samcon', env.links[2]);
  const player = env.viewer.children[0];
  const created = env.created.length;
  const plays = player.playCount;
  env.grid.getBoundingClientRect = () => ({ left: 100, top: 180, right: 1340, bottom: 810, width: 1240, height: 630 });
  env.resizeObservers[0].callback();
  assert.equal(env.dialog.style.top, '180px');
  assert.equal(env.dialog.style.height, '630px');
  assert.equal(env.viewer.children[0], player);
  assert.equal(env.created.length, created);
  assert.equal(player.loadCount, 0);
  assert.equal(player.playCount, plays, 'Geometry does not restart playback');
  assert.equal(env.thumbnails.children[0].getAttribute('aria-pressed'), 'true');
  await env.controller.close({ animate: false });
});

test('late grid sizing settles expansion only when bounds change and invalidates stale tracks', async () => {
  const env = environment({ reduced: false, deferredAnimation: true });
  const opening = env.controller.open('samcon', env.links[2]);
  const player = env.viewer.children[0];
  env.resizeObservers[0].callback();
  assert.equal(env.content.inert, true, 'The initial unchanged size does not interrupt expansion');
  assert.equal(player.playCount, 0);
  env.grid.getBoundingClientRect = () => ({ left: 100, top: 170, right: 1340, bottom: 790, width: 1240, height: 620 });
  env.resizeObservers[0].callback();
  assert.equal(await opening, false);
  assert.equal(env.dialog.open, true);
  assert.equal(env.content.inert, false);
  assert.equal(env.viewer.children[0], player);
  assert.equal(player.playCount, 1);
  env.animations.forEach(track => track.finish());
  await Promise.resolve();
  assert.equal(player.playCount, 1, 'Cancelled expansion cannot restart playback');
  assert.equal(env.doc.activeElement, env.closeButton);
  await env.controller.close({ animate: false });
});

test('grid observer skips closed and hidden galleries and refreshes on visibility without autoplay', async () => {
  const env = environment({ reduced: false });
  let reads = 0;
  let top = 160;
  env.grid.getBoundingClientRect = () => {
    reads++;
    return { left: 100, top, right: 1340, bottom: 760, width: 1240, height: 760 - top };
  };
  env.resizeObservers[0].callback();
  assert.equal(reads, 0, 'Closed galleries do not measure geometry');
  await env.controller.open('samcon', env.links[2]);
  const player = env.viewer.children[0];
  const before = reads;
  env.doc.hidden = true;
  env.doc.emit('visibilitychange');
  top = 190;
  env.resizeObservers[0].callback();
  env.win.emit('resize');
  assert.equal(reads, before, 'Hidden galleries defer all geometry work');
  env.doc.hidden = false;
  env.doc.emit('visibilitychange');
  assert.equal(env.dialog.style.top, '190px');
  assert.equal(env.viewer.children[0], player);
  assert.equal(player.playCount, 1, 'Returning to the tab does not resume playback');
  await env.controller.close({ animate: false });
  const after = reads;
  env.resizeObservers[0].callback();
  assert.equal(reads, after);
});

test('Escape during opening continues from the painted clip, cover and opacity', async () => {
  const env = environment({ reduced: false, deferredAnimation: true });
  const opening = env.controller.open('samcon', env.links[2]);
  const player = env.viewer.children[0];
  assert.equal(player.playCount, 0, 'The poster is staged but the video is not running');
  const currentClip = 'inset(10px 350px 20px 0px)';
  const currentCover = 'matrix(1.4, 0, 0, 1.4, 0, -10)';
  env.computed.set(env.dialog, { clipPath: currentClip });
  env.computed.set(env.cover, { transform: currentCover });
  env.computed.set(env.content, { opacity: '.25' });
  env.animations[0].currentTime = 200;
  env.dialog.emit('cancel', { preventDefault() {} });
  assert.equal(await opening, false);
  const [clip, cover, content] = env.animations.slice(3);
  assert.deepEqual(clip.keyframes[0], { clipPath: currentClip });
  assert.deepEqual(cover.keyframes[0], { transform: currentCover });
  assert.equal(content.keyframes[0].opacity, .25);
  assert.ok(clip.timing.duration < 340);
  assert.equal(env.dialog.open, true);
  env.animations.slice(3).forEach(track => track.finish());
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(env.dialog.open, false);
  assert.equal(player.playCount, 0);
  assert.equal(env.doc.activeElement, env.links[2]);
});

test('closing a settled gallery fades the content back to the undistorted card', async () => {
  const env = environment({ reduced: false, deferredAnimation: true });
  const opening = env.controller.open('hacko', env.links[0]);
  env.animations.forEach(track => track.finish());
  assert.equal(await opening, true);
  const closing = env.controller.close();
  const [clip, cover, content] = env.animations.slice(3);
  assert.equal(clip.keyframes[0].clipPath, 'inset(0px 0px 0px 0px)');
  assert.match(cover.keyframes.at(-1).transform, /scale\(1\)$/);
  assert.equal(content.keyframes[0].opacity, 1);
  assert.equal(content.keyframes.at(-1).opacity, 0);
  assert.equal(env.content.inert, true);
  env.animations.slice(3).forEach(track => track.finish());
  await closing;
  assert.equal(env.dialog.open, false);
});
