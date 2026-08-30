import { initGrid } from './grid.js';

initGrid();

// Keep the email link as the primary action; clipboard support is optional.
const copyButton = document.querySelector('.copy-email');
const copyStatus = document.querySelector('#copy-status');
if (navigator.clipboard?.writeText && copyButton && copyStatus) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    copyStatus.textContent = '';
    copyButton.disabled = true;
    try {
      await navigator.clipboard.writeText('hello@thedeltacorp.in');
      copyStatus.textContent = 'Copied.';
    } catch {
      copyStatus.textContent = 'Select the address to copy.';
    } finally {
      copyButton.disabled = false;
    }
  });
}

// An active link is a useful orientation cue, including for screen readers.
const navigation = [...document.querySelectorAll('.site-header nav a')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const link = navigation.find(item => item.hash === `#${entry.target.id}`);
      if (link) {
        if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
  }, { rootMargin: '-20% 0px -60% 0px' });
  navigation.forEach(link => {
    const section = document.querySelector(link.hash);
    if (section) observer.observe(section);
  });
}
