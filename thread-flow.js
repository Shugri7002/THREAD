import { STATE_KEY, SURPRISE_CATEGORIES, validTopic, validResults, loadState, newThread, continueThread,
  requestedStep, stepUrl, surpriseTopic } from './thread-state.mjs';
import { DESIGN, designTopic, designArtwork, designPair, designCategory, designLabel } from './thread-design.mjs';
import { filterConnections, visitedTopics, topicKey } from './thread-topics.mjs';
import { getTopicProfile, topicImage, resolveTopicImage, quickReadContent, topicOneLiner, topicEvidence,
  imagePresentation, CONNECTION_ARROWS } from './thread-content.mjs';
import { relationshipLine } from './thread-editorial.mjs';

function getElement(id) {
  return document.getElementById(id);
}
const page = document.body.dataset.threadPage;
// Bewaar ook length en key: de cache heeft die nodig om oude vermeldingen te tellen.
// Toegang tot localStorage zelf kan al geblokkeerd zijn; vang dat hier op.
let storage = null;
try {
  storage = localStorage;
} catch { /* De bestaande opslagmeldingen handelen dit verder af. */ }
let state = loadState(storage);
let activeRequest = null;
let busy = false;
let cooldownTimer;
const NOTICE = 'AI-generated connections. Details may be inaccurate.';
let renderVersion = 0;

function setText(id, value) {
  const node = getElement(id);
  if (node) node.textContent = value;
}
function message(value) {
  const error = getElement('flow-error');
  if (error) {
    error.textContent = value;
    error.hidden = !value;
  }
}
function saveThread(next) {
  // localStorage bewaart de route als tekst, ook als je naar een andere pagina gaat.
  try {
    storage.setItem(STATE_KEY, JSON.stringify(next));
  } catch { throw new Error('Your thread could not be saved. Allow browser storage or free some space, then try again.'); }
  state = next;
  // De volledige route is al bewaard; een fout in deze extra namenlijst mag die niet blokkeren.
  try {
    storage.setItem('visitedTopics', JSON.stringify(next.steps.map((step) => step.topic)));
  } catch { /* threadState blijft de bron voor navigatie en bezochte onderwerpen. */ }
}
function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}
function link(value, href, className) {
  const node = element('a', value, className);
  node.href = href;
  return node;
}
function nextRequestAt() {
  try { return Number(localStorage.getItem('threadNextRequestAt')) || 0; } catch { return 0; }
}
function setCooldown(seconds) {
  try { localStorage.setItem('threadNextRequestAt', String(Date.now() + seconds * 1000)); } catch { /* Server throttling still applies. */ }
}
function refreshButton() {
  const button = getElement('generate-connections');
  if (!button) return;
  const seconds = Math.max(0, Math.ceil((nextRequestAt() - Date.now()) / 1000));
  button.disabled = busy || seconds > 0;
  if (busy) {
    button.textContent = 'Finding connections…';
  } else if (seconds > 0) {
    button.textContent = `Try again in ${seconds}s`;
  } else {
    button.textContent = 'Discover connections';
  }
  clearTimeout(cooldownTimer);
  if (seconds && !busy) cooldownTimer = setTimeout(refreshButton, 1000);
}
function currentIndex() { return requestedStep(state, location.search); }
function showMissing() {
  getElement('flow-content').hidden = true;
  getElement('missing-thread').hidden = false;
}

