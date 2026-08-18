/* ==========================================================================
   monolith.js — Three.js Scene: Triangular-prism monolith, scroll-driven
   ========================================================================== */

import * as THREE from 'three';

// ── State ──────────────────────────────────────────────────────────────────
let scene, camera, renderer, monolith, clock;
let canvasEl;
let animFrameId;
let isDisposed = false;
let isMobile = false;
let reducedMotion = false;
let allMaterials = [];

// ── Pseudo-noise ───────────────────────────────────────────────────────────
function pseudoNoise3D(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

// ── Smoothstep ─────────────────────────────────────────────────────────────
function smoothstep(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

// ── Create procedural normal map ───────────────────────────────────────────
function createNoiseNormalMap(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(size, size);
  const data = imageData.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const scale = 0.05;
      const nx = pseudoNoise3D(x * scale, y * scale, 0.5);
      const ny = pseudoNoise3D(x * scale + 100, y * scale + 100, 0.5);
      const i = (y * size + x) * 4;
      data[i]     = Math.floor((nx * 0.5 + 0.5) * 255);
      data[i + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

// ── Create founder face texture ────────────────────────────────────────────
function createFounderTexture(name, role, quote) {
  const canvas = document.createElement('canvas');
  const w = 512;
  const h = 1024;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Dark background
  ctx.fillStyle = '#1A1A1A';
  ctx.fillRect(0, 0, w, h);

  // Name (large)
  ctx.fillStyle = '#F2F2F0';
  ctx.font = 'bold 72px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, w / 2, h * 0.35);

  // Role (mono)
  ctx.fillStyle = '#8C8C8C';
  ctx.font = '20px "JetBrains Mono", monospace';
  ctx.fillText(role.toUpperCase(), w / 2, h * 0.45);

  // Divider
  ctx.strokeStyle = '#4D4D4D';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w * 0.25, h * 0.52);
  ctx.lineTo(w * 0.75, h * 0.52);
  ctx.stroke();

  // Quote (wrapped)
  ctx.fillStyle = '#C7C7C7';
  ctx.font = '18px "Inter", sans-serif';
  wrapText(ctx, quote, w / 2, h * 0.6, w * 0.7, 26);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
}

// ── Create triangular prism geometry ───────────────────────────────────────
// Three rectangular faces (one per founder) + two triangular caps.
// Face normals point outward at 0°, 120°, 240° from +Z.
// Vertices of the triangle cross-section sit at 60°, 180°, 300° from +Z
// so that each flat face directly faces the camera at its corresponding rotation.
function createTriangularPrismGeometry(radius, height, wSegs, hSegs) {
  const halfH = height / 2;

  // Triangle vertices in XZ plane (angles measured CW from +Z)
  // v0 at 60°, v1 at 180°, v2 at 300°
  const triVerts = [
    [radius * Math.sin(Math.PI / 3),  radius * Math.cos(Math.PI / 3)],       // v0: x=+, z=+
    [radius * Math.sin(Math.PI),      radius * Math.cos(Math.PI)],            // v1: x=0, z=-r
    [radius * Math.sin(5 * Math.PI / 3), radius * Math.cos(5 * Math.PI / 3)] // v2: x=-, z=+
  ];

  // Faces: [fromVertexIndex, toVertexIndex, outward-normal angle from +Z]
  //   Face 0 (front):      v2 → v0, normal at 0°    → Harsh
  //   Face 1 (right-back): v0 → v1, normal at 120°  → Ashmit  (visible when rotY = 240°)
  //   Face 2 (left-back):  v1 → v2, normal at 240°  → Pranav  (visible when rotY = 120°)
  const faces = [
    { from: 2, to: 0, angle: 0 },
    { from: 0, to: 1, angle: (2 * Math.PI) / 3 },
    { from: 1, to: 2, angle: (4 * Math.PI) / 3 },
  ];

  const positions = [];
  const normals   = [];
  const uvs       = [];
  const indices   = [];
  const groups    = [];
  let vOffset     = 0;

  // ── Rectangular side faces ──
  for (let f = 0; f < 3; f++) {
    const { from, to, angle } = faces[f];
    const ax = triVerts[from][0], az = triVerts[from][1];
    const bx = triVerts[to][0],   bz = triVerts[to][1];
    const nx = Math.sin(angle);
    const nz = Math.cos(angle);

    const idxStart = indices.length;

    for (let j = 0; j <= hSegs; j++) {
      const ty = j / hSegs;
      const y  = -halfH + ty * height;

      for (let i = 0; i <= wSegs; i++) {
        const tx = i / wSegs;
        positions.push(
          ax + (bx - ax) * tx,
          y,
          az + (bz - az) * tx
        );
        normals.push(nx, 0, nz);
        uvs.push(tx, ty);
      }
    }

    for (let j = 0; j < hSegs; j++) {
      for (let i = 0; i < wSegs; i++) {
        const a = vOffset + j * (wSegs + 1) + i;
        const b = a + 1;
        const c = a + (wSegs + 1);
        const d = c + 1;
        // CCW winding (outward-facing)
        indices.push(a, b, d);
        indices.push(a, d, c);
      }
    }

    groups.push({ start: idxStart, count: indices.length - idxStart, materialIndex: f });
    vOffset += (wSegs + 1) * (hSegs + 1);
  }

  // ── Top cap  (normal +Y) ──
  {
    const idxStart = indices.length;
    for (let k = 0; k < 3; k++) {
      positions.push(triVerts[k][0], halfH, triVerts[k][1]);
      normals.push(0, 1, 0);
      uvs.push(0.5 + triVerts[k][0] / (2 * radius), 0.5 + triVerts[k][1] / (2 * radius));
    }
    // CCW from +Y: v0, v1, v2
    indices.push(vOffset, vOffset + 1, vOffset + 2);
    groups.push({ start: idxStart, count: 3, materialIndex: 3 });
    vOffset += 3;
  }

  // ── Bottom cap (normal -Y) ──
  {
    const idxStart = indices.length;
    for (let k = 0; k < 3; k++) {
      positions.push(triVerts[k][0], -halfH, triVerts[k][1]);
      normals.push(0, -1, 0);
      uvs.push(0.5 + triVerts[k][0] / (2 * radius), 0.5 + triVerts[k][1] / (2 * radius));
    }
    // CCW from -Y: v0, v2, v1
    indices.push(vOffset, vOffset + 2, vOffset + 1);
    groups.push({ start: idxStart, count: 3, materialIndex: 4 });
    vOffset += 3;
  }

  // ── Assemble BufferGeometry ──
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal',   new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv',       new THREE.Float32BufferAttribute(uvs, 2));

  for (const g of groups) {
    geometry.addGroup(g.start, g.count, g.materialIndex);
  }

  return geometry;
}

// ── Vertex displacement (subtle rough surface) ────────────────────────────
function displaceVertices(geometry, amount = 0.008) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = pseudoNoise3D(x * 8, y * 8, z * 8) * amount;
    pos.setX(i, x + n);
    pos.setY(i, y + n * 0.5);
    pos.setZ(i, z + n);
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

// ── Set opacity on every material ──────────────────────────────────────────
function setMaterialsOpacity(opacity) {
  for (const mat of allMaterials) {
    mat.opacity = opacity;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  PUBLIC API
// ═══════════════════════════════════════════════════════════════════════════

export function initMonolith(canvas) {
  canvasEl = canvas;
  isMobile  = window.innerWidth < 768;
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  clock = new THREE.Clock();

  // ── Renderer ──
  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !isMobile, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace  = THREE.SRGBColorSpace;
  renderer.toneMapping       = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  // ── Scene ──
  scene = new THREE.Scene();

  // ── Camera — fixed at eye level, front-facing ──
  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.3, 5);
  camera.lookAt(0, 0.3, 0);

  // ── Triangular-prism geometry ──
  const wSegs = isMobile ? 8 : 16;
  const hSegs = isMobile ? 16 : 32;
  const geometry = createTriangularPrismGeometry(0.9, 3, wSegs, hSegs);
  displaceVertices(geometry, 0.008);

  // ── Textures ──
  const normalMap  = createNoiseNormalMap(isMobile ? 256 : 512);
  const harshTex   = createFounderTexture('Harsh',  'Backend & Infra',   'Writes the systems nobody sees but everyone depends on.');
  const pranavTex  = createFounderTexture('Pranav', 'Product & Design',  'Obsessed with making complex tools feel stupidly simple.');
  const ashmitTex  = createFounderTexture('Ashmit', 'Growth & Ops',      'Turns side projects into products people actually keep installed.');

  // ── Materials ──
  const baseMat = () => new THREE.MeshStandardMaterial({
    color: 0x1a1a1a, roughness: 0.7, metalness: 0.3,
    normalMap, normalScale: new THREE.Vector2(0.3, 0.3),
    transparent: true, opacity: 0,          // ← starts invisible
  });

  const faceMat = (tex) => new THREE.MeshStandardMaterial({
    color: 0x1a1a1a, roughness: 0.65, metalness: 0.3,
    normalMap, normalScale: new THREE.Vector2(0.3, 0.3),
    emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.6,
    transparent: true, opacity: 0,          // ← starts invisible
  });

  // Material array — matches geometry group order:
  //  0 = front face  (normal 0°)   → Harsh   (visible at rotY 0°)
  //  1 = right-back  (normal 120°) → Ashmit  (visible at rotY 240°)
  //  2 = left-back   (normal 240°) → Pranav  (visible at rotY 120°)
  //  3 = top cap
  //  4 = bottom cap
  allMaterials = [
    faceMat(harshTex),    // group 0 → Harsh
    faceMat(ashmitTex),   // group 1 → Ashmit
    faceMat(pranavTex),   // group 2 → Pranav
    baseMat(),            // group 3 → top cap
    baseMat(),            // group 4 → bottom cap
  ];

  monolith = new THREE.Mesh(geometry, allMaterials);
  scene.add(monolith);

  // ── Lighting ──
  const keyLight = new THREE.DirectionalLight(0xffffff, 2);
  keyLight.position.set(4, 6, 3);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffffff, 0.6);
  rimLight.position.set(-3, 2, -4);
  scene.add(rimLight);

  scene.add(new THREE.AmbientLight(0x444444, 0.4));

  // ── Start render loop ──
  isDisposed = false;
  animate();
}

// ── Render loop ────────────────────────────────────────────────────────────
function animate() {
  if (isDisposed) return;
  animFrameId = requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  if (monolith && !reducedMotion) {
    monolith.position.y = Math.sin(elapsed * 0.8) * 0.04;
  }

  renderer.render(scene, camera);
}

// ── Scroll-driven update ───────────────────────────────────────────────────
// progress ∈ [0, 1] maps to scrolling through the #founders section.
//
// Timing budget (3 panels, each 100 vh):
//   0.00 – 0.08  fade in
//   0.08 – 0.28  Harsh   (front face, rotY = 0)
//   0.28 – 0.38  rotate to Pranav  (120°)
//   0.38 – 0.61  Pranav  (rotY = 2π/3)
//   0.61 – 0.71  rotate to Ashmit  (240°)
//   0.71 – 0.92  Ashmit  (rotY = 4π/3)
//   0.92 – 1.00  fade out
export function updateMonolith(progress) {
  if (!monolith) return;

  // ── Opacity ──
  let opacity;
  if (progress < 0.08)      opacity = progress / 0.08;
  else if (progress > 0.92) opacity = (1 - progress) / 0.08;
  else                       opacity = 1;
  setMaterialsOpacity(Math.max(0, Math.min(1, opacity)));

  // ── Rotation ──
  const ROT_STEP = (2 * Math.PI) / 3;   // 120°
  let rotY;

  if (progress < 0.28) {
    rotY = 0;                                                       // Harsh
  } else if (progress < 0.38) {
    rotY = smoothstep((progress - 0.28) / 0.10) * ROT_STEP;        // → Pranav
  } else if (progress < 0.61) {
    rotY = ROT_STEP;                                                // Pranav
  } else if (progress < 0.71) {
    rotY = ROT_STEP + smoothstep((progress - 0.61) / 0.10) * ROT_STEP;  // → Ashmit
  } else {
    rotY = 2 * ROT_STEP;                                           // Ashmit
  }

  monolith.rotation.y = rotY;
}

// ── Resize ─────────────────────────────────────────────────────────────────
export function resizeMonolith() {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ── Dispose ────────────────────────────────────────────────────────────────
export function disposeMonolith() {
  isDisposed = true;
  if (animFrameId) cancelAnimationFrame(animFrameId);

  if (monolith) {
    monolith.geometry.dispose();
    for (const m of allMaterials) {
      if (m.map) m.map.dispose();
      if (m.normalMap) m.normalMap.dispose();
      if (m.emissiveMap) m.emissiveMap.dispose();
      m.dispose();
    }
  }

  if (renderer) renderer.dispose();
  scene = camera = renderer = monolith = null;
  allMaterials = [];
}
