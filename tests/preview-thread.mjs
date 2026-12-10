// Eenvoudige lokale preview. Deze server leest geen sleutels en belt geen AI aan.
// Met --offline-fixtures krijg je herkenbare voorbeeldverbindingen om te oefenen.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const fixtures = process.argv.includes('--offline-fixtures');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8' };
const publicFiles = new Set([
  'index.html', 'start.html', 'intro.html', 'topic.html', 'reveal.html',
  'connection.html', 'route.html', 'artists.html', 'pair.html', 'explore.html',
  'thread-wikipedia.mjs', 'thread-state.mjs', 'thread-topics.mjs', 'thread-content.mjs',
  'thread-design.mjs', 'thread-editorial.mjs', 'style.css', 'thread-figma.css'
]);
createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  response.setHeader('Cache-Control', 'no-store');
  if (path === '/.netlify/functions/cloudflare-connections' && fixtures && request.method === 'POST') {
    request.resume();
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ verified: false, notice: 'Offline QA fixture', connections: [{
      topicName: 'Offline example topic', category: 'Photography', explanation: 'Synthetic offline QA result. This is not a cultural claim or a live AI response.',
      sourceUrl: 'https://example.com/offline-fixture', confidence: 'low', verified: false, sourceVerified: false
    }] }));
    return;
  }
  try {
    const relative = decodeURIComponent(path === '/' ? '/index.html' : path).slice(1);
    const file = resolve(root, relative);
    // Nieuwe HTML-pagina's en scripts in js/ zijn direct beschikbaar in de preview.
    const publicPage = dirname(file) === root && extname(file) === '.html';
    const publicScript = file.startsWith(resolve(root, 'js') + sep) && ['.js', '.mjs'].includes(extname(file));
    const publicAsset = file.startsWith(resolve(root, 'assets') + sep);
    const allowedFile = publicFiles.has(relative) || publicPage || publicScript || publicAsset;
    if (!file.startsWith(root + sep) || allowedFile === false || !types[extname(file)]) {
      throw new Error('Not public');
    }
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] });
    response.end(content);
  } catch { if (!response.headersSent) {
    response.writeHead(404);
  } response.end('Not found'); }
}).listen(5199, '127.0.0.1', () => {
  console.log(`THREAD ${fixtures ? 'OFFLINE FIXTURE' : 'static'} preview: http://127.0.0.1:5199`);
});