function asset(id, source, alt = '') {
  const node = getElement(id);
  if (!node) return;
  node.hidden = !source;
  if (source) { node.src = source; node.alt = alt; }
  else { node.removeAttribute?.('src'); node.alt = ''; }
}
function imageCredit(container, image) {
  if (!container) return;
  container.replaceChildren();
  container.hidden = !image;
  if (!image) return;
  const details = element('details', '', 'image-credit');
  details.append(element('summary', 'Image credit'));
  details.append(element('span', image.artist + ' · '));
  const source = link(image.title || 'Wikimedia Commons', image.sourceUrl);
  source.target = '_blank'; source.rel = 'noopener noreferrer';
  details.append(source, element('span', ' · ' + image.license));
  if (image.licenseUrl) details.append(link('License', image.licenseUrl));
  container.append(details);
}
function loadImage(photo, fallback, src, alt, credit, image = null, wrapper = null) {
  if (!photo) return;
  // Laat de ontworpen fallback staan totdat de foto echt geladen is.
  photo.hidden = true;
  if (fallback) fallback.hidden = false;
  if (wrapper) wrapper.hidden = true;
  imageCredit(credit, null);
  if (!src) { photo.removeAttribute?.('src'); return; }
  // Een verborgen lazy-foto kan blijven wachten. Laad de maximaal drie kaartfoto's meteen.
  photo.loading = 'eager';
  photo.decoding = 'async';
  photo.alt = alt;
  photo.onload = () => {
    photo.hidden = false;
    if (fallback) fallback.hidden = true;
    if (wrapper) wrapper.hidden = false;
    imageCredit(credit, image);
  };
  photo.onerror = () => {
    photo.hidden = true;
    if (fallback) fallback.hidden = false;
    if (wrapper) wrapper.hidden = true;
    imageCredit(credit, null);
  };
  photo.src = src;
  if (photo.complete && photo.naturalWidth > 0) photo.onload();
}
function showTopicImage(photo, fallback, topic, category, credit, wrapper, image) {
  const framing = image?.framing || imagePresentation(topic, category, { image, storage });
  if (!(photo.className || '').includes('thread-subject-photo')) photo.className = ((photo.className || '') + ' thread-subject-photo').trim();
  photo.setAttribute('data-image-kind', framing.kind);
  photo.setAttribute('style', 'object-fit: ' + framing.fit + '; object-position: ' + framing.position + ';');
  loadImage(photo, fallback, image?.url, topic, credit, image?.local ? null : image, wrapper);
}
async function renderTopicImage(photo, fallback, topic, category, credit, wrapper = null) {
  // Eerst de bestaande foto/cache; alleen zonder foto vragen we de openbare bron op.
  const resolved = topicImage(topic, category, { storage });
  showTopicImage(photo, fallback, topic, category, credit, wrapper, resolved);
  if (!resolved) {
    const version = renderVersion;
    const image = await resolveTopicImage(topic, category, { storage });
    if (version === renderVersion && image) {
      showTopicImage(photo, fallback, topic, category, credit, wrapper, image);
    }
  }
}
function rememberProfile(index, profile) {
  const latest = loadState(storage);
  if (!latest || latest.id !== state.id || latest.steps[index]?.topic !== state.steps[index]?.topic) return;
  const step = latest.steps[index];
  const aliases = [...new Set([step.topic, profile.title])].filter(name => validTopic(name, 200));
  if (JSON.stringify(step.aliases) === JSON.stringify(aliases) && step.category) return;
  const steps = latest.steps.slice();
  steps[index] = { ...step, aliases, category: step.category || profile.category };
  try { saveThread({ ...latest, steps }); }
  catch { /* Reading public content must still work when storage is full. */ }
}
async function hydrateTopic(index, step) {
  const version = renderVersion;
  if (designTopic(step.topic, step.category)) return; // Existing editorial and image are authoritative for this design.
  const profile = await getTopicProfile(step.topic, step.category);
  if (version !== renderVersion || !profile) {
    if (version === renderVersion && page === 'topic') setText('article-one', 'A reliable introduction is not available for this topic yet. You can still explore connections, or try a more specific title.');
    return;
  }
  rememberProfile(index, profile);
  theme(step.topic, profile.category);
  setText('topic-category', profile.category || 'Culture');
  if (page === 'topic') {
    const article = quickReadContent(profile);
    setText('topic-intro-copy', article.introduction);
    setText('article-lead', article.heading);
    for (const [at, id] of ['article-one', 'article-two', 'article-three'].entries()) {
      setText(id, article.paragraphs[at] || '');
      getElement(id).hidden = !article.paragraphs[at];
    }
    const oneLiner = topicOneLiner(step.topic, step.category, { profile, generated: step.oneLiner || step.via?.topicOneLiner });
    getElement('article-takeaway').hidden = !oneLiner;
    setText('article-takeaway-copy', oneLiner || '');
    setText('read-time', article.readTime);
    const source = getElement('article-source');
    source.hidden = false;
    source.replaceChildren(link('Wikipedia · ' + profile.title, profile.sourceUrl), element('span', ' · Excerpt, '),
      link('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'));
  }
}
function heading(textId, artId, value, source) {
  setText(textId, value);
  asset(artId, source);
  const textElement = getElement(textId);
  if (textElement) {
    if (source) {
      textElement.className = 'flow-visually-hidden';
    } else if (page === 'intro') {
      textElement.className = 'intro-dynamic-title';
    } else {
      textElement.className = '';
    }
  }
  if (textId === 'from-name' || textId === 'to-name') {
    const parent = getElement(textId)?.parentElement;
    const metrics = DESIGN.metrics[source];
    if (parent && metrics) {
      const right = metrics.width - metrics.left - metrics.renderWidth;
      const titleStyle = '--art-height: ' + metrics.height + 'px; '
        + '--art-left: ' + metrics.left + 'px; '
        + '--art-top: ' + metrics.top + 'px; '
        + '--art-right: ' + right + 'px';
      parent.setAttribute('style', titleStyle);
    } else parent?.removeAttribute('style');
  }
}
function theme(topic, category) {
  document.body.dataset.theme = (designCategory(topic, category) || 'neutral').toLowerCase();
  document.body.dataset.subject = designTopic(topic, category)?.name.toLowerCase().replaceAll(' ', '-') || 'unknown';
}
function selection(index, latest = state) {
  const raw = new URLSearchParams(location.search).get('choice');
  let at = -1;
  if (raw !== null && /^\d+$/.test(raw)) at = Number(raw);
  return { at, connection: latest?.steps[index]?.results?.[at] || null };
}
function choiceUrl(file, index, at) { return stepUrl(file, state, index) + '&choice=' + at; }
function renderIntro(index, step) {
  const subject = designTopic(step.topic, step.category);
  const category = designCategory(step.topic, step.category);
  theme(step.topic, step.category);
  heading('current-topic', 'intro-heading', step.topic, subject?.introHeading);
  getElement('intro-photo').className = 'intro-photo is-public';
  renderTopicImage(getElement('intro-photo'), getElement('intro-fallback'), step.topic, step.category, getElement('image-credit'));
  getElement('intro-progress').hidden = Boolean(subject);
  getElement('intro-card').className = 'figma-intro-card' + (subject ? '' : ' is-dynamic');
  setText('topic-category', category || 'Culture');
  if (subject) {
    document.body.dataset.figmaNode = subject.introNode;
    asset('thread-logo', subject.introLogo, 'THREAD');
    asset('header-arrow', subject.introBack);
    asset('intro-next-icon', subject.nextIcon);
  }
  getElement('intro-next').href = stepUrl('topic.html', state, index);
  hydrateTopic(index, step);
}
function renderRead(index, step) {
  const subject = designTopic(step.topic, step.category);
  theme(step.topic, step.category);
  heading('current-topic', 'topic-title-art', step.topic, subject?.readHeading);
  renderTopicImage(getElement('topic-photo'), getElement('topic-fallback'), step.topic, step.category, getElement('image-credit'), getElement('topic-artwork'));
  const titleFrames = {
    'Frank Ocean': [108, 1.144, 16.656], 'Wolfgang Tillmans': [108, .312, 15.824],
    'Device Control': [108, 1.144, 15.824], Endless: [54, 1.664, 15.772],
    'Experimental Film': [90, 1.472, 13.388], 'Derek Jarman': [45, 1.472, 13.388], Blue: [45, 1.472, 13.388]
  };
  const frame = subject ? titleFrames[subject.name] : [0, 0, 0];
  const pageStyle = '--title-height: ' + frame[0] + 'px; '
    + '--title-left: ' + frame[1] + 'px; '
    + '--title-top: ' + frame[2] + 'px';
  getElement('topic-page').setAttribute('style', pageStyle);
  if (subject) {
    document.body.dataset.figmaNode = subject.readNode;
    asset('thread-logo', subject.logo, 'THREAD');
    asset('header-arrow', subject.backIcon);
  }
  setText('topic-category', designCategory(step.topic, step.category) || 'Your starting point');
  setText('topic-intro-copy', subject?.description || 'A closer look at ' + step.topic + '.');
  setText('article-lead', subject?.lead || 'Inside ' + step.topic);
  setText('article-one', subject?.paragraphs[0] || 'Finding an introduction from Wikipedia…');
  setText('article-two', subject?.paragraphs[1] || '');
  getElement('article-two').hidden = !subject?.paragraphs[1];
  getElement('article-three').hidden = true;
  setText('read-time', subject ? '4 MIN READ' : 'QUICK READ');
  const oneLiner = topicOneLiner(step.topic, step.category, { generated: step.oneLiner || step.via?.topicOneLiner });
  getElement('article-takeaway').hidden = !oneLiner;
  setText('article-takeaway-copy', oneLiner || '');
  hydrateTopic(index, step);
  setText('unverified-notice', NOTICE);
  showResults(index);
  getElement('discover-link').hidden = Boolean(filterConnections(step.results || [], visitedTopics(state)).connections.length);
}
function renderSubject(prefix, name, category, title) {
  getElement(prefix + '-subject').setAttribute('data-category', category || 'neutral');
  heading(prefix + '-name', prefix + '-title', name, title);
  setText(prefix + '-category', category || 'Your starting point');
  renderTopicImage(getElement(prefix + '-photo'), getElement(prefix + '-fallback'), name, category, getElement(prefix + '-credit'));
}
function renderSelection(index, step) {
  const { at, connection } = selection(index);
  if (!connection) { showMissing(); return; }
  const profile = designPair(step.topic, connection.topicName);
  const role = page === 'pair' ? 'pairLabel' : 'connectionLabel';
  const root = page === 'pair' ? profile?.pairNode : profile?.connectionNode;
  theme(step.topic, step.category);
  if (root) document.body.dataset.figmaNode = root;
  renderSubject('from', step.topic, designCategory(step.topic, step.category), designLabel(step.topic, role, root));
  renderSubject('to', connection.topicName, connection.category, designLabel(connection.topicName, role, root));
  const known = designTopic(step.topic, step.category);
  if (known) {
    asset('thread-logo', known.logo, 'THREAD');
    asset('header-arrow', known.backIcon);
  }
  if (page === 'pair') {
    asset('pair-thread', profile?.thread || 'assets/reveal-thread.svg');
    getElement('pair-back').href = stepUrl('reveal.html', state, index);
    getElement('reveal-connection').href = choiceUrl('connection.html', index, at);
  } else {
    getElement('connection-back').href = stepUrl('reveal.html', state, index);
    setText('connection-text', connection.explanation);
    const oneLiner = relationshipLine(connection.explanation, connection.oneLiner, step.topic, connection.topicName);
    setText('takeaway-text', oneLiner || '');
    if (getElement('takeaway-text').parentElement) getElement('takeaway-text').parentElement.hidden = !oneLiner;
    setText('connection-notice', NOTICE);
    if (connection.sourceUrl) getElement('connection-source').href = connection.sourceUrl;
    else {
      getElement('connection-source').removeAttribute('href');
      setText('connection-source', 'Source link unavailable');
    }
  }
}
async function continueWith(index, connection) {
  try {
    const requestThreadId = state.id;
    const visitedKeys = visitedTopics(state).map(topicKey);
    if (visitedKeys.includes(topicKey(connection.topicName))) {
      throw new Error('You have already visited this topic. Choose a new connection.');
    }
    let profile = null;
    if (!designArtwork(connection.topicName, connection.category)) {
      profile = await getTopicProfile(connection.topicName, connection.category);
    }
    const latest = loadState(storage);
    if (!latest || latest.id !== requestThreadId) throw new Error('This thread changed in another tab. Reload to continue.');
    if (profile) {
      const latestVisitedKeys = visitedTopics(latest).map(topicKey);
      for (const alias of profile.aliases) {
        if (latestVisitedKeys.includes(topicKey(alias))) {
          throw new Error('You have already visited this subject under another name. Choose a new connection.');
        }
      }
    }
    saveThread(continueThread(latest, index, connection));
    location.href = stepUrl('intro.html', state, index + 1);
  } catch (error) { message(error.message); }
}
async function continueSelected() {
  const index = currentIndex();
  if (index < 0) return;
  const { connection } = selection(index);
  if (!connection) return;
  const button = getElement('continue-connection');
  if (button.disabled) return;
  button.disabled = true;
  try {
    await continueWith(index, connection);
  } finally {
    button.disabled = false;
  }
}

