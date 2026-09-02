import { initGrid } from './grid.js';
import { initIntro } from './intro.js';

initGrid();
initIntro();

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
