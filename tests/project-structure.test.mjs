import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const rootFiles = await readdir(root);
const sources = rootFiles.filter(name => /\.(html|css|js|mjs)$/.test(name));
sources.push('netlify/functions/cloudflare-connections.mjs');

test('remaining website sources use existing modules and no removed experiment scripts', async () => {
  for (const name of sources) {
    const source = await readFile(resolve(root, name), 'utf8');
    assert.doesNotMatch(source, /gemini|cloudflare-test|CLOUDFLARE-EXPERIMENT|["']script\.js["']/i, name);
    for (const match of source.matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) {
      const importedFile = resolve(root, dirname(name), match[1]);
      assert.ok((await stat(importedFile)).isFile(), name + ': ' + match[1]);
    }
  }
  assert.deepEqual(await readdir(resolve(root, 'netlify/functions')), ['cloudflare-connections.mjs']);
});

test('all original Figma export records still point to retained artwork', async () => {
  const exports = JSON.parse(await readFile(resolve(root, 'tests/figma-assets.json'), 'utf8'));
  assert.ok(exports.length > 0);
  for (const item of exports) {
    assert.ok(item.path.startsWith('assets/'), item.path);
    assert.ok((await stat(resolve(root, item.path))).size > 0, item.path);
  }
});

test('removed CSS belongs to no remaining HTML or dynamically created website component', async () => {
  const unusedClasses = [
    'category-intro', 'category-grid', 'category-tile', 'category-shape', 'category-kicker',
    'category-underline', 'category-icon', 'category-title', 'category-photography',
    'category-arrow', 'category-music', 'category-film', 'category-books', 'category-art',
    'category-fashion', 'intro-description', 'intro-discover', 'home-title', 'home-copy',
    'home-caption', 'home-thread', 'home-start', 'home-note', 'start-card', 'start-copy', 'start-submit'
  ];
  for (const name of sources.filter(name => /\.(html|js|mjs)$/.test(name))) {
    const source = await readFile(resolve(root, name), 'utf8');
    for (const className of unusedClasses) assert.ok(!source.includes(className), name + ': ' + className);
  }
});