function showResults(index) {
  // Maak kaarten met DOM-elementen en textContent: AI-tekst wordt nooit HTML.
  const results = getElement('ai-results');
  results.replaceChildren();
  const saved = state.steps[index].results;
  if (saved === null) return;
  const connections = filterConnections(saved, visitedTopics(state)).connections;
  if (!connections.length) {
    results.append(element('p', 'No connections to new topics were returned. You can try again or choose another starting point.', 'flow-status'));
    return;
  }
  for (const connection of connections) {
    const subject = designArtwork(connection.topicName, connection.category);
    const card = element('article', '', 'card flow-card');
    card.setAttribute('data-category', connection.category);
    if (subject) card.setAttribute('data-subject', subject.name.toLowerCase().replaceAll(' ', '-'));
    const body = element('div', '', 'card-body');
    const title = element('h2', connection.topicName, 'flow-card-title');
    const cardHeading = DESIGN.cardHeadings.find(item => item.text.toLowerCase() === connection.topicName.toLowerCase());
    if (subject && cardHeading) {
      title.textContent = '';
      title.append(element('span', connection.topicName, 'flow-visually-hidden'));
      const artwork = element('img', '', 'card-title');
      artwork.src = cardHeading.path;
      artwork.alt = '';
      title.append(artwork);
    }
    body.append(element('p', connection.category, 'card-category'), title,
      element('p', connection.explanation, 'flow-explanation'));
    const source = connection.sourceUrl ? link('Source ↗', connection.sourceUrl, 'flow-source')
      : element('span', 'Source link unavailable', 'flow-source');
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.referrerPolicy = 'no-referrer';
    body.append(source);
    const button = element('button', 'Explore', 'flow-button flow-continue');
    button.type = 'button';
    const arrow = element('span', '', 'flow-card-arrow');
    const icon = element('img');
    icon.src = CONNECTION_ARROWS[connection.category];
    icon.alt = '';
    icon.width = 16; icon.height = 16;
    arrow.setAttribute('aria-hidden', 'true');
    arrow.append(icon);
    button.append(arrow);
    button.setAttribute('aria-label', 'Continue Thread to ' + connection.topicName);
    button.addEventListener('click', () => {
      location.href = choiceUrl('connection.html', index, saved.indexOf(connection));
    });
    body.append(button);
    card.append(body);
    {
      const picture = element('div', '', 'card-image');
      const fallback = element('div', '', 'cultural-fallback');
      const ribbon = element('img'); ribbon.src = 'assets/reveal-thread.svg'; ribbon.alt = '';
      fallback.append(ribbon);
      const photo = element('img');
      photo.className = 'connection-photo';
      const credit = element('div', '', 'card-credit');
      picture.append(fallback);
      if (subject?.name === 'Blonde Cover') {
        const crop = element('div', '', 'card-image-slot');
        crop.append(photo);
        picture.append(crop);
      } else picture.append(photo);
      card.append(picture, credit);
      renderTopicImage(photo, fallback, connection.topicName, connection.category, credit);
    }
    results.append(card);
  }
}

