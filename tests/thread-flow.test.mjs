import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as core from '../thread-state.mjs';
import * as design from '../thread-design.mjs';
import * as topics from '../thread-topics.mjs';
import * as content from '../thread-content.mjs';
import { relationshipLine } from '../thread-editorial.mjs';

const fixture = {
  topicName: 'Offline example', category: 'Photography', explanation: 'Offline fixture; not a cultural claim.',
  sourceUrl: 'https://example.com/source', confidence: 'medium', verified: false, sourceVerified: false
};
const envelope = (connections = [fixture]) => ({ verified: false, notice: 'Unverified', connections });
const response = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers });
const clone = (value) => JSON.parse(JSON.stringify(value));
function store() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key)
  };
}
// Voer ieder paginascript met zijn eigen imports uit in de nagebootste browser.
// Alleen externe bronantwoorden worden vervangen; de paginacode wordt echt uitgevoerd.
async function loadPageScript(scriptUrl, context, replacements) {
  const loadedModules = new Map(replacements);
  async function loadModule(moduleUrl) {
    if (loadedModules.has(moduleUrl.href)) {
      return loadedModules.get(moduleUrl.href);
    }
    let source = await readFile(moduleUrl, 'utf8');
    const importedModules = [];
    const importPattern = /^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/gm;
    const imports = [...source.matchAll(importPattern)];
    for (const imported of imports) {
      const dependency = await loadModule(new URL(imported[2], moduleUrl));
      for (const importedName of imported[1].split(',')) {
        assert.ok(Object.hasOwn(dependency, importedName.trim()), moduleUrl.href + ': missing export ' + importedName.trim());
      }
      const importIndex = importedModules.push(dependency) - 1;
      source = source.replace(imported[0], 'const {' + imported[1] + '} = importedModules[' + importIndex + '];');
    }
    const exportedNames = [];
    for (const exported of source.matchAll(/^export (?:async )?(?:function|const|let) (\w+)/gm)) {
      exportedNames.push(exported[1]);
    }
    source = source.replace(/^export \{([^}]+)\};?/gm, function collectExports(statement, names) {
      for (const name of names.split(',')) {
        exportedNames.push(name.trim());
      }
      return '';
    });
    source = source.replace(/^export /gm, '');
    const wrapper = '(function(importedModules) { "use strict";\n' + source
      + '\nreturn {' + exportedNames.join(',') + '};\n})';
    const moduleFunction = vm.runInContext(wrapper, context, { filename: moduleUrl.pathname });
    const moduleExports = moduleFunction(importedModules);
    loadedModules.set(moduleUrl.href, moduleExports);
    return moduleExports;
  }
  return loadModule(scriptUrl);
}

async function mount(page, storage, { search = '', htmlFile, profile = null, profiles = {}, profileLoader, profileLookup, denyStorageAccess = false,
  fetch = async () => { throw new Error('Offline: unexpected fetch'); } } = {}) {
  class Element {
    constructor(tag = 'div') { this.tag = tag; this.children = []; this.listeners = {}; this.attributes = {}; this.dataset = {}; this.value = ''; this.hidden = false; this.textContent = ''; this.disabled = false; }
    set src(value) {
      this._src = value;
      // Model the browser bug: hidden lazy images can defer their request indefinitely.
      if (this.hidden && this.loading === 'lazy') { this.complete = false; this.naturalWidth = 0; return; }
      this.complete = true; this.naturalWidth = 1; this.onload?.();
    }
    get src() { return this._src; }
    removeAttribute(name) { delete this.attributes[name]; }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    // Bestaande kliktests moeten ook de via onclick gekoppelde actie uitvoeren.
    set onclick(handler) { this.listeners.click = handler; }
    get onclick() { return this.listeners.click; }
    focus() { this.focused = true; }
    requestSubmit() { this.listeners.submit({ preventDefault() {} }); }
  }
  const htmlPage = { home: 'index', start: 'start', intro: 'intro', topic: 'topic', connections: 'reveal', pair: 'pair', connection: 'connection', route: 'route' }[page];
  const html = await readFile(new URL(`../${htmlFile || htmlPage + '.html'}`, import.meta.url), 'utf8');
  const elements = Object.fromEntries([...html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)]
    .map((match) => { const node = new Element(match[1]); node.hidden = /\bhidden\b/.test(match[2]); const topic = match[2].match(/data-start-topic="([^"]+)"/); if (topic) node.dataset.startTopic = topic[1]; return [match[3], node]; }));
  const events = {};
  const timers = new Map();
  let timerId = 0;
  let now = 100000;
  const location = { search, href: '' };
  const context = vm.createContext({
    quickReadContent: content.quickReadContent,
    topicOneLiner: content.topicOneLiner, topicEvidence: (name, category) => content.topicEvidence(name, category, { storage }),
    imagePresentation: content.imagePresentation, relationshipLine,
    CONNECTION_ARROWS: content.CONNECTION_ARROWS,
    topicImage: (name, category, options) => content.topicImage(name, category, { storage: options?.storage || storage }),
    resolveTopicImage: async (name, category, options) => {
      const imageStorage = options?.storage || storage;
      const cached = content.topicImage(name, category, { storage: imageStorage });
      if (cached) return cached;
      const factual = profileLoader ? await profileLoader(name) : profiles[name] || profile;
      return factual ? content.resolveTopicImage(name, category, { profile: factual, storage: imageStorage }) : null;
    },
    getTopicProfile: profileLookup || (async name => profiles[name] || profile), document: {
    body: { dataset: { threadPage: page } }, getElementById: (id) => elements[id] || null,
    createElement: (tag) => new Element(tag)
    , querySelectorAll: (selector) => selector === '[data-start-topic]' ? Object.values(elements).filter(node => node.dataset.startTopic) : []
  }, localStorage: storage, location, history: { replaceState: (_a, _b, url) => { location.search = url.slice(url.indexOf('?')); } },
  window: { addEventListener: (name, fn) => { events[name] = fn; } },
  crypto: { randomUUID: () => 'offline-thread' }, URL, URLSearchParams, AbortController,
  Date: { now: () => now }, fetch, TypeError,
  setTimeout: (fn, ms) => { timers.set(++timerId, { fn, ms }); return timerId; }, clearTimeout: (id) => timers.delete(id) });
  if (denyStorageAccess) {
    Object.defineProperty(context, 'localStorage', { get() { throw new Error('Storage access denied'); } });
  }
  const scriptPath = html.match(/<script\b[^>]*src="([^"]+)"/)[1];
  const contentReplacements = {
    ...content,
    getTopicProfile: context.getTopicProfile,
    topicEvidence: context.topicEvidence,
    topicImage: context.topicImage,
    resolveTopicImage: context.resolveTopicImage
  };
  // Productiefuncties zijn alleen via imports beschikbaar, net als in een echte browser.
  for (const name of Object.keys(contentReplacements)) {
    delete context[name];
  }
  delete context.relationshipLine;
  const replacements = [
    [new URL('../thread-state.mjs', import.meta.url).href, core],
    [new URL('../thread-design.mjs', import.meta.url).href, design],
    [new URL('../thread-topics.mjs', import.meta.url).href, topics],
    [new URL('../thread-content.mjs', import.meta.url).href, contentReplacements]
  ];
  const pageScript = await loadPageScript(new URL('../' + scriptPath, import.meta.url), context, replacements);
  return { elements, location, events, timers, advance: (ms) => { now += ms; },
    click: (id) => elements[id].listeners.click(),
    submit: () => elements['start-thread-form'].listeners.submit({ preventDefault() {} }),
    generate: () => pageScript.discoverConnections() };
}

