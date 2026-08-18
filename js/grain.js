/* ==========================================================================
   grain.js — Film-grain noise overlay (canvas-based)
   ========================================================================== */

export function initGrain() {
  const overlay = document.getElementById('grain-overlay');
  if (!overlay) return;

  // Check reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    overlay.style.display = 'none';
    return;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  function generateNoise() {
    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() * 255;
      data[i]     = v; // R
      data[i + 1] = v; // G
      data[i + 2] = v; // B
      data[i + 3] = 255; // A
    }

    ctx.putImageData(imageData, 0, 0);
  }

  // Generate initial noise
  generateNoise();

  // Apply as background
  const dataURL = canvas.toDataURL('image/png');
  overlay.style.backgroundImage = `url(${dataURL})`;

  // Refresh noise every 100ms for subtle flicker
  let frameCount = 0;
  function tick() {
    frameCount++;
    if (frameCount % 6 === 0) {
      // ~every 100ms at 60fps
      generateNoise();
      overlay.style.backgroundImage = `url(${canvas.toDataURL('image/png')})`;
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