async function discoverConnections(index) {
  // Eén aanvraag aan onze eigen serverfunctie. De API-sleutel staat alleen daar.
  if (busy || nextRequestAt() > Date.now()) return;
  const requestThreadId = state.id;
  const requestTopic = state.steps[index].topic;
  const context = topicEvidence(requestTopic, state.steps[index].category, { storage });
  busy = true;
  message('');
  const controller = new AbortController();
  activeRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 25000);
  setCooldown(10);
  getElement('loading-connections').hidden = false;
  getElement('ai-results').setAttribute('aria-busy', 'true');
  refreshButton();
  try {
    const requestBody = { topic: requestTopic, excludedTopics: visitedTopics(state) };
    if (context) requestBody.topicContext = context;
    const response = await fetch('/.netlify/functions/cloudflare-connections', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody), signal: controller.signal
    });
    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After'));
      setCooldown(Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, 86400) : 60);
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error('The server did not return JSON. Use Netlify Dev locally or check the site’s function configuration.');
    }
    if (!response.ok) {
      // Toon vaste foutteksten: een serverfout kan ongewenste technische gegevens bevatten.
      if (response.status === 429) throw new Error('The request limit has been reached. Wait for the countdown before trying again. The free daily allowance may need to reset.');
      if (response.status === 503) throw new Error('Connections are temporarily unavailable. Please try again later.');
      if (response.status === 504) throw new Error('The connection request timed out. Please try again later.');
      throw new Error('We could not get valid connections. Please try again later.');
    }
    if (!validResults(data)) throw new Error('The server returned incomplete or unsafe connections. No results were accepted.');
    const latest = loadState(storage);
    if (controller.signal.aborted || !latest || latest.id !== requestThreadId || latest.steps[index]?.topic !== requestTopic) {
      throw new Error('This thread changed in another tab. Reload to continue.');
    }
    const filtered = filterConnections(data.connections, visitedTopics(latest));
    // Vervang alleen de aangevraagde stap; behoud de rest van de route.
    const steps = latest.steps.slice();
    const savedStep = { ...steps[index], results: filtered.connections };
    delete savedStep.diagnostics;
    if (data.topicOneLiner) savedStep.oneLiner = data.topicOneLiner;
    steps[index] = savedStep;
    saveThread({ ...latest, steps });
    showResults(index);
    const count = filtered.connections.length;
    getElement('generate-connections').hidden = count > 0;
    let summary = '';
    if (count === 1) {
      summary = '1 connection to explore. Fewer suitable new connections were available this time.';
    } else if (count === 2) {
      summary = '2 connections to explore. Fewer suitable new connections were available this time.';
    }
    setText('result-summary', summary);
  } catch (error) {
    if (controller.signal.aborted) {
      message('The request timed out or was cancelled. You can try again.');
    } else if (error instanceof TypeError) {
      message('Could not reach the server. Check your connection and use Netlify Dev locally.');
    } else {
      message(error.message);
    }
  } finally {
    clearTimeout(timeout);
    activeRequest = null;
    busy = false;
    getElement('loading-connections').hidden = true;
    getElement('ai-results').setAttribute('aria-busy', 'false');
    refreshButton();
  }
}

