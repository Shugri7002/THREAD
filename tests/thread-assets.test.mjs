import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, extname, dirname, relative } from 'node:path';

import { DESIGN } from '../js/design.mjs';

const root = resolve(import.meta.dirname, '..');
const files = (await readdir(root)).filter(name => /\.(?:html|css|js|mjs)$/.test(name));
for (const name of await readdir(resolve(root, 'css'))) {
  files.push('css/' + name);
}
for (const name of await readdir(resolve(root, 'js'))) {
  files.push('js/' + name);
}
const text = Object.fromEntries(await Promise.all(files.map(async name => [name, await readFile(resolve(root, name), 'utf8')])));
const assetPaths = new Set();
function collect(value) {
  if (typeof value === 'string' && value.startsWith('assets/')) assetPaths.add(value);
  else if (Array.isArray(value)) value.forEach(collect);
  else if (value && typeof value === 'object') Object.values(value).forEach(collect);
}
collect(DESIGN);
for (const [file, source] of Object.entries(text)) {
  for (const match of source.matchAll(/['"](assets\/[^'"\s]+\.(?:svg|png|webp|jpg|jpeg|ttf))['"]/g)) assetPaths.add(match[1]);
  // CSS-paden beginnen bij het stylesheet, niet bij de HTML-pagina.
  if (file.endsWith('.css')) {
    for (const match of source.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      assert.doesNotMatch(match[1], /^(?:https?:|data:)/, file + ': expected a retained local asset');
      const asset = relative(root, resolve(root, dirname(file), match[1])).replaceAll('\\', '/');
      assert.ok(asset.startsWith('assets/'), file + ': ' + match[1]);
      assetPaths.add(asset);
    }
  }
}
for (let i = 0; i < 7; i++) assetPaths.add('assets/figma/route-title-' + i + '.svg');

test('every local image, font and decorative asset reference exists and is non-empty', async () => {
  for (const path of assetPaths) {
    const data = await readFile(resolve(root, path));
    assert.ok(data.length > 0, path + ' is empty');
    if (extname(path) === '.svg') assert.match(data.toString('utf8', 0, 1000), /<svg\b/, path);
    if (extname(path) === '.png') {
      const signature = data.subarray(0, 8).toString('hex');
      // Some untouched Sprint 2 PNG filenames already contain valid JPEG data.
      assert.ok(signature === '89504e470d0a1a0a' || (!path.startsWith('assets/figma/') && signature.startsWith('ffd8ff')), path);
    }
  }
});

test('all local navigation, scripts and stylesheets resolve; rendered images have alt attributes', async () => {
  for (const [file, source] of Object.entries(text).filter(([name]) => name.endsWith('.html'))) {
    for (const tag of source.matchAll(/<(?:a|link|script|img)\b[^>]*\b(?:src|href)="([^"]+)"[^>]*>/g)) {
      const href = tag[1];
      if (href.startsWith('#')) {
        assert.ok(source.includes('id="' + href.slice(1) + '"'), file + ': missing anchor');
        continue;
      }
      if (/^(?:https?:|data:)/.test(href)) continue;
      assert.notEqual(href, 'undefined', file + ': undefined asset');
      const path = href.split(/[?#]/)[0];
      assert.ok((await stat(resolve(root, path))).isFile(), file + ': ' + href);
      if (/^<img\b/.test(tag[0])) assert.match(tag[0], /\balt="/, file + ': missing alt');
    }
  }
});

test('all 30 inspected Figma screens have an implemented page and a local comparison screenshot', async () => {
  const screens = JSON.parse(await readFile(resolve(root, 'tests/figma-screens.json'), 'utf8'));
  assert.equal(screens.length, 30);
  assert.equal(new Set(screens.map(screen => screen.id)).size, 30);
  for (const screen of screens) {
    assert.equal(screen.width, 390);
    assert.equal(screen.inspected, true);
    assert.ok((await stat(resolve(root, screen.page))).size > 0);
    assert.ok((await stat(resolve(root, screen.reference))).size > 0);
  }
});

test('static HTML pages close their elements in order and contain no duplicate IDs', () => {
  // Deze eenvoudige controle past bij onze statische HTML, zonder inline scripts.
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  for (const [file, source] of Object.entries(text).filter(([name]) => name.endsWith('.html'))) {
    const stack = [];
    const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, file + ': duplicate ID');
    for (const match of source.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi)) {
      const tag = match[2].toLowerCase();
      if (voidTags.has(tag)) continue;
      if (match[1]) assert.equal(stack.pop(), tag, file + ': wrong closing tag ' + match[0]);
      else stack.push(tag);
    }
    assert.deepEqual(stack, [], file + ': unclosed tags');
  }
});

test('production code has no temporary Figma URLs and preserves protected integration files', async () => {
  for (const [name, source] of Object.entries(text)) assert.doesNotMatch(source, /figma\.com\/api\/mcp\/asset\//, name);
  const provider = await readFile(resolve(root, 'netlify/functions/cloudflare-connections.mjs'), 'utf8');
  assert.match(provider, /@cf\/meta\/llama-3.3-70b-instruct-fp8-fast/);
  assert.match(provider, /process\.env\.CLOUDFLARE_API_TOKEN/);
  for (const [name, source] of Object.entries(text)) {
    if (/\.(js|mjs)$/.test(name)) {
      assert.doesNotMatch(source, /Bearer |CLOUDFLARE_API_TOKEN/, name);
    }
  }
});

test('all active header logos are transparent; the replacement preserves the original Start logo vectors', async () => {
  const active = ['start.html', 'intro.html', 'topic.html', 'reveal.html', 'connection.html', 'pair.html', 'route.html'];
  const logos = new Set(DESIGN.catalog.flatMap(subject => [subject.logo, subject.introLogo]));
  for (const page of active) {
    const logo = text[page].match(/<img\b[^>]*src="([^"]+)"[^>]*id="thread-logo"/);
    assert.ok(logo, page);
    logos.add(logo[1]);
  }
  for (const logo of logos) {
    const svg = await readFile(resolve(root, logo), 'utf8');
    // Clip rectangles in defs are masks, not painted backgrounds.
    const painted = svg.replace(/<defs>[\s\S]*?<\/defs>/g, '');
    assert.doesNotMatch(painted, /<rect\b|d="M85 0H0V(?:30|35)H85V0Z"/, logo);
    assert.doesNotMatch(svg, /<image\b/, logo);
  }
  const original = await readFile(resolve(root, 'assets/figma/2328-6403-imgThreadLogoExactTrace2.svg'), 'utf8');
  const replacement = await readFile(resolve(root, 'assets/figma/2328-6586-imgThreadLogoExactTrace3.svg'), 'utf8');
  const paths = svg => [...svg.matchAll(/<path\b[^>]*>/g)].map(match => match[0]).filter(tag => !tag.includes('M85 0H0V35H85V0Z'));
  assert.deepEqual(paths(replacement), paths(original));
  assert.equal(replacement.match(/viewBox="([^"]+)"/)[1], original.match(/viewBox="([^"]+)"/)[1]);
  assert.doesNotMatch(text['css/pages.css'], /mix-blend-mode/);
});