test('optional source links survive rendering, saved state and Continue without invented links', async () => {
  const storage = store();
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'optional-source')));
  const result = { ...fixture, sourceUrl: null, confidence: 'low' };
  const page = await mount('connections', storage, { fetch: async () => response({ ...envelope([result]), diagnostics: { returned: 1 } }) });
  await page.click('generate-connections');
  const body = page.elements['ai-results'].children[0].children[0];
  assert.equal(body.children[3].tag, 'span');
  assert.equal(body.children[3].textContent, 'Source link unavailable');
  const state = core.loadState(storage);
  assert.equal(state.steps[0].results[0].sourceUrl, null);
  assert.equal(Object.hasOwn(state.steps[0], 'diagnostics'), false);
  const explanation = await mount('connection', storage, { search: '?thread=optional-source&step=0&choice=0' });
  assert.equal(explanation.elements['connection-source'].href, undefined);
  assert.equal(explanation.elements['connection-source'].textContent, 'Source link unavailable');
  await explanation.click('continue-connection');
  assert.equal(core.loadState(storage).steps[1].topic, result.topicName);
  assert.match(explanation.location.href, /intro.html.*step=1/);
});

test('state validates storage, preserves earlier steps and resolves historical URLs', () => {
  const storage = store();
  assert.equal(core.loadState(storage), null);
  storage.setItem(core.STATE_KEY, '{');
  assert.equal(core.loadState(storage), null);
  const state = core.newThread(' Frank Ocean ', 'offline-thread');
  state.steps[0].results = [fixture];
  const next = core.continueThread(state, 0, fixture);
  assert.deepEqual(next.steps.map((step) => step.topic), ['Frank Ocean', fixture.topicName]);
  assert.equal(state.steps.length, 1);
  assert.equal(core.requestedStep(next, '?thread=offline-thread&step=0'), 0);
  assert.equal(core.requestedStep(next, '?thread=old-thread&step=0'), -1);
  assert.equal(core.requestedStep(next, '?step=oops'), -1);
  assert.equal(core.requestedStep(next, '?step=1000'), -1);
  storage.setItem(core.STATE_KEY, JSON.stringify(next));
  assert.deepEqual(core.loadState(storage), next);
  assert.throws(() => core.continueThread(state, 0, { ...fixture, topicName: 'Not selected' }));
  assert.throws(() => core.newThread('\u0000', 'test'));
  for (const change of [{ sourceUrl: 'javascript:alert(1)' }, { sourceUrl: 'https://user:pass@example.com' }, { explanation: '' }, { category: 'Fake' }, { verified: true }]) {
    assert.equal(core.validResults(envelope([{ ...fixture, ...change }])), false);
  }
  assert.equal(core.validResults(envelope([])), true);
  assert.equal(core.SURPRISE_TOPICS.length >= 18, true);
  for (const topic of core.SURPRISE_TOPICS) assert.equal(core.validTopic(topic), true);
  assert.notEqual(core.surpriseTopic(core.SURPRISE_TOPICS[0], () => 0), core.SURPRISE_TOPICS[0]);
});

test('stored categories and continuation indices must have the expected types', () => {
  const storage = store();
  for (const category of [false, 0, '', [], {}]) {
    const state = core.newThread('Frank Ocean', 'category-check');
    state.steps[0].category = category;
    storage.setItem(core.STATE_KEY, JSON.stringify(state));
    assert.equal(core.loadState(storage), null, 'invalid category: ' + JSON.stringify(category));
  }
  const state = core.newThread('Frank Ocean', 'index-check');
  state.steps[0].results = [fixture];
  for (const index of ['0', -1, 0.5, 1, NaN, Infinity]) {
    assert.throws(() => core.continueThread(state, index, fixture), /Choose a connection/);
  }
  for (const category of [null, ...core.CATEGORIES]) {
    state.steps[0].category = category;
    storage.setItem(core.STATE_KEY, JSON.stringify(state));
    assert.ok(core.loadState(storage));
  }
});

test('continuation accepts step 200 but refuses step 201 and overlong topic names without changing history', () => {
  const state = core.newThread('Starting topic', 'limit-check');
  state.steps = Array.from({ length: 199 }, (_, index) => ({
    topic: 'Visited topic ' + index, category: null, via: null, results: null
  }));
  state.steps[198].results = [fixture];
  const next = core.continueThread(state, 198, fixture);
  assert.equal(next.steps.length, 200);
  assert.equal(state.steps.length, 199);
  const lastConnection = { ...fixture, topicName: 'Another new subject' };
  next.steps[199].results = [lastConnection];
  assert.throws(() => core.continueThread(next, 199, lastConnection), /200 steps/);
  assert.equal(next.steps.length, 200);
  const long = { ...fixture, topicName: 'A'.repeat(161) };
  state.steps[198].results = [long];
  assert.throws(() => core.continueThread(state, 198, long), /too long/);
  assert.equal(state.steps.length, 199);
});