function renderRoute(index) {
  // Elke opgeslagen stap krijgt een nummer, een onderwerp en een categoriekleur.
  const list = getElement('visited-topics');
  const routeColors = { Music: 'music', Film: 'film', Books: 'literature', Art: 'art', Photography: 'photography', Fashion: 'fashion' };
  list.replaceChildren();
  for (const [at, stop] of state.steps.entries()) {
    const item = element('li', '', 'route-stop');
    const topicLink = link(stop.topic, stepUrl('intro.html', state, at), 'route-name flow-route-topic');
    const known = designTopic(stop.topic, stop.category);
    if (known) {
      const order = DESIGN.catalog.indexOf(known);
      const title = element('img');
      title.src = 'assets/figma/route-title-' + order + '.svg';
      title.alt = '';
      topicLink.textContent = '';
      topicLink.append(element('span', stop.topic, 'flow-visually-hidden'), title);
    }
    item.append(element('span', String(at + 1), 'route-number'), topicLink);
    const category = designCategory(stop.topic, stop.category);
    if (category) item.append(element('span', category, `route-category route-${routeColors[category]}`));
    list.append(item);
  }
  getElement('resume-route').href = stepUrl('intro.html', state, state.steps.length - 1);
  getElement('page-back').href = stepUrl('intro.html', state, index);
}

