import { initGrid } from './grid.js';
import { initIntro } from './intro.js?v=20261205-activation';
import { initProjects } from './projects.js?v=20261205-cards';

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