test('start, intro, real endpoint contract, continue, back, history and restart work offline', async () => {
  const storage = store();
  storage.setItem('unrelated', 'keep');
  const start = await mount('start', storage);
  start.click('surprise-topic');
  assert.ok(core.SURPRISE_TOPICS.includes(core.loadState(storage).steps[0].topic));
  assert.match(start.location.href, /^intro.html\?thread=offline-thread&step=0$/);
  start.elements['topic-input'].value = 'Frank Ocean';
  start.submit();
  assert.match(start.location.href, /^intro.html\?thread=offline-thread&step=0$/);
  const visualIntro = await mount('intro', storage, { search: '?thread=offline-thread&step=0' });
  assert.match(visualIntro.elements['intro-next'].href, /^topic.html\?thread=offline-thread&step=0$/);
  const intro = await mount('topic', storage, { search: '?thread=offline-thread&step=0' });
  assert.equal(intro.elements['current-topic'].textContent, 'Frank Ocean');
  assert.match(intro.elements['discover-link'].href, /reveal.html.*discover=1/);
  let calls = 0;
  const connections = await mount('connections', storage, {
    search: '?thread=offline-thread&step=0', fetch: async (url, options) => {
      calls++;
      assert.equal(url, '/.netlify/functions/cloudflare-connections');
      const request = JSON.parse(options.body);
      assert.equal(request.topic, 'Frank Ocean');
      assert.deepEqual(request.excludedTopics, ['Frank Ocean']);
      assert.match(request.topicContext, /Channel Orange/);
      assert.equal(options.method, 'POST');
      assert.equal(options.headers.Authorization, undefined);
      return response(envelope());
    }
  });
  await connections.click('generate-connections');
  assert.equal(calls, 1);
  const card = connections.elements['ai-results'].children[0];
  const body = card.children[0];
  assert.equal(body.children[1].textContent, fixture.topicName);
  assert.equal(body.children[2].textContent, fixture.explanation);
  assert.equal(body.children[3].rel, 'noopener noreferrer');
  body.children.at(-1).listeners.click();
  assert.match(connections.location.href, /connection.html.*step=0&choice=0$/);
  assert.equal(core.loadState(storage).steps.length, 1, 'selection previews the connection');
  const pair = await mount('pair', storage, { search: '?thread=offline-thread&step=0&choice=0' });
  assert.match(pair.elements['reveal-connection'].href, /connection.html.*step=0&choice=0$/);
  const explanation = await mount('connection', storage, { search: '?thread=offline-thread&step=0&choice=0' });
  assert.equal(explanation.elements['connection-text'].textContent, fixture.explanation);
  assert.equal(explanation.elements['connection-source'].href, fixture.sourceUrl);
  await explanation.click('continue-connection');
  assert.match(explanation.location.href, /intro.html.*step=1$/);
  assert.deepEqual(JSON.parse(storage.getItem('visitedTopics')), ['Frank Ocean', fixture.topicName]);
  const next = await mount('topic', storage, { search: '?thread=offline-thread&step=1' });
  assert.equal(next.elements['current-topic'].textContent, fixture.topicName);
  assert.equal(next.elements['previous-connection'], undefined);
  const back = await mount('connections', storage, { search: '?thread=offline-thread&step=0' });
  assert.equal(back.elements['ai-results'].children.length, 1);
  const route = await mount('route', storage);
  assert.equal(route.elements['visited-topics'].children.length, 2);
  assert.equal(route.elements['visited-topics'].children[0].children[1].children[0].textContent, 'Frank Ocean');
  const restart = await mount('start', storage);
  restart.elements['topic-input'].value = 'Spirited Away';
  restart.submit();
  assert.deepEqual(JSON.parse(storage.getItem('visitedTopics')), ['Spirited Away']);
  assert.equal(storage.getItem('unrelated'), 'keep');
});

test('loading, double-submit prevention, quota, empty results, errors and safe text rendering', async () => {
  for (const kind of ['success', 'empty', 'quota', 'server', 'invalid', 'non-json', 'network']) {
    const storage = store();
    storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'test')));
    let release;
    let calls = 0;
    const page = await mount('connections', storage, { search: '?thread=test&step=0', fetch: async () => {
      calls++;
      return new Promise((resolve, reject) => { release = () => {
        if (kind === 'network') return reject(new TypeError('Offline'));
        resolve(kind === 'quota' ? response({}, 429, { 'Retry-After': '60' })
          : kind === 'server' ? response({}, 503)
          : kind === 'non-json' ? new Response('not json')
          : kind === 'invalid' ? response(envelope([{ ...fixture, sourceUrl: 'javascript:alert(1)' }]))
          : response(envelope(kind === 'empty' ? [] : [{ ...fixture, topicName: '<img src=x onerror=alert(1)>' }])));
      }; });
    } });
    const pending = page.click('generate-connections');
    assert.equal(page.elements['loading-connections'].hidden, false);
    assert.equal(page.elements['generate-connections'].disabled, true);
    await page.click('generate-connections');
    assert.equal(calls, 1);
    release();
    await pending;
    assert.equal(page.elements['loading-connections'].hidden, true);
    assert.equal(page.elements['ai-results'].attributes['aria-busy'], 'false');
    if (kind === 'success') assert.equal(page.elements['ai-results'].children[0].children[0].children[1].textContent, '<img src=x onerror=alert(1)>');
    else if (kind === 'empty') assert.match(page.elements['ai-results'].children[0].textContent, /No connections/);
    else assert.equal(page.elements['flow-error'].hidden, false);
    if (kind === 'quota') assert.equal(Number(storage.getItem('threadNextRequestAt')), 160000);
    assert.equal(calls, 1);
  }
});

test('invalid entry, missing thread, stale URL and unavailable storage have recovery paths', async () => {
  const storage = store();
  const start = await mount('start', storage);
  start.elements['topic-input'].value = ' \n ';
  start.submit();
  assert.equal(start.location.href, '');
  assert.equal(start.elements['flow-error'].hidden, false);
  for (const page of ['topic', 'connections', 'route']) {
    const mounted = await mount(page, storage);
    assert.equal(mounted.elements['missing-thread'].hidden, false);
  }
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('New topic', 'new')));
  const stale = await mount('topic', storage, { search: '?thread=old&step=0' });
  assert.equal(stale.elements['missing-thread'].hidden, false);
  const blocked = { getItem: () => { throw new Error('Storage denied'); }, setItem: () => { throw new Error('Storage denied'); } };
  const denied = await mount('start', blocked);
  denied.elements['topic-input'].value = 'Frank Ocean';
  denied.submit();
  assert.match(denied.elements['flow-error'].textContent, /could not be saved/);
  const deniedAccess = await mount('start', storage, { denyStorageAccess: true });
  deniedAccess.elements['topic-input'].value = 'Frank Ocean';
  deniedAccess.submit();
  assert.match(deniedAccess.elements['flow-error'].textContent, /could not be saved/);
});

test('a saved primary thread still starts when the supplemental visited names cannot be written', async () => {
  const storage = store();
  const write = storage.setItem;
  storage.setItem = (key, value) => {
    if (key === 'visitedTopics') throw new Error('Supplemental storage is full');
    write(key, value);
  };
  const page = await mount('start', storage);
  page.elements['topic-input'].value = 'Frank Ocean';
  page.submit();
  assert.equal(core.loadState(storage).steps[0].topic, 'Frank Ocean');
  assert.match(page.location.href, /^intro.html\?/);
  assert.equal(page.elements['flow-error'].hidden, true);
});