function renderPage() {
  renderVersion++;
  state = loadState(storage);
  if (page === 'home' || page === 'start') {
    if (!getElement('resume-thread')) return; // Inactive legacy pages have no Resume control.
    if (state) {
      getElement('resume-thread').href = stepUrl('intro.html', state, state.steps.length - 1);
      getElement('resume-thread').hidden = false;
      setText('resume-thread', `Continue your thread: ${state.steps.at(-1).topic}`);
    } else getElement('resume-thread').hidden = true;
    return;
  }
  const index = currentIndex();
  if (index < 0) { showMissing(); return; }
  getElement('flow-content').hidden = false;
  getElement('missing-thread').hidden = true;
  const step = state.steps[index];
  document.title = `THREAD — ${page === 'route' ? 'Your thread' : step.topic}`;
  setText('current-topic', step.topic);
  setText('topic-category', step.category || 'Your starting point');
  if (page !== 'topic') setText('step-count', `Step ${index + 1} of your thread`);
  const backButton = getElement('topic-back');
  if (backButton) {
    if (page === 'topic') {
      backButton.href = stepUrl('intro.html', state, index);
    } else if (index > 0) {
      backButton.href = stepUrl('reveal.html', state, index - 1);
    } else {
      backButton.href = 'start.html';
    }
  }
  if (getElement('intro-link')) getElement('intro-link').href = stepUrl('intro.html', state, index);
  if (getElement('discover-link')) getElement('discover-link').href = stepUrl('reveal.html', state, index) + (step.results === null ? '&discover=1' : '');
  if (getElement('route-link')) getElement('route-link').href = stepUrl('route.html', state, index);
  if (page === 'intro') renderIntro(index, step);
  if (page === 'topic') renderRead(index, step);
  if (page === 'pair' || page === 'connection') renderSelection(index, step);
  if (page === 'connections') {
    setText('unverified-notice', NOTICE);
    theme(step.topic, step.category);
    const subject = designTopic(step.topic, step.category);
    if (subject) {
      asset('thread-logo', subject.logo, 'THREAD');
      asset('header-arrow', subject.backIcon);
    }
    showResults(index);
    refreshButton();
    getElement('generate-connections').hidden = Boolean(filterConnections(state.steps[index].results || [], visitedTopics(state)).connections.length);
  }
  if (page === 'route') renderRoute(index);
}

