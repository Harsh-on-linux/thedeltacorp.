import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectMedia } from '../js/projects.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(ids.length, new Set(ids).size, 'Page IDs must be unique');
assert.equal([...html.matchAll(/<h1\b/g)].length, 1, 'The page needs one main heading');

for (const [, attribute, target] of html.matchAll(/\b(src|href)="([^"]*)"/g)) {
  assert.ok(target && target !== '#', `Empty ${attribute} destination`);
  if (target.startsWith('#')) {
    assert.ok(ids.includes(target.slice(1)), `Missing anchor ${target}`);
  } else if (!/^(?:[a-z]+:|\/\/)/i.test(target)) {
    assert.ok(existsSync(resolve(root, target.split(/[?#]/)[0])), `Missing local asset ${target}`);
  }
}

for (const module of ['main.js', 'grid.js', 'grid-math.js', 'scene-math.js', 'brand-math.js', 'intro-startup.js', 'intro.js', 'intro-art.js', 'intro-math.js', 'projects.js', 'text-motion.js', 'text-motion-math.js']) {
  const path = resolve(root, 'js', module);
  const source = readFileSync(path, 'utf8');
  for (const [, dependency] of source.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
    assert.ok(existsSync(resolve(dirname(path), dependency.split(/[?#]/)[0])), `Missing module ${dependency}`);
  }
}

for (const project of Object.values(projectMedia)) {
  assert.ok(project.images.length > 0, `${project.name} needs gallery images`);
  const media = [project.cover, project.video, ...project.images.map(image => image.src)].filter(Boolean);
  for (const asset of new Set(media)) {
    assert.ok(existsSync(resolve(root, asset)), `Missing project media ${asset}`);
  }
}
const css = readFileSync(resolve(root, 'css/style.css'), 'utf8');
for (const [, dependency] of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
  assert.ok(existsSync(resolve(root, 'css', dependency)), `Missing stylesheet asset ${dependency}`);
}
const font = readFileSync(resolve(root, 'assets/fonts/instrument-serif-italic.woff2'));
assert.equal(font.subarray(0, 4).toString(), 'wOF2', 'The self-hosted font must be WOFF2');
console.log('Site integrity passed: unique headings/IDs, anchors, local assets, and module imports.');