test('Continue keeps the original thread identity while public information is loading', async () => {
  const storage = store();
  const original = core.newThread('Frank Ocean', 'original');
  original.steps[0].results = [fixture];
  storage.setItem(core.STATE_KEY, JSON.stringify(original));
  let release;
  const page = await mount('connection', storage, {
    search: '?thread=original&step=0&choice=0',
    profileLookup: () => new Promise(resolve => { release = resolve; })
  });
  const pending = page.click('continue-connection');
  const replacement = core.newThread('Frank Ocean', 'replacement');
  replacement.steps[0].results = [fixture];
  storage.setItem(core.STATE_KEY, JSON.stringify(replacement));
  page.events.storage({ key: core.STATE_KEY });
  release(null);
  await pending;
  assert.deepEqual(core.loadState(storage), replacement);
  assert.equal(page.location.href, '');
  assert.match(page.elements['flow-error'].textContent, /changed in another tab/);
});

test('the page passes the full storage interface so image caching stays within 80 entries', async () => {
  const storage = store();
  for (let index = 0; index < 80; index++) storage.setItem('threadImage:v1:old-' + index, '{}');
  storage.setItem('unrelated', 'keep');
  const name = 'Unique cache limit fixture';
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread(name, 'cache-limit')));
  const profile = { title: name, aliases: [name], category: 'Photography',
    image: { url: 'https://upload.wikimedia.org/cache-limit.jpg',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Cache_limit.jpg',
      artist: 'Offline fixture', license: 'CC BY 4.0' } };
  await mount('intro', storage, { profile });
  await new Promise(setImmediate);
  const imageKeys = [];
  for (let index = 0; index < storage.length; index++) {
    if (storage.key(index).startsWith('threadImage:v1:')) imageKeys.push(storage.key(index));
  }
  assert.equal(imageKeys.length, 80);
  assert.equal(storage.getItem('unrelated'), 'keep');
  assert.ok(core.loadState(storage));
});

test('explicit discovery runs once; refresh and Back reuse saved results', async () => {
  const storage = store();
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'test')));
  let calls = 0;
  const page = await mount('connections', storage, {
    search: '?thread=test&step=0&discover=1',
    fetch: async () => { calls++; return response(envelope()); }
  });
  await new Promise(setImmediate);
  assert.equal(calls, 1);
  assert.equal(page.location.search, '?thread=test&step=0');
  page.events.pageshow();
  assert.equal(calls, 1);
  const restored = await mount('connections', storage, { search: '?thread=test&step=0&discover=1' });
  assert.equal(restored.elements['ai-results'].children.length, 1);
  assert.equal(calls, 1);
});

test('late responses cannot overwrite a thread restarted in another tab', async () => {
  const storage = store();
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'old')));
  let release;
  const page = await mount('connections', storage, { search: '?thread=old&step=0',
    fetch: async () => new Promise((resolve) => { release = () => resolve(response(envelope())); }) });
  const pending = page.click('generate-connections');
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'new')));
  page.events.storage({ key: core.STATE_KEY });
  release();
  await pending;
  assert.equal(core.loadState(storage).id, 'new');
  assert.equal(core.loadState(storage).steps[0].results, null);
});

test('stalled requests abort and restore the UI without retrying', async () => {
  const storage = store();
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'test')));
  let calls = 0;
  const page = await mount('connections', storage, { search: '?thread=test&step=0',
    fetch: async (_url, { signal }) => { calls++; return new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
    }); } });
  const pending = page.click('generate-connections');
  [...page.timers.values()].find((timer) => timer.ms === 25000).fn();
  await pending;
  assert.match(page.elements['flow-error'].textContent, /timed out or was cancelled/);
  assert.equal(page.elements['loading-connections'].hidden, true);
  assert.equal(calls, 1);
});

test('clearing storage in another tab cancels discovery and shows the recovery screen', async () => {
  const storage = store();
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'test')));
  let signal;
  const page = await mount('connections', storage, { search: '?thread=test&step=0',
    fetch: async (_url, options) => {
      signal = options.signal;
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
      });
    } });
  const pending = page.click('generate-connections');
  storage.removeItem(core.STATE_KEY);
  storage.removeItem('threadNextRequestAt');
  page.events.storage({ key: null });
  await pending;
  assert.equal(signal.aborted, true);
  assert.equal(core.loadState(storage), null);
  assert.equal(page.elements['flow-content'].hidden, true);
  assert.equal(page.elements['missing-thread'].hidden, false);
});

test('all seven Figma subject introductions and Quick Reads use their own local artwork', async () => {
  for (const subject of design.DESIGN.catalog) {
    const storage = store();
    const state = core.newThread(subject.name, 'figma-screen');
    state.steps[0].category = subject.category;
    storage.setItem(core.STATE_KEY, JSON.stringify(state));
    const intro = await mount('intro', storage);
    assert.equal(intro.elements['intro-photo'].src, subject.photo);
    assert.equal(intro.elements['intro-heading'].src, subject.introHeading);
    assert.equal(intro.elements['intro-fallback'].hidden, true);
    assert.match(intro.elements['intro-next'].href, /topic.html.*step=0$/);
    const read = await mount('topic', storage);
    assert.equal(read.elements['topic-photo'].src, subject.photo);
    assert.equal(read.elements['topic-title-art'].src, subject.readHeading);
    assert.equal(read.elements['article-lead'].textContent, subject.lead);
    assert.equal(read.elements['article-one'].textContent, subject.paragraphs[0]);
    assert.match(read.elements['topic-back'].href, /intro.html.*step=0$/);
  }
});

test('all six Figma pair and explanation variants preserve generated data and continue through validated state', async () => {
  for (const profile of design.DESIGN.pairs) {
    const storage = store();
    const from = design.DESIGN.catalog.find(item => item.name === profile.from);
    const to = design.DESIGN.catalog.find(item => item.name === profile.to);
    const selected = { ...fixture, topicName: to.name, category: to.category,
      explanation: 'Current generated explanation, not hardcoded Figma relationship text.' };
    const state = core.newThread(from.name, 'figma-pair');
    state.steps[0].category = from.category;
    state.steps[0].results = [selected];
    storage.setItem(core.STATE_KEY, JSON.stringify(state));
    const search = '?thread=figma-pair&step=0&choice=0';
    const pair = await mount('pair', storage, { search });
    assert.equal(pair.elements['from-photo'].src, from.photo);
    assert.equal(pair.elements['to-photo'].src, to.photo);
    assert.match(pair.elements['pair-back'].href, /reveal.html.*step=0$/);
    const explanation = await mount('connection', storage, { search });
    assert.equal(explanation.elements['connection-text'].textContent, selected.explanation);
    assert.equal(explanation.elements['connection-source'].href, selected.sourceUrl);
    await explanation.click('continue-connection');
    assert.match(explanation.location.href, /intro.html.*step=1$/);
    const saved = core.loadState(storage);
    assert.equal(saved.steps[1].topic, to.name);
    assert.equal(saved.steps[1].via.explanation, selected.explanation);
    assert.equal(saved.steps[0].topic, from.name);
  }
});