function setupStartPage() {
  const supplied = new URLSearchParams(location.search).get('topic');
  if (supplied && validTopic(supplied)) getElement('topic-input').value = supplied;
  // Ondersteunt alleen nog de bewaarde, niet-actieve artist-pickerpagina.
  for (const button of document.querySelectorAll?.('[data-start-topic]') || []) {
    button.addEventListener('click', () => {
      getElement('topic-input').value = button.dataset.startTopic;
      getElement('start-thread-form').requestSubmit();
    });
  }
  getElement('surprise-topic').addEventListener('click', startSurpriseThread);
  getElement('start-thread-form').addEventListener('submit', startSearchThread);
}
function startSearchThread(event) {
  // Zoeken begint meteen met de ingevoerde naam, zonder categorie te kiezen.
  event.preventDefault();
  startTopic(getElement('topic-input').value.trim());
}
function startSurpriseThread() {
  // Kies uit de vaste culturele lijst en vermijd de laatst gekozen verrassing.
  let previous;
  try { previous = storage.getItem('threadLastSurprise'); } catch { /* Opslaan wordt hieronder gecontroleerd. */ }
  const current = previous || state?.steps[0]?.topic || getElement('topic-input').value;
  const topic = surpriseTopic(current);
  if (startTopic(topic, SURPRISE_CATEGORIES[topic])) {
    try { storage.setItem('threadLastSurprise', topic); } catch { /* De thread zelf is al opgeslagen. */ }
  }
}
function startTopic(topic, category = null) {
  try {
    if (!validTopic(topic)) throw new Error('Enter one cultural topic between 1 and 160 characters, without control characters.');
    const next = newThread(topic, crypto.randomUUID());
    next.steps[0].category = category;
    saveThread(next);
    try { localStorage.removeItem('selectedConnection'); } catch { /* Oude opgeslagen selectie mag weg. */ }
    location.href = stepUrl('intro.html', state, 0);
    return true;
  } catch (error) {
    message(error.message);
    return false;
  }
}
if (page === 'start') setupStartPage();
if (page === 'connection') getElement('continue-connection').addEventListener('click', continueSelected);
if (page === 'connections') getElement('generate-connections').addEventListener('click', () => {
  const index = currentIndex();
  if (index >= 0) return discoverConnections(index);
});
window.addEventListener('pagehide', () => { activeRequest?.abort(); clearTimeout(cooldownTimer); });
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', (event) => {
  // clear() uit een ander tabblad heeft geen sleutel; ook dan is de route veranderd.
  if (event.key === STATE_KEY || event.key === null) { activeRequest?.abort(); renderPage(); }
  if (event.key === 'threadNextRequestAt' || event.key === null) refreshButton();
});
renderPage();
// Verwerk Discover één keer; Terug en verversen gebruiken daarna de opgeslagen resultaten.
if (page === 'connections' && new URLSearchParams(location.search).get('discover') === '1') {
  const index = currentIndex();
  if (index >= 0) {
    history.replaceState(null, '', stepUrl('reveal.html', state, index));
    if (state.steps[index].results === null) discoverConnections(index);
  }
}
