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
    name: 'Ad Aangan', url: 'https://ad-aangan.in/', cover: 'assets/work/ad-aangan-home.webp', video: null,
    images: [
      { src: 'assets/work/ad-aangan-home.webp', alt: 'Ad Aangan homepage with a residential courtyard and its project story' },
      { src: 'assets/work/ad-aangan-intro.webp', alt: 'Ad Aangan welcome screen with a gold wordmark and arched architectural view' },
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

export function galleryReveal(source, frame) {
  const left = source.left - frame.left;
  const top = source.top - frame.top;
  const right = frame.width - left - source.width;
  const bottom = frame.height - top - source.height;
  const scale = Math.max(frame.width / source.width, frame.height / source.height);
  const transform = (x, y, ratio) => `translate(${x}px, ${y}px) scale(${ratio})`;
  return {
    clip: `inset(${top}px ${right}px ${bottom}px ${left}px)`,
    card: transform(left, top, 1),
    expanded: transform((frame.width - source.width * scale) / 2, (frame.height - source.height * scale) / 2, scale),
  };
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
  const coverImage = cover?.querySelector('img');
  const viewer = dialog.querySelector('.gallery-viewer');
  const thumbnails = dialog.querySelector('.gallery-thumbnails');
  const status = dialog.querySelector('.gallery-status');
  if (!title || !visit || !closeButton || !content || !coverImage || !viewer || !thumbnails || !status) return;
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const openDuration = 420;
  const closeDuration = 340;
  const openEasing = 'cubic-bezier(.22, .75, .24, 1)';
  const closeEasing = 'cubic-bezier(.55, .06, .48, .95)';
  const fullClip = 'inset(0px 0px 0px 0px)';
  let opener = null;
  let active = null;
  let animation = null;
  let revision = 0;
  let closing = false;
  let video = null;
  let frame = null;

  function pauseMedia() { video?.pause(); }
  function playMedia() {
    if (!reduced.matches && !doc.hidden) video?.play()?.catch(() => {});
  }
  function stopMotion() {
    animation?.forEach(track => track.cancel());
    animation = null;
  }
  function canAnimate(source) {
    return !reduced.matches && !doc.hidden && source.width > 0 && source.height > 0 &&
      typeof dialog.animate === 'function' && typeof win.getComputedStyle === 'function';
  }
  function sizeCover(source) {
    cover.style.width = `${source.width}px`;
    cover.style.height = `${source.height}px`;
  }
  function startMotion(clip, image, fade, duration, easing) {
    const transformTiming = { duration, easing, fill: 'both' };
    animation = [
      dialog.animate(clip, transformTiming),
      cover.animate(image, transformTiming),
      content.animate(fade, { duration, fill: 'both' }),
    ];
    return Promise.all(animation.map(track => track.finished));
  }
  function settleOpen() {
    dialog.classList.remove('is-entering', 'has-backdrop');
    content.inert = false;
    playMedia();
    closeButton.focus({ preventScroll: true });
  }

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

  function selectMedia(project, item, selectedButton, autoplay = true) {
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
      if (autoplay) playMedia();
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
    coverImage.src = project.cover;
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
    selectMedia(project, items[0], thumbnails.querySelector('button'), false);
  }

  function positionDialog() {
    const frame = galleryFrame(grid.getBoundingClientRect(), win.innerWidth, win.innerHeight,
      doc.documentElement.classList.contains('scenes-ready'));
    for (const [property, value] of Object.entries(frame)) dialog.style[property] = `${value}px`;
    dialog.style.setProperty('--gallery-height', `${frame.height}px`);
    return frame;
  }

  function resizeDialog(force = false) {
    if (!dialog.open || doc.hidden) return;
    if (closing) { close({ animate: false }); return; }
    const nextFrame = positionDialog();
    const changed = !frame || Object.keys(nextFrame).some(property => nextFrame[property] !== frame[property]);
    frame = nextFrame;
    // The initial observer notification need not interrupt a card expansion.
    if (!force && !changed) return;
    if (animation) {
      revision++;
      stopMotion();
      settleOpen();
    }
  }

  function finishClose(restoreFocus) {
    stopMotion();
    releaseMedia();
    coverImage.removeAttribute('src');
    thumbnails.replaceChildren();
    dialog.classList.remove('is-entering', 'is-closing', 'has-backdrop');
    content.inert = false;
    opener?.setAttribute('aria-expanded', 'false');
    if (restoreFocus && opener?.isConnected && !work.inert) opener.focus({ preventScroll: true });
    opener = null;
    active = null;
    closing = false;
    frame = null;
    delete dialog.dataset.project;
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
    frame = positionDialog();
    const motion = canAnimate(source);
    dialog.dataset.project = key;
    populate(project);
    if (motion) {
      dialog.classList.add('is-entering');
      sizeCover(source);
    }
    content.inert = true;
    preserveScroll(() => {
      dialog.showModal();
      trigger.setAttribute('aria-expanded', 'true');
      dialog.focus({ preventScroll: true });
    });
    if (motion) {
      const reveal = galleryReveal(source, frame);
      // Resolve the transparent backdrop before transitioning it in.
      win.getComputedStyle(dialog, '::backdrop').backgroundColor;
      dialog.classList.add('has-backdrop');
      try {
        await startMotion(
          [{ clipPath: reveal.clip }, { clipPath: fullClip }],
          [{ transform: reveal.card }, { transform: reveal.expanded }],
          [{ opacity: 0 }, { opacity: 0, offset: .34, easing: 'ease-out' }, { opacity: 1, offset: .88 }, { opacity: 1 }],
          openDuration, openEasing,
        );
      } catch { if (current !== revision || !dialog.open) return false; }
    }
    if (current !== revision || !dialog.open) return false;
    stopMotion();
    settleOpen();
    return true;
  }

  async function close({ animate = true, restoreFocus = true } = {}) {
    if (!dialog.open) return;
    if (closing && animate) return;
    closing = true;
    const current = ++revision;
    const target = animate && opener?.isConnected && !work.inert
      ? opener.closest('.project').getBoundingClientRect() : null;
    const motion = target && canAnimate(target);
    const reveal = motion ? galleryReveal(target, frame) : null;
    // Escape can interrupt expansion. Capture all visible tracks before cancelling
    // so the contraction starts from the exact on-screen pose.
    const interrupted = motion && animation;
    const startClip = interrupted ? win.getComputedStyle(dialog).clipPath : fullClip;
    const startCover = interrupted ? win.getComputedStyle(cover).transform : reveal?.expanded;
    const startOpacity = interrupted ? Number(win.getComputedStyle(content).opacity) : 1;
    const elapsed = interrupted ? Number(animation[0].currentTime) : openDuration;
    const duration = Math.max(120, Math.min(closeDuration, elapsed * closeDuration / openDuration));
    stopMotion();
    pauseMedia();
    dialog.focus({ preventScroll: true });
    content.inert = true;
    dialog.classList.remove('is-entering', 'has-backdrop');
    dialog.classList.add('is-closing');
    if (motion) {
      sizeCover(target);
      try {
        await startMotion(
          [{ clipPath: startClip }, { clipPath: reveal.clip }],
          [{ transform: startCover }, { transform: reveal.card }],
          [{ opacity: startOpacity, easing: 'ease-in-out' }, { opacity: 0, offset: .55 }, { opacity: 0 }],
          duration, closeEasing,
        );
      } catch { if (current !== revision || !dialog.open) return; }
      if (current !== revision || !dialog.open) return;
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
    if (dialog.open || !active || closing) return;
    revision++;
    finishClose(true);
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  const leave = () => close({ animate: false, restoreFocus: false });
  win.addEventListener('hashchange', leave);
  win.addEventListener('resize', () => resizeDialog(true));
  // Browser chrome can finish changing dvh after its window resize event.
  // Follow the actual Work cell without replacing the selected media.
  if (typeof win.ResizeObserver === 'function') new win.ResizeObserver(() => resizeDialog()).observe(grid);
  win.addEventListener('pagehide', leave);
  reduced.addEventListener('change', leave);
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) pauseMedia();
    else resizeDialog();
  });
  const observer = new win.MutationObserver(() => { if (active && work.inert) leave(); });
  observer.observe(work, { attributes: true, attributeFilter: ['inert', 'aria-hidden'] });
  return { open, close };
}