test('unknown, ambiguous and long topics have honest fallbacks and recoverable selection URLs', async () => {
  for (const name of ['constructor', 'An unknown cultural topic', 'L'.repeat(160), 'Blue']) {
    const storage = store();
    storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread(name, 'unknown')));
    const intro = await mount('intro', storage);
    assert.equal(intro.elements['intro-photo'].hidden, true);
    assert.equal(intro.elements['intro-fallback'].hidden, false);
    const read = await mount('topic', storage);
    assert.equal(read.elements['topic-artwork'].hidden, true);
    assert.equal(read.elements['current-topic'].textContent, name);
  }
  assert.equal(design.designArtwork('Blue', 'Music'), null);
  const storage = store();
  const state = core.newThread('Frank Ocean', 'selected');
  state.steps[0].results = [fixture];
  storage.setItem(core.STATE_KEY, JSON.stringify(state));
  for (const page of ['pair', 'connection']) {
    for (const search of ['', '?choice=-1', '?choice=99', '?choice=1e2', '?thread=old&step=0&choice=0']) {
      const view = await mount(page, storage, { search });
      assert.equal(view.elements['missing-thread'].hidden, false);
    }
  }
  const overlong = { ...fixture, topicName: 'T'.repeat(190) };
  state.steps[0].results = [overlong];
  storage.setItem(core.STATE_KEY, JSON.stringify(state));
  const view = await mount('connection', storage, { search: '?thread=selected&step=0&choice=0' });
  await view.click('continue-connection');
  assert.equal(view.elements['flow-error'].hidden, false);
  assert.equal(core.loadState(storage).steps.length, 1);
});

test('inactive legacy artist fixtures remain compatible; topic prefill requires submission', async () => {
  for (const [at, artist] of design.DESIGN.artists.entries()) {
    const storage = store();
    storage.setItem('unrelated', 'preserve');
    const picker = await mount('start', storage, { htmlFile: 'artists.html' });
    picker.click('artist-' + at);
    assert.equal(core.loadState(storage).steps[0].topic, artist.name);
    assert.match(picker.location.href, /intro.html.*step=0$/);
    assert.equal(storage.getItem('unrelated'), 'preserve');
  }
  const prefill = await mount('start', store(), { search: '?topic=Queer%20Cinema' });
  assert.equal(prefill.elements['topic-input'].value, 'Queer Cinema');
  assert.equal(prefill.location.href, '', 'prefill does not replace a thread until submitted');
});

test('Sprint 3 active navigation has one Start page and no category or artist picker', async () => {
  const active = ['index.html', 'start.html', 'intro.html', 'topic.html', 'reveal.html', 'route.html'];
  for (const file of active) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    assert.match(html, /href="thread-figma.css"/);
    assert.match(html, /href="style.css"/);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      assert.doesNotMatch(href, /^(?:artists|explore|categories|pair|connection)\.html|[?&]category=/, file);
    }
  }
  const home = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(home, /class="home-cta" href="start.html"/);
  assert.match(home, /src="assets\/figma\/home-artwork.svg"/);
  const start = await readFile(new URL('../start.html', import.meta.url), 'utf8');
  for (const copy of ['WHERE WILL YOUR THREAD BEGIN?', 'Search for anything cultural...',
    'Music · Film · Books · Art · Photography · Fashion', 'OR START SOMEWHERE UNEXPECTED', 'SURPRISE ME']) assert.ok(start.includes(copy), copy);
  assert.doesNotMatch(start, /category-grid|data-start-topic|Choose a category|<select/);
});

test('arbitrary searches across all six categories create introductions without selection steps', async () => {
  for (const topic of ['Nina Simone', 'In the Mood for Love', 'Beloved', 'The Starry Night', 'Gordon Parks', 'Rei Kawakubo', 'Afrofuturism', 'A new cultural topic']) {
    const storage = store();
    const start = await mount('start', storage);
    start.elements['topic-input'].value = topic;
    start.submit();
    assert.match(start.location.href, /^intro.html\?thread=offline-thread&step=0$/);
    const saved = core.loadState(storage);
    assert.equal(saved.steps[0].topic, topic);
    assert.equal(saved.steps[0].category, null);
    const intro = await mount('intro', storage);
    assert.equal(intro.elements['current-topic'].textContent, topic);
    assert.equal(intro.elements['intro-photo'].hidden, true);
    
    assert.match(intro.elements['intro-next'].href, /topic.html.*step=0$/);
    assert.equal(intro.elements['topic-back'].href, 'start.html');
  }
});

test('Surprise Me starts immediately and avoids consecutive repeats across page loads', async () => {
  const storage = store();
  let previous;
  for (let at = 0; at < 30; at++) {
    const start = await mount('start', storage);
    start.click('surprise-topic');
    const topic = core.loadState(storage).steps[0].topic;
    assert.ok(core.SURPRISE_TOPICS.includes(topic));
    assert.notEqual(topic, previous);
    assert.equal(storage.getItem('threadLastSurprise'), topic);
    assert.match(start.location.href, /^intro.html\?thread=offline-thread&step=0$/);
    previous = topic;
  }
});

test('card explanation and continuation support introduction, history, resume and Back without extra AI requests', async () => {
  const storage = store();
  const state = core.newThread('Nina Simone', 'direct');
  state.steps[0].results = [fixture, { ...fixture, topicName: 'Another topic' }];
  storage.setItem(core.STATE_KEY, JSON.stringify(state));
  const results = await mount('connections', storage, { search: '?thread=direct&step=0' });
  results.elements['ai-results'].children[0].children[0].children.at(-1).listeners.click();
  assert.match(results.location.href, /connection.html.*choice=0$/);
  const explanation = await mount('connection', storage, { search: '?thread=direct&step=0&choice=0' });
  await explanation.click('continue-connection');
  const next = await mount('intro', storage, { search: '?thread=direct&step=1' });
  assert.equal(next.elements['current-topic'].textContent, fixture.topicName);
  assert.match(next.elements['topic-back'].href, /reveal.html.*step=0$/);
  assert.match(next.elements['intro-next'].href, /topic.html.*step=1$/);
  const back = await mount('connections', storage, { search: '?thread=direct&step=0' });
  back.events.pageshow();
  assert.equal(back.elements['ai-results'].children.length, 1, 'visited suggestions are hidden even in saved history');
  assert.match(back.elements['intro-link'].href, /intro.html.*step=0$/);
  back.elements['ai-results'].children[0].children[0].children.at(-1).listeners.click();
  const alternate = await mount('connection', storage, { search: '?thread=direct&step=0&choice=1' });
  await alternate.click('continue-connection');
  assert.deepEqual(core.loadState(storage).steps.map(step => step.topic), ['Nina Simone', 'Another topic']);
  const route = await mount('route', storage);
  assert.equal(route.elements['visited-topics'].children.length, 2);
  assert.match(route.elements['visited-topics'].children[0].children[1].href, /intro.html.*step=0$/);
  for (const page of ['home', 'start']) {
    const resume = await mount(page, storage);
    assert.equal(resume.elements['resume-thread'].hidden, false);
    assert.match(resume.elements['resume-thread'].href, /intro.html.*step=1$/);
  }
});

