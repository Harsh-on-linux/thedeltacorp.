export const projectMedia = {
  hacko: {
    name: 'Hacko', url: 'https://hacko.in/', cover: 'assets/work/hacko-intro.webp', video: null,
    images: [
      { src: 'assets/work/hacko-intro.webp', alt: 'Hacko opening screen with its mark on a textured gradient' },
      { src: 'assets/work/hacko-home.webp', alt: 'Hacko homepage with hackathon discovery and live events' },
      { src: 'assets/work/hacko-explore.webp', alt: 'Hacko hackathon discovery filters and listings' },
      { src: 'assets/work/hacko-event.webp', alt: 'Hacko Online Coding Challenge event and team actions' },
    ],
  },
  'ad-aangan': {
    name: 'Ad Aangan', url: 'https://ad-aangan.in/', cover: 'assets/work/ad-aangan-intro.webp', video: null,
    images: [
      { src: 'assets/work/ad-aangan-intro.webp', alt: 'Ad Aangan welcome screen with a gold wordmark and arched architectural view' },
      { src: 'assets/work/ad-aangan-home.webp', alt: 'Ad Aangan homepage with a residential courtyard and its project story' },
      { src: 'assets/work/ad-aangan-footer.webp', alt: 'Ad Aangan footer with contact details and gold wordmark' },
    ],
  },
  samcon: {
    name: 'Samcon', url: 'https://samcon-two.vercel.app/', cover: 'assets/work/samcon-footer.webp', video: 'assets/work/samcon-demo.webm',
    images: [
      { src: 'assets/work/samcon-footer.webp', alt: 'Samcon website footer with a blue gradient and large wordmark' },
      { src: 'assets/work/samcon-home.webp', alt: 'Samcon homepage featuring an electrical panel' },
      { src: 'assets/work/samcon-range.webp', alt: 'Samcon panel ranges and application groups' },
    ],
  },
};

export function galleryFrame(grid, width, height, enhanced) {
  const gutter = Math.min(16, width * .04, height * .04);
  const fallback = { left: gutter, top: gutter, width: Math.max(1, width - gutter * 2), height: Math.max(1, height - gutter * 2) };
  if (!enhanced) return fallback;
  const left = Math.max(gutter, grid.left);
  const top = Math.max(gutter, grid.top);
  const right = Math.min(width - gutter, grid.right);
  const bottom = Math.min(height - gutter, grid.bottom);
  return right - left >= 200 && bottom - top >= 260
    ? { left, top, width: right - left, height: bottom - top } : fallback;
}

export function galleryTransform(from, to) {
  return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
}

