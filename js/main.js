import { initGrid } from './grid.js?v=20261205-viewport';
import { initIntro } from './intro.js?v=20261205-first-paint';
import { initProjects } from './projects.js?v=20261205-viewport';

const grid = initGrid();
initIntro();
initProjects({ beforeOpen: () => grid?.settle('work') });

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