test('historical Continue branches correctly and a stale tab cannot overwrite a restarted thread', async () => {
  const storage = store();
  const first = core.newThread('Frank Ocean', 'history');
  first.steps[0].results = [fixture, { ...fixture, topicName: 'New branch' }];
  const history = core.continueThread(first, 0, fixture);
  history.steps[1].results = [{ ...fixture, topicName: 'Later topic' }];
  const later = core.continueThread(history, 1, history.steps[1].results[0]);
  storage.setItem(core.STATE_KEY, JSON.stringify(later));
  const branch = await mount('connection', storage, { search: '?thread=history&step=0&choice=0' });
  await branch.click('continue-connection');
  assert.equal(core.loadState(storage).steps.length, 3, 'stale visited suggestion cannot continue');
  assert.match(branch.elements['flow-error'].textContent, /already visited/);
  const freshBranch = await mount('connection', storage, { search: '?thread=history&step=0&choice=1' });
  await freshBranch.click('continue-connection');
  assert.equal(core.loadState(storage).steps.length, 2);
  assert.equal(core.loadState(storage).steps[1].topic, 'New branch');
  const stale = await mount('connection', storage, { search: '?thread=history&step=0&choice=0' });
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Spirited Away', 'replacement')));
  await stale.click('continue-connection');
  assert.equal(stale.elements['flow-error'].hidden, false);
  assert.equal(core.loadState(storage).id, 'replacement');
  assert.equal(stale.location.href, '');
});

test('new subject images load, credit their source, and restore the composed fallback on an image error', async () => {
  const storage = store();
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Cindy Sherman', 'image-test')));
  const profile = { title: 'Cindy Sherman', aliases: ['Cindy Sherman'], category: 'Photography',
    description: 'American photographer', extract: 'Synthetic factual-source fixture. A second source sentence.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Cindy_Sherman',
    image: { url: 'https://upload.wikimedia.org/example.jpg', artist: 'Example photographer', title: 'Cindy Sherman portrait',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Example.jpg', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' } };
  const intro = await mount('intro', storage, { profile });
  await new Promise(setImmediate);
  assert.equal(intro.elements['intro-photo'].src, profile.image.url);
  assert.equal(intro.elements['intro-photo'].hidden, false);
  assert.equal(intro.elements['intro-fallback'].hidden, true);
  assert.equal(intro.elements['topic-category'].textContent, 'Photography');
  assert.equal(intro.elements['image-credit'].hidden, false);
  intro.elements['intro-photo'].onerror();
  assert.equal(intro.elements['intro-photo'].hidden, true);
  assert.equal(intro.elements['intro-fallback'].hidden, false);
  assert.equal(intro.elements['image-credit'].hidden, true);
  const read = await mount('topic', storage, { profile });
  await new Promise(setImmediate);
  assert.equal(read.elements['article-source'].hidden, false);
  assert.match(read.elements['article-one'].textContent, /Synthetic factual-source fixture/);
  assert.equal(read.elements['topic-artwork'].hidden, false);
  read.elements['topic-photo'].onerror();
  assert.equal(read.elements['topic-fallback'].hidden, false);
  const missing = await mount('topic', storage);
  await new Promise(setImmediate);
  assert.match(missing.elements['article-one'].textContent, /reliable introduction is not available/);
  assert.equal(missing.elements['article-source'].hidden, true);
});

test('Start, Route and dynamic image composition retain local Figma artwork without debug text', async () => {
  const css = await readFile(new URL('../thread-figma.css', import.meta.url), 'utf8');
  assert.match(css, /\.figma-route-body \.figma-page\.page\.flow-page\s*\{[^}]*cloud-background\.png/);
  assert.match(css, /\.figma-intro-body \.figma-page\.page\.flow-page\s*\{[^}]*var\(--intro-bg\)/);
  for (const asset of ['route-thread.svg', 'route-step-one-grain.svg', 'route-step-two-grain.svg', 'route-step-three-grain.svg', 'route-button-grain.svg']) assert.ok(css.includes(asset), asset);
  for (const file of ['intro.html', 'topic.html', 'connection.html', 'pair.html']) {
    const html = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(html, /No matching artwork available|connection-confidence/);
  }
});