export function initProjects({ doc = document, win = window, beforeOpen = () => {} } = {}) {
  const dialog = doc.querySelector('.project-gallery');
  const grid = doc.querySelector('.project-grid');
  const work = doc.querySelector('.scene-work');
  const links = [...doc.querySelectorAll('.project-open')];
  if (!dialog || !grid || !work || typeof dialog.showModal !== 'function') return;
  const title = dialog.querySelector('#gallery-title');
  const visit = dialog.querySelector('.gallery-visit');
  const closeButton = dialog.querySelector('.gallery-close');
  const content = dialog.querySelector('.gallery-content');
  const cover = dialog.querySelector('.gallery-transition-cover');
  const viewer = dialog.querySelector('.gallery-viewer');
  const thumbnails = dialog.querySelector('.gallery-thumbnails');
  const status = dialog.querySelector('.gallery-status');
  if (!title || !visit || !closeButton || !content || !cover || !viewer || !thumbnails || !status) return;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 620;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  let opener = null;
  let active = null;
  let animation = null;
  let revision = 0;
  let closing = false;
  let video = null;
  let initialMedia = null;

  function pauseMedia() { video?.pause(); }

  function preserveScroll(action) {
    const left = win.scrollX;
    const top = win.scrollY;
    action();
    // Native dialog focus may scroll before our preventScroll focus runs.
    // Restore synchronously and cancel delayed focus scrolling, including a
    // smooth scroll whose first frame has not advanced yet.
    if (Number.isFinite(left) && Number.isFinite(top)) {
      win.scrollTo({ left, top, behavior: 'instant' });
    }
  }

  function releaseMedia() {
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video = null;
    }
    viewer.replaceChildren();
  }

  function selectMedia(project, item, selectedButton) {
    releaseMedia();
    status.textContent = '';
    for (const button of thumbnails.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button === selectedButton));
    }
    if (item.video) {
      const player = doc.createElement('video');
      player.src = item.video;
      player.poster = project.cover;
      player.controls = true;
      player.muted = true;
      player.loop = true;
      player.playsInline = true;
      player.preload = 'metadata';
      player.setAttribute('aria-label', `${project.name} website demo`);
      player.addEventListener('error', () => {
        if (video !== player) return;
        status.textContent = 'This preview could not load. You can visit the live site.';
      });
      viewer.append(player);
      video = player;
      if (!reduced.matches && !doc.hidden) player.play()?.catch(() => {});
    } else {
      const image = doc.createElement('img');
      image.src = item.src;
      image.alt = item.alt;
      image.width = 1440;
      image.height = 900;
      viewer.append(image);
    }
    dialog.querySelector('.gallery-body').scrollTop = 0;
  }

  function populate(project) {
    title.textContent = project.name;
    visit.href = project.url;
    visit.setAttribute('aria-label', `Visit ${project.name} website`);
    closeButton.setAttribute('aria-label', `Close ${project.name} gallery`);
    cover.src = project.cover;
    thumbnails.replaceChildren();
    const items = project.video ? [{ video: project.video }, ...project.images] : project.images;
    items.forEach((item, index) => {
      const button = doc.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', item.video ? `Play ${project.name} demo` : `View ${project.name} image ${project.video ? index : index + 1}`);
      button.setAttribute('aria-pressed', 'false');
      const image = doc.createElement('img');
      image.src = item.src || project.cover;
      image.alt = '';
      image.width = 160;
      image.height = 100;
      image.loading = 'lazy';
      button.append(image);
      if (item.video) {
        const label = doc.createElement('span');
        label.textContent = 'Demo';
        button.append(label);
      }
      button.addEventListener('click', () => selectMedia(project, item, button));
      thumbnails.append(button);
    });
    return () => selectMedia(project, items[0], thumbnails.querySelector('button'));
  }

  function positionDialog() {
    const frame = galleryFrame(grid.getBoundingClientRect(), win.innerWidth, win.innerHeight,
      doc.documentElement.classList.contains('scenes-ready'));
    for (const [property, value] of Object.entries(frame)) dialog.style[property] = `${value}px`;
    dialog.style.setProperty('--gallery-height', `${frame.height}px`);
    return frame;
  }

  function finishClose(restoreFocus) {
    animation?.cancel();
    animation = null;
    releaseMedia();
    thumbnails.replaceChildren();
    dialog.classList.remove('is-entering', 'is-closing');
    content.inert = false;
    opener?.setAttribute('aria-expanded', 'false');
    if (restoreFocus && opener?.isConnected && !work.inert) opener.focus({ preventScroll: true });
    opener = null;
    active = null;
    closing = false;
    initialMedia = null;
  }

  async function open(key, trigger) {
    const project = projectMedia[key];
    if (!project || dialog.open || work.inert) return false;
    beforeOpen();
    const current = ++revision;
    closing = false;
    active = key;
    opener = trigger;
    const source = trigger.closest('.project').getBoundingClientRect();
    const frame = positionDialog();
    const loadFirst = populate(project);
    initialMedia = loadFirst;
    dialog.classList.add('is-entering');
    content.inert = true;
    preserveScroll(() => {
      dialog.showModal();
      trigger.setAttribute('aria-expanded', 'true');
      dialog.focus({ preventScroll: true });
    });
    if (!reduced.matches && typeof dialog.animate === 'function') {
      animation = dialog.animate([
        { transform: galleryTransform(source, frame) }, { transform: 'translate(0, 0) scale(1, 1)' },
      ], { duration, easing, fill: 'both' });
      try { await animation.finished; } catch { return false; }
      if (current !== revision || !dialog.open) return false;
      animation.cancel();
      animation = null;
    }
    if (current !== revision || !dialog.open) return false;
    dialog.classList.remove('is-entering');
    content.inert = false;
    loadFirst();
    initialMedia = null;
    closeButton.focus({ preventScroll: true });
    return true;
  }

  async function close({ animate = true, restoreFocus = true } = {}) {
    if (!dialog.open) return;
    if (closing && animate) return;
    closing = true;
    const current = ++revision;
    const visualFrame = dialog.getBoundingClientRect();
    animation?.cancel();
    animation = null;
    pauseMedia();
    dialog.focus({ preventScroll: true });
    content.inert = true;
    dialog.classList.remove('is-entering');
    dialog.classList.add('is-closing');
    if (animate && !reduced.matches && typeof dialog.animate === 'function' && opener?.isConnected && !work.inert) {
      const frame = dialog.getBoundingClientRect();
      const target = opener.closest('.project').getBoundingClientRect();
      animation = dialog.animate([
        { transform: galleryTransform(visualFrame, frame) }, { transform: galleryTransform(target, frame) },
      ], { duration: 440, easing, fill: 'both' });
      try { await animation.finished; } catch { return; }
      if (current !== revision) return;
    }
    preserveScroll(() => {
      dialog.close();
      finishClose(restoreFocus);
    });
  }

  links.forEach(link => {
    if (!projectMedia[link.dataset.project]) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-expanded', 'false');
    link.setAttribute('aria-label', `Open ${projectMedia[link.dataset.project].name} gallery`);
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(link.dataset.project, link);
    });
  });
  closeButton.addEventListener('click', () => close());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => {
    if (!active || closing) return;
    revision++;
    finishClose(true);
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  const leave = () => close({ animate: false, restoreFocus: false });
  win.addEventListener('hashchange', leave);
  win.addEventListener('resize', () => {
    if (!dialog.open) return;
    if (closing) { close({ animate: false }); return; }
    positionDialog();
    if (animation) {
      revision++;
      animation.cancel();
      animation = null;
      dialog.classList.remove('is-entering');
      content.inert = false;
      initialMedia?.();
      initialMedia = null;
      closeButton.focus({ preventScroll: true });
    }
  });
  win.addEventListener('pagehide', leave);
  reduced.addEventListener('change', leave);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) pauseMedia(); });
  const observer = new win.MutationObserver(() => { if (active && work.inert) leave(); });
  observer.observe(work, { attributes: true, attributeFilter: ['inert', 'aria-hidden'] });
  return { open, close };
}
