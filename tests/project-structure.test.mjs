import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const rootFiles = await readdir(root);
const sources = rootFiles.filter(name => /\.(html|css|js|mjs)$/.test(name));
for (const name of await readdir(resolve(root, 'css'))) {
  sources.push('css/' + name);
}
for (const name of await readdir(resolve(root, 'js'))) {
  sources.push('js/' + name);
}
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

// Eén ingang per pagina voorkomt dat de oude en nieuwe code tegelijk starten.
test('each interactive HTML page loads exactly one page module', async () => {
  const pageScripts = {
    'index.html': 'js/home.js', 'start.html': 'js/start.js', 'artists.html': 'js/start.js',
    'intro.html': 'js/intro.js', 'topic.html': 'js/topic.js', 'reveal.html': 'js/reveal.js',
    'connection.html': 'js/connection.js', 'pair.html': 'js/connection.js', 'route.html': 'js/route.js'
  };
  for (const [page, expectedScript] of Object.entries(pageScripts)) {
    const html = await readFile(resolve(root, page), 'utf8');
    const scripts = [...html.matchAll(/<script\b[^>]*>/g)];
    assert.equal(scripts.length, 1, page);
    assert.match(scripts[0][0], /type="module"/, page);
    assert.ok(scripts[0][0].includes('src="' + expectedScript + '"'), page);
  }
});

test('pages load the shared CSS before page styles without duplicate stylesheets', async () => {
  for (const page of rootFiles.filter(name => name.endsWith('.html'))) {
    const html = await readFile(resolve(root, page), 'utf8');
    const styles = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(styles, page === 'explore.html' ? ['css/base.css'] : ['css/base.css', 'css/pages.css'], page);
  }
});

// De browser moet ieder lokaal bestand kunnen laden zonder cirkel in de imports.
test('all JavaScript imports form a complete graph without circular dependencies', async () => {
  const visiting = new Set();
  const checked = new Set();
  async function checkImports(filename) {
    assert.equal(visiting.has(filename), false, 'Circular import: ' + filename);
    if (checked.has(filename)) {
      return;
    }
    visiting.add(filename);
    const source = await readFile(filename, 'utf8');
    for (const imported of source.matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) {
      await checkImports(resolve(dirname(filename), imported[1]));
    }
    visiting.delete(filename);
    checked.add(filename);
  }
  for (const name of sources) {
    if (/\.(js|mjs)$/.test(name)) {
      await checkImports(resolve(root, name));
    }
  }
});