test('Start is white with a logo-only header and keeps the existing colored search controls', async () => {
  const html = await readFile(new URL('../start.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../thread-figma.css', import.meta.url), 'utf8');
  const header = html.match(/<header\b[\s\S]*?<\/header>/)[0];
  assert.match(header, /id="thread-logo"/);
  assert.doesNotMatch(header, /figma-nav-arrow|page-back|header-arrow/);
  const rule = css.match(/\.figma-start \.figma-page\.page\.flow-page\s*\{([^}]+)\}/)[1];
  assert.match(rule, /background:\s*#FFFFFF/);
  assert.doesNotMatch(rule, /url\(/);
  assert.match(css, /\.figma-start form\s*\{[^}]*background:\s*#4200F6/);
  assert.match(css, /\.figma-start form \.flow-button\[type="submit"\]\s*\{[^}]*#F238A7/);
  assert.match(css, /\.start-search \.flow-button-secondary\s*\{[^}]*background:\s*var\(--accent\)/);
  assert.match(css, /\.figma-route-body \.figma-page\.page\.flow-page\s*\{[^}]*cloud-background\.png/);
});

test('Ursula and other sourced subjects use the Frank Ocean Quick Read structure and one cached image across screens', async () => {
  const storage = store();
  const profile = { title: 'Ursula K. Le Guin', aliases: ['Ursula K. Le Guin', 'Ursula Le Guin'], category: 'Books',
    description: 'American author', extract: 'Ursula K. Le Guin was an American author. Her work includes science fiction and fantasy. She wrote the Earthsea series and the Hainish novels. Her writing explored cultural and social questions.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Ursula_K._Le_Guin', image: {
      url: 'https://upload.wikimedia.org/offline-author-fixture.jpg', artist: 'Offline photographer', title: 'Offline author portrait',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Offline_author_fixture.jpg', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' } };
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread(profile.title, 'author')));
  const intro = await mount('intro', storage, { profile });
  await new Promise(setImmediate);
  const read = await mount('topic', storage, { profile });
  await new Promise(setImmediate);
  assert.equal(intro.elements['intro-photo'].src, read.elements['topic-photo'].src);
  assert.equal(read.elements['topic-photo'].hidden, false);
  assert.equal(read.elements['topic-fallback'].hidden, true);
  assert.equal(read.elements['topic-category'].textContent, 'Books');
  assert.equal(read.elements['article-takeaway'].hidden, false);
  assert.equal(read.elements['article-takeaway-copy'].textContent, content.topicOneLiner(profile.title, 'Books'));
  assert.ok(read.elements['article-one'].textContent && read.elements['article-two'].textContent);
  assert.match(read.elements['read-time'].textContent, /MIN READ/);
  assert.equal(read.elements['step-count'], undefined);
  assert.match(read.elements['discover-link'].href, /reveal.html/);
  const state = core.newThread('Frank Ocean', 'choices');
  state.steps[0].results = [{ ...fixture, topicName: profile.title, category: 'Books' }];
  storage.setItem(core.STATE_KEY, JSON.stringify(state));
  const choices = await mount('connections', storage);
  const cardImage = choices.elements['ai-results'].children[0].children[1].children[1];
  assert.equal(cardImage.src, profile.image.url);
  assert.equal(cardImage.hidden, false);
  const explanation = await mount('connection', storage, { search: '?thread=choices&step=0&choice=0' });
  assert.equal(explanation.elements['to-photo'].src, profile.image.url);
  const html = await readFile(new URL('../topic.html', import.meta.url), 'utf8');
  for (const id of ['topic-category', 'current-topic', 'topic-artwork', 'topic-intro-copy', 'read-time', 'article-lead',
    'article-one', 'article-two', 'article-takeaway', 'discover-link']) assert.ok(html.includes('id="' + id + '"'));
  // De formatter mag regeleinden toevoegen; de drie tabteksten en hun volgorde blijven verplicht.
  assert.match(html, /Quick Read<\/span>.*Listen<\/span>.*Deep Dive<\/span>/s);
  assert.doesNotMatch(html, /step-count|article-bridge|Look beyond this story|Step \d+ of your thread/);
});

test('Tim Burton connection cards load asynchronously and reuse the exact credited photos on The Connection page', async () => {
  const storage = store();
  const subjects = [['Tim Burton', 'Film'], ['Danny Elfman', 'Music'], ['Edward Gorey', 'Books'], ['Alexander McQueen', 'Fashion']];
  const profiles = Object.fromEntries(subjects.map(([name, category]) => [name, {
    title: name, aliases: [name], category, description: 'Offline subject fixture', extract: 'Offline subject fixture only.',
    image: { url: 'https://thumb.wikimedia.org/offline-fixture/' + encodeURIComponent(name) + '.jpg', artist: 'Offline photographer', title: name,
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(name) + '.jpg',
      license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' }
  }]));
  const explanations = [
    'Danny Elfman composed the scores for Tim Burton’s Batman and Edward Scissorhands. This is a supplied offline relationship fixture.',
    'The supplied source compares Tim Burton’s drawings with Edward Gorey’s illustrations. It does not establish a collaboration or direct influence.',
    'This offline source compares Alexander McQueen’s 2001 Voss presentation with Tim Burton’s theatrical visual approach. It does not establish a collaboration.'
  ];
  const state = core.newThread('Tim Burton', 'burton-images');
  state.steps[0].category = 'Film';
  state.steps[0].results = subjects.slice(1).map(([name, category], at) => ({ ...fixture, topicName: name, category, explanation: explanations[at] }));
  storage.setItem(core.STATE_KEY, JSON.stringify(state));
  const waiting = new Map();
  const cards = await mount('connections', storage, { profileLoader: name => new Promise(resolve => waiting.set(name, resolve)) });
  assert.equal(cards.elements['ai-results'].children.length, 3);
  const firstAction = cards.elements['ai-results'].children[0].children[0].children.at(-1);
  firstAction.listeners.click();
  assert.match(cards.location.href, /connection.html.*choice=0$/, 'navigation does not wait for public image requests');
  for (const [name, release] of waiting) release(profiles[name]);
  await new Promise(setImmediate);
  for (const [at, connection] of state.steps[0].results.entries()) {
    const card = cards.elements['ai-results'].children[at];
    const photo = card.children[1].children[1];
    const fallback = card.children[1].children[0];
    assert.equal(photo.loading, 'eager', 'hidden lazy-loading deadlock must not return');
    assert.equal(photo.decoding, 'async');
    assert.equal(photo.src, profiles[connection.topicName].image.url);
    assert.equal(photo.hidden, false);
    assert.equal(fallback.hidden, true);
    assert.equal(card.children[2].hidden, false, 'image credit is available');
    assert.equal(card.children[0].children[2].textContent, explanations[at]);
    const selected = await mount('connection', storage, { profiles, search: '?thread=burton-images&step=0&choice=' + at });
    await new Promise(setImmediate);
    assert.equal(selected.elements['from-photo'].src, profiles['Tim Burton'].image.url);
    assert.equal(selected.elements['to-photo'].src, photo.src);
    assert.equal(selected.elements['to-fallback'].hidden, true);
    assert.equal(selected.elements['takeaway-text'].textContent, relationshipLine(explanations[at], null, 'Tim Burton', connection.topicName) || '');
  }
  const reloadedContent = await import('../thread-content.mjs?image-cache-reload');
  for (const [name, category] of subjects) {
    const reused = reloadedContent.topicImage(name.toUpperCase(), category, { storage });
    assert.equal(reused.url, profiles[name].image.url, 'new page module restores the persistent image cache');
    assert.equal(reused.artist, 'Offline photographer');
  }
});

test('all category actions include original visible arrow assets within the full clickable action', async () => {
  for (const category of core.CATEGORIES) {
    const storage = store();
    const state = core.newThread('Arrow fixture', 'arrow-test');
    state.steps[0].results = [{ ...fixture, category }];
    storage.setItem(core.STATE_KEY, JSON.stringify(state));
    const page = await mount('connections', storage);
    const action = page.elements['ai-results'].children[0].children[0].children.at(-1);
    const circle = action.children[0];
    const icon = circle.children[0];
    assert.equal(circle.className, 'flow-card-arrow');
    assert.equal(icon.src, content.CONNECTION_ARROWS[category]);
    assert.equal(icon.width, 16); assert.equal(icon.height, 16);
    const svg = await readFile(new URL('../' + icon.src, import.meta.url), 'utf8');
    assert.match(svg, /width="16" height="16"/);
    assert.match(svg, /stroke-width="2"/);
    const stroke = svg.match(/stroke="([^"]+)"/)[1];
    const backgrounds = { Music: '#D4FF60', Film: '#4200F6', Books: '#F238A7', Art: '#9CF0E3', Photography: '#FF4733', Fashion: '#1B1515' };
    assert.notEqual(stroke.toUpperCase(), backgrounds[category]);
    action.listeners.click();
    assert.match(page.location.href, /connection.html.*choice=0$/);
  }
  const css = await readFile(new URL('../thread-figma.css', import.meta.url), 'utf8');
  assert.match(css, /\.flow-continue::after\s*\{\s*content:\s*none;\s*display:\s*none/);
  assert.match(css, /\.flow-card-arrow > img\s*\{[^}]*width: 16px; height: 16px;[^}]*filter: none; opacity: 1/);
  assert.match(css, /\[data-category="Fashion"\] \.flow-card-arrow > img\s*\{ transform: rotate\(180deg\)/);
});

test('intro removes the standalone Quick Read label and reserved footer space but keeps the Next arrow', async () => {
  const html = await readFile(new URL('../intro.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, />\s*Quick Read\s*<|id="skip-intro"/);
  assert.match(html, /id="intro-next"[^>]*href="topic.html"/);
  assert.match(html, /id="intro-progress"/);
  const css = await readFile(new URL('../thread-figma.css', import.meta.url), 'utf8');
  const introRule = css.match(/\.figma-intro\s*\{([^}]+)\}/)[1];
  assert.doesNotMatch(introRule, /min-height|space-between/);
  const storage = store();
  storage.setItem(core.STATE_KEY, JSON.stringify(core.newThread('Frank Ocean', 'intro-arrow')));
  const intro = await mount('intro', storage);
  assert.match(intro.elements['intro-next'].href, /topic.html.*step=0$/);
  const read = await mount('topic', storage);
  assert.equal(read.elements['article-one'].textContent, design.designTopic('Frank Ocean').paragraphs[0]);
  assert.equal(read.elements['article-takeaway'].hidden, false);
});

test('shared framing keeps portrait focal points and work fitting identical on every screen', async () => {
  for (const [name, category] of [['Mark Ronson', 'Music'], ['Frank Ocean', 'Music'], ['Tim Burton', 'Film'],
    ['Ursula K. Le Guin', 'Books'], ['Cindy Sherman', 'Photography'], ['Alexander McQueen', 'Fashion'],
    ['The Starry Night', 'Art'], ['Spirited Away', 'Film']]) {
    const storage = store();
    const profile = { title: name, aliases: [name], category, description: 'Offline subject fixture', extract: 'Offline source fixture.',
      sourceUrl: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(name), image: {
        url: 'https://thumb.wikimedia.org/framing-fixture/' + encodeURIComponent(name) + '.jpg', artist: 'Offline photographer', title: name,
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(name) + '.jpg', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' } };
    const state = core.newThread(name, 'framing'); state.steps[0].category = category;
    storage.setItem(core.STATE_KEY, JSON.stringify(state));
    const intro = await mount('intro', storage, { profile });
    const read = await mount('topic', storage, { profile });
    await new Promise(setImmediate);
    const expected = content.imagePresentation(name, category);
    const style = 'object-fit: ' + expected.fit + '; object-position: ' + expected.position + ';';
    assert.equal(intro.elements['intro-photo'].attributes.style, style, name + ': introduction');
    assert.equal(read.elements['topic-photo'].attributes.style, style, name + ': Quick Read');
    assert.equal(intro.elements['intro-photo'].src, read.elements['topic-photo'].src);
    const from = core.newThread('Framing origin', 'framing-choice');
    from.steps[0].results = [{ ...fixture, topicName: name, category }];
    storage.setItem(core.STATE_KEY, JSON.stringify(from));
    const cards = await mount('connections', storage, { profile });
    await new Promise(setImmediate);
    const cardPhoto = cards.elements['ai-results'].children[0].children[1].children[1];
    const connection = await mount('connection', storage, { profile, search: '?thread=framing-choice&step=0&choice=0' });
    await new Promise(setImmediate);
    assert.equal(cardPhoto.attributes.style, style, name + ': connection card');
    assert.equal(connection.elements['to-photo'].attributes.style, style, name + ': connection explanation');
    assert.equal(cardPhoto.src, read.elements['topic-photo'].src);
    assert.equal(connection.elements['to-photo'].src, cardPhoto.src);
  }
});

test('topic and relationship one-liners share one discovery request and persist through history and Continue', async () => {
  const storage = store();
  const state = core.newThread('Editorial project fixture', 'editorial');
  storage.setItem(core.STATE_KEY, JSON.stringify(state));
  const rootLine = 'This test project turns quiet observations into unexpected visual stories.';
  const relationship = 'The supplied project brings a composer’s intricate musical world to film.';
  const targetLine = 'This test composer turns intricate film scores into imaginary worlds.';
  const choice = { ...fixture, topicName: 'Editorial composer fixture', category: 'Music', oneLiner: relationship, topicOneLiner: targetLine };
  let calls = 0;
  const result = await mount('connections', storage, { fetch: async () => {
    calls++;
    return response({ ...envelope([choice]), topicOneLiner: rootLine });
  } });
  await result.click('generate-connections');
  assert.equal(calls, 1);
  const read = await mount('topic', storage);
  await new Promise(setImmediate);
  assert.equal(read.elements['article-takeaway-copy'].textContent, rootLine);
  assert.equal(read.elements['article-takeaway'].hidden, false);
  const explanation = await mount('connection', storage, { search: '?thread=editorial&step=0&choice=0' });
  assert.equal(explanation.elements['takeaway-text'].textContent, relationship);
  assert.notEqual(relationship, rootLine);
  await explanation.click('continue-connection');
  const next = core.loadState(storage);
  assert.equal(next.steps[1].oneLiner, targetLine);
  const nextRead = await mount('topic', storage, { search: '?thread=editorial&step=1' });
  await new Promise(setImmediate);
  assert.equal(nextRead.elements['article-takeaway-copy'].textContent, targetLine);
  const history = await mount('topic', storage, { search: '?thread=editorial&step=0' });
  assert.equal(history.elements['article-takeaway-copy'].textContent, rootLine);
  assert.equal(calls, 1, 'reading and continuing never request a second AI call');
});

test('narrow layouts keep long names and editorial lines wrap-safe without stretching photographs', async () => {
  const name = 'A long cultural title with spaces and punctuation — '.repeat(3).slice(0, 155);
  const storage = store();
  const state = core.newThread(name, 'long-editorial');
  state.steps[0].oneLiner = 'A carefully observed fictional project turns intimate memories into an expansive imaginary landscape.';
  storage.setItem(core.STATE_KEY, JSON.stringify(state));
  const page = await mount('topic', storage);
  assert.equal(page.elements['current-topic'].textContent, name);
  assert.equal(page.elements['article-takeaway-copy'].textContent, state.steps[0].oneLiner);
  const css = await readFile(new URL('../thread-figma.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /object-fit:\s*fill/);
  assert.match(css, /\.takeaway p\s*\{[^}]*white-space: normal;[^}]*overflow-wrap: anywhere/);
  assert.match(css, /\.takeaway\s*\{[^}]*height: auto;[^}]*overflow: visible/);
});
