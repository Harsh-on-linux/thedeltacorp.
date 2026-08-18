/* ==========================================================================
   main.js — App bootstrap, GSAP timelines, DOM interactions
   ========================================================================== */

import { initMonolith, updateMonolith, resizeMonolith } from './monolith.js';
import { initGrain } from './grain.js';

// ── Register GSAP plugin ──────────────────────────────────────────────────
gsap.registerPlugin(ScrollTrigger);

// ── Reduced motion check ──────────────────────────────────────────────────
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── DOM Ready ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Init Three.js scene
  const canvas = document.getElementById('monolith-canvas');
  if (canvas) {
    initMonolith(canvas);
  }

  // Init grain overlay
  initGrain();

  // Setup animations
  if (!prefersReducedMotion) {
    setupHeroAnimations();
    setupFounderScrollTrigger();
    setupFounderTextAnimations();
    setupProductAnimations();
    setupPhilosophyAnimations();
  } else {
    // Show all content statically
    showAllContentStatic();
  }

  // Setup non-animation interactions
  setupHamburger();
  setupSmoothScroll();
  setupHeaderScroll();

  // Resize handler
  window.addEventListener('resize', onResize);
});

// ── HERO ANIMATIONS ───────────────────────────────────────────────────────
function setupHeroAnimations() {
  const tl = gsap.timeline({ delay: 0.3 });

  tl.from('#hero .eyebrow', {
    y: 20,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
  })
    .from(
      '#hero .hero-headline',
      {
        y: 40,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
      },
      '-=0.5'
    )
    .from(
      '#hero .hero-sub',
      {
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
      },
      '-=0.5'
    )
    .from(
      '#hero .scroll-prompt',
      {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out',
      },
      '-=0.3'
    );
}

// ── FOUNDER SCROLL TRIGGER (drives monolith) ──────────────────────────────
function setupFounderScrollTrigger() {
  ScrollTrigger.create({
    trigger: '#founders',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 1,
    onUpdate: (self) => {
      updateMonolith(self.progress);
    },
  });
}

// ── FOUNDER TEXT ANIMATIONS ───────────────────────────────────────────────
function setupFounderTextAnimations() {
  const panels = document.querySelectorAll('.founder-panel');

  panels.forEach((panel, index) => {
    const textEl = panel.querySelector('.founder-text');
    if (!textEl) return;

    // Fade in
    gsap.to(textEl, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: panel,
        start: 'top 60%',
        end: 'top 30%',
        scrub: 1,
      },
    });

    // Fade out
    gsap.to(textEl, {
      opacity: 0,
      y: -30,
      duration: 0.6,
      ease: 'power2.in',
      scrollTrigger: {
        trigger: panel,
        start: 'bottom 60%',
        end: 'bottom 30%',
        scrub: 1,
      },
    });
  });
}

// ── PRODUCT ANIMATIONS ────────────────────────────────────────────────────
function setupProductAnimations() {
  // Section header
  gsap.from('#products .section-header', {
    y: 40,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '#products',
      start: 'top 75%',
    },
  });

  // Product cards — batch reveal
  const cards = document.querySelectorAll('.product-card');
  cards.forEach((card, i) => {
    gsap.from(card, {
      y: 50,
      opacity: 0,
      duration: 0.6,
      delay: i * 0.08,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: card,
        start: 'top 85%',
      },
    });
  });
}

// ── PHILOSOPHY ANIMATIONS ─────────────────────────────────────────────────
function setupPhilosophyAnimations() {
  gsap.from('#philosophy .section-header', {
    y: 40,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '#philosophy',
      start: 'top 75%',
    },
  });

  const paragraphs = document.querySelectorAll('.philosophy-paragraph');
  paragraphs.forEach((p, i) => {
    gsap.from(p, {
      y: 30,
      opacity: 0,
      duration: 0.7,
      delay: i * 0.1,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: p,
        start: 'top 85%',
      },
    });
  });
}

// ── STATIC FALLBACK (reduced motion) ──────────────────────────────────────
function showAllContentStatic() {
  // Make all founder text visible
  document.querySelectorAll('.founder-text').forEach((el) => {
    el.style.opacity = '1';
    el.style.transform = 'none';
  });

  // Still need to update monolith on scroll, but without animation
  ScrollTrigger.create({
    trigger: '#founders',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0,
    onUpdate: (self) => {
      updateMonolith(self.progress);
    },
  });
}

// ── HAMBURGER MENU ────────────────────────────────────────────────────────
function setupHamburger() {
  const btn = document.querySelector('.hamburger');
  const mobileNav = document.querySelector('.nav-mobile');
  if (!btn || !mobileNav) return;

  btn.addEventListener('click', () => {
    const isOpen = btn.classList.toggle('is-active');
    btn.setAttribute('aria-expanded', isOpen);
    mobileNav.hidden = !isOpen;
    mobileNav.setAttribute('aria-hidden', !isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  // Close on link click
  mobileNav.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      btn.classList.remove('is-active');
      btn.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
      mobileNav.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    });
  });
}

// ── SMOOTH SCROLL ─────────────────────────────────────────────────────────
function setupSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  });
}

// ── HEADER SCROLL EFFECT ──────────────────────────────────────────────────
function setupHeaderScroll() {
  const header = document.getElementById('site-header');
  if (!header) return;

  ScrollTrigger.create({
    start: 'top -100',
    onUpdate: (self) => {
      if (self.direction === 1 && self.progress > 0) {
        header.style.background = 'rgba(10, 10, 10, 0.92)';
      } else {
        header.style.background = '';
      }
    },
  });
}

// ── RESIZE ────────────────────────────────────────────────────────────────
function onResize() {
  resizeMonolith();
}
