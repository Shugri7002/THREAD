import { STATE_KEY, SURPRISE_CATEGORIES, validTopic, validResults, loadState, newThread, continueThread,
  requestedStep, stepUrl, surpriseTopic } from './thread-state.mjs';
import { DESIGN, designTopic, designArtwork, designPair, designCategory, designLabel } from './thread-design.mjs';
import { filterConnections, visitedTopics, topicKey } from './thread-topics.mjs';
import { getTopicProfile, topicImage, resolveTopicImage, quickReadContent, topicOneLiner, topicEvidence,
  imagePresentation, CONNECTION_ARROWS } from './thread-content.mjs';
import { relationshipLine } from './thread-editorial.mjs';

// Haal een HTML-element op via zijn ID.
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
  const textElement = getElement(id);
  if (textElement) textElement.textContent = value;
}
function message(value) {
  const errorMessage = getElement('flow-error');
  if (!errorMessage) return;
  errorMessage.textContent = value;
  errorMessage.hidden = !value;
}
// Sla eerst de volledige thread op; werk daarna het schermgeheugen bij.
function saveThread(nextThread) {
  // localStorage bewaart de route als tekst, ook als je naar een andere pagina gaat.
  try {
    storage.setItem(STATE_KEY, JSON.stringify(nextThread));
  } catch {
    throw new Error('Your thread could not be saved. Allow browser storage or free some space, then try again.');
  }
  state = nextThread;
  // De volledige route is al bewaard; een fout in deze extra namenlijst mag die niet blokkeren.
  try {
    const visitedNames = [];
    for (const step of nextThread.steps) visitedNames.push(step.topic);
    storage.setItem('visitedTopics', JSON.stringify(visitedNames));
  } catch { /* threadState blijft de bron voor navigatie en bezochte onderwerpen. */ }
}
function element(tag, value, className) {
  const htmlElement = document.createElement(tag);
  if (value) htmlElement.textContent = value;
  if (className) htmlElement.className = className;
  return htmlElement;
}
function link(value, href, className) {
  const linkElement = element('a', value, className);
  linkElement.href = href;
  return linkElement;
}
// Een onleesbare wachttijd mag de pagina niet blokkeren.
function nextRequestAt() {
  try {
    return Number(storage.getItem('threadNextRequestAt')) || 0;
  } catch {
    return 0;
  }
}
function setCooldown(seconds) {
  const nextRequestTime = Date.now() + seconds * 1000;
  try {
    storage.setItem('threadNextRequestAt', String(nextRequestTime));
  } catch { /* De server blijft aanvragen zelf begrenzen. */ }
}
// Toon of de ontdekknop beschikbaar is of nog moet wachten.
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
function currentIndex() {
  return requestedStep(state, location.search);
}
function showMissing() {
  getElement('flow-content').hidden = true;
  getElement('missing-thread').hidden = false;
}

function asset(id, source, alt = '') {
  const imageElement = getElement(id);
  if (!imageElement) return;
  imageElement.hidden = !source;
  if (source) {
    imageElement.src = source;
    imageElement.alt = alt;
  } else {
    imageElement.removeAttribute('src');
    imageElement.alt = '';
  }
}
// Houd de fotograaf, bron en licentie bij de gebruikte afbeelding.
function imageCredit(container, image) {
  if (!container) return;
  container.replaceChildren();
  container.hidden = !image;
  if (!image) return;
  const details = element('details', '', 'image-credit');
  details.append(element('summary', 'Image credit'));
  details.append(element('span', image.artist + ' · '));
  const sourceLink = link(image.title || 'Wikimedia Commons', image.sourceUrl);
  sourceLink.target = '_blank';
  sourceLink.rel = 'noopener noreferrer';
  details.append(sourceLink, element('span', ' · ' + image.license));
  if (image.licenseUrl) details.append(link('License', image.licenseUrl));
  container.append(details);
}
function loadImage(photo, fallback, imageUrl, alternativeText, credit, image = null, wrapper = null) {
  if (!photo) return;
  // Laat de ontworpen fallback staan totdat de foto echt geladen is.
  photo.hidden = true;
  if (fallback) fallback.hidden = false;
  if (wrapper) wrapper.hidden = true;
  imageCredit(credit, null);
  if (!imageUrl) {
    photo.removeAttribute('src');
    return;
  }
  // Een verborgen lazy-foto kan blijven wachten. Laad de maximaal drie kaartfoto's meteen.
  photo.loading = 'eager';
  photo.decoding = 'async';
  photo.alt = alternativeText;
  photo.onload = function showLoadedPhoto() {
    photo.hidden = false;
    if (fallback) fallback.hidden = true;
    if (wrapper) wrapper.hidden = false;
    imageCredit(credit, image);
  };
  photo.onerror = function showFallbackImage() {
    photo.hidden = true;
    if (fallback) fallback.hidden = false;
    if (wrapper) wrapper.hidden = true;
    imageCredit(credit, null);
  };
  photo.src = imageUrl;
  if (photo.complete && photo.naturalWidth > 0) photo.onload();
}
function showTopicImage(photo, fallback, topic, category, credit, wrapper, image) {
  let framing = image && image.framing;
  if (!framing) framing = imagePresentation(topic, category, { image, storage });
  const photoClasses = photo.className || '';
  if (!photoClasses.includes('thread-subject-photo')) {
    photo.className = (photoClasses + ' thread-subject-photo').trim();
  }
  photo.setAttribute('data-image-kind', framing.kind);
  photo.setAttribute('style', 'object-fit: ' + framing.fit + '; object-position: ' + framing.position + ';');
  let imageUrl;
  if (image) imageUrl = image.url;
  let imageSource = image;
  if (image && image.local) imageSource = null;
  loadImage(photo, fallback, imageUrl, topic, credit, imageSource, wrapper);
}
async function renderTopicImage(photo, fallback, topic, category, credit, wrapper = null) {
  // Eerst de bestaande foto/cache; alleen zonder foto vragen we de openbare bron op.
  const savedImage = topicImage(topic, category, { storage });
  showTopicImage(photo, fallback, topic, category, credit, wrapper, savedImage);
  if (savedImage) return;
  const requestedRenderVersion = renderVersion;
  const image = await resolveTopicImage(topic, category, { storage });
  // Een laat antwoord hoort niet bij een inmiddels vernieuwd scherm.
  if (requestedRenderVersion !== renderVersion || !image) return;
  showTopicImage(photo, fallback, topic, category, credit, wrapper, image);
}
// Bewaar brongegevens alleen als deze stap nog bij dezelfde thread hoort.
function rememberProfile(index, profile) {
  const latestThread = loadState(storage);
  if (!latestThread || latestThread.id !== state.id) return;
  if (latestThread.steps[index]?.topic !== state.steps[index]?.topic) return;
  const step = latestThread.steps[index];
  const alternativeNames = [];
  for (const name of [step.topic, profile.title]) {
    if (validTopic(name, 200) && !alternativeNames.includes(name)) alternativeNames.push(name);
  }
  if (JSON.stringify(step.aliases) === JSON.stringify(alternativeNames) && step.category) return;
  const steps = latestThread.steps.slice();
  // Kopieer de bestaande velden voordat we deze stap aanpassen.
  const updatedStep = { ...step };
  updatedStep.aliases = alternativeNames;
  updatedStep.category = step.category || profile.category;
  steps[index] = updatedStep;
  const updatedThread = { ...latestThread };
  updatedThread.steps = steps;
  try {
    saveThread(updatedThread);
  } catch { /* Openbare informatie blijft leesbaar als de opslag vol is. */ }
}
// Vul onbekende onderwerpen aan met informatie van Wikipedia.
async function hydrateTopic(index, step) {
  const requestedRenderVersion = renderVersion;
  if (designTopic(step.topic, step.category)) return; // Bekende onderwerpen houden hun ontworpen tekst en beeld.
  const profile = await getTopicProfile(step.topic, step.category);
  if (requestedRenderVersion !== renderVersion || !profile) {
    if (requestedRenderVersion === renderVersion && page === 'topic') {
      setText('article-one',
        'A reliable introduction is not available for this topic yet. You can still explore connections, or try a more specific title.');
    }
    return;
  }
  rememberProfile(index, profile);
  theme(step.topic, profile.category);
  setText('topic-category', profile.category || 'Culture');
  if (page === 'topic') {
    const article = quickReadContent(profile);
    setText('topic-intro-copy', article.introduction);
    setText('article-lead', article.heading);
    let paragraphIndex = 0;
    for (const paragraphId of ['article-one', 'article-two', 'article-three']) {
      const paragraphText = article.paragraphs[paragraphIndex] || '';
      setText(paragraphId, paragraphText);
      getElement(paragraphId).hidden = !paragraphText;
      paragraphIndex += 1;
    }
    const oneLiner = topicOneLiner(step.topic, step.category, { profile, generated: step.oneLiner || step.via?.topicOneLiner });
    getElement('article-takeaway').hidden = !oneLiner;
    setText('article-takeaway-copy', oneLiner || '');
    setText('read-time', article.readTime);
    const articleSource = getElement('article-source');
    articleSource.hidden = false;
    articleSource.replaceChildren(link('Wikipedia · ' + profile.title, profile.sourceUrl), element('span', ' · Excerpt, '),
      link('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'));
  }
}
// Toon de titel als tekst of als bestaand ontwerpbeeld.
function heading(textId, artworkId, value, source) {
  setText(textId, value);
  asset(artworkId, source);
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
    const titleContainer = textElement && textElement.parentElement;
    const metrics = DESIGN.metrics[source];
    if (titleContainer && metrics) {
      const rightSpacing = metrics.width - metrics.left - metrics.renderWidth;
      const titleStyle = '--art-height: ' + metrics.height + 'px; '
        + '--art-left: ' + metrics.left + 'px; '
        + '--art-top: ' + metrics.top + 'px; '
        + '--art-right: ' + rightSpacing + 'px';
      titleContainer.setAttribute('style', titleStyle);
    } else if (titleContainer) {
      titleContainer.removeAttribute('style');
    }
  }
}
function theme(topic, category) {
  const themeName = designCategory(topic, category) || 'neutral';
  document.body.dataset.theme = themeName.toLowerCase();
  const subject = designTopic(topic, category);
  let subjectName = 'unknown';
  if (subject) {
    subjectName = subject.name.toLowerCase();
    subjectName = subjectName.replaceAll(' ', '-') || 'unknown';
  }
  document.body.dataset.subject = subjectName;
}
// Lees de gekozen kaart uit de URL; een ongeldige keuze levert geen verbinding op.
function selection(index, savedThread = state) {
  const searchParameters = new URLSearchParams(location.search);
  const choiceText = searchParameters.get('choice');
  let connectionIndex = -1;
  if (choiceText !== null && /^\d+$/.test(choiceText)) connectionIndex = Number(choiceText);
  let connection = null;
  const selectedStep = savedThread && savedThread.steps[index];
  if (selectedStep && selectedStep.results) {
    connection = selectedStep.results[connectionIndex] || null;
  }
  return { connectionIndex, connection };
}
function choiceUrl(file, stepIndex, connectionIndex) {
  return stepUrl(file, state, stepIndex) + '&choice=' + connectionIndex;
}
// Toon de introductie zonder de bestaande vormgeving te veranderen.
function renderIntro(index, step) {
  const subject = designTopic(step.topic, step.category);
  const category = designCategory(step.topic, step.category);
  theme(step.topic, step.category);
  heading('current-topic', 'intro-heading', step.topic, subject?.introHeading);
  getElement('intro-photo').className = 'intro-photo is-public';
  renderTopicImage(getElement('intro-photo'), getElement('intro-fallback'), step.topic, step.category, getElement('image-credit'));
  getElement('intro-progress').hidden = Boolean(subject);
  const introCard = getElement('intro-card');
  introCard.className = 'figma-intro-card';
  if (!subject) introCard.className = 'figma-intro-card is-dynamic';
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
// Toon de Quick Read en eventuele eerder gevonden verbindingen.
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
  let titleFrame = [0, 0, 0];
  if (subject) titleFrame = titleFrames[subject.name];
  const pageStyle = '--title-height: ' + titleFrame[0] + 'px; '
    + '--title-left: ' + titleFrame[1] + 'px; '
    + '--title-top: ' + titleFrame[2] + 'px';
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
  let readTime = 'QUICK READ';
  if (subject) readTime = '4 MIN READ';
  setText('read-time', readTime);
  const oneLiner = topicOneLiner(step.topic, step.category, { generated: step.oneLiner || step.via?.topicOneLiner });
  getElement('article-takeaway').hidden = !oneLiner;
  setText('article-takeaway-copy', oneLiner || '');
  hydrateTopic(index, step);
  setText('unverified-notice', NOTICE);
  showResults(index);
  const savedResults = step.results || [];
  const newConnections = filterConnections(savedResults, visitedTopics(state)).connections;
  getElement('discover-link').hidden = newConnections.length > 0;
}
function renderSubject(prefix, name, category, title) {
  getElement(prefix + '-subject').setAttribute('data-category', category || 'neutral');
  heading(prefix + '-name', prefix + '-title', name, title);
  setText(prefix + '-category', category || 'Your starting point');
  renderTopicImage(getElement(prefix + '-photo'), getElement(prefix + '-fallback'), name, category, getElement(prefix + '-credit'));
}
function renderSelection(index, step) {
  const selectedChoice = selection(index);
  const connection = selectedChoice.connection;
  if (!connection) {
    showMissing();
    return;
  }
  const pairDesign = designPair(step.topic, connection.topicName);
  let labelRole = 'connectionLabel';
  let designNode = pairDesign?.connectionNode;
  if (page === 'pair') {
    labelRole = 'pairLabel';
    designNode = pairDesign?.pairNode;
  }
  theme(step.topic, step.category);
  if (designNode) document.body.dataset.figmaNode = designNode;
  renderSubject('from', step.topic, designCategory(step.topic, step.category), designLabel(step.topic, labelRole, designNode));
  renderSubject('to', connection.topicName, connection.category, designLabel(connection.topicName, labelRole, designNode));
  const knownSubject = designTopic(step.topic, step.category);
  if (knownSubject) {
    asset('thread-logo', knownSubject.logo, 'THREAD');
    asset('header-arrow', knownSubject.backIcon);
  }
  if (page === 'pair') {
    asset('pair-thread', pairDesign?.thread || 'assets/reveal-thread.svg');
    getElement('pair-back').href = stepUrl('reveal.html', state, index);
    getElement('reveal-connection').href = choiceUrl('connection.html', index, selectedChoice.connectionIndex);
  } else {
    getElement('connection-back').href = stepUrl('reveal.html', state, index);
    setText('connection-text', connection.explanation);
    const oneLiner = relationshipLine(connection.explanation, connection.oneLiner, step.topic, connection.topicName);
    setText('takeaway-text', oneLiner || '');
    const takeawayContainer = getElement('takeaway-text').parentElement;
    if (takeawayContainer) takeawayContainer.hidden = !oneLiner;
    setText('connection-notice', NOTICE);
    if (connection.sourceUrl) getElement('connection-source').href = connection.sourceUrl;
    else {
      getElement('connection-source').removeAttribute('href');
      setText('connection-source', 'Source link unavailable');
    }
  }
}
// Controleer de gekozen verbinding opnieuw voordat de thread verdergaat.
async function continueWith(index, connection) {
  try {
    const requestThreadId = state.id;
    const connectionKey = topicKey(connection.topicName);
    for (const visitedName of visitedTopics(state)) {
      if (topicKey(visitedName) === connectionKey) {
        throw new Error('You have already visited this topic. Choose a new connection.');
      }
    }
    let profile = null;
    if (!designArtwork(connection.topicName, connection.category)) {
      profile = await getTopicProfile(connection.topicName, connection.category);
    }
    const latestThread = loadState(storage);
    if (!latestThread || latestThread.id !== requestThreadId) throw new Error('This thread changed in another tab. Reload to continue.');
    if (profile) {
      const latestVisitedKeys = [];
      for (const visitedName of visitedTopics(latestThread)) latestVisitedKeys.push(topicKey(visitedName));
      for (const alias of profile.aliases) {
        if (latestVisitedKeys.includes(topicKey(alias))) {
          throw new Error('You have already visited this subject under another name. Choose a new connection.');
        }
      }
    }
    saveThread(continueThread(latestThread, index, connection));
    location.href = stepUrl('intro.html', state, index + 1);
  } catch (error) {
    message(error.message);
  }
}
// Blokkeer dubbel klikken terwijl de gekozen verbinding wordt verwerkt.
async function continueSelected() {
  const index = currentIndex();
  if (index < 0) return;
  const connection = selection(index).connection;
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
  const resultsContainer = getElement('ai-results');
  resultsContainer.replaceChildren();
  const savedConnections = state.steps[index].results;
  if (savedConnections === null) return;
  const connections = filterConnections(savedConnections, visitedTopics(state)).connections;
  if (!connections.length) {
    resultsContainer.append(element('p', 'No connections to new topics were returned. You can try again or choose another starting point.', 'flow-status'));
    return;
  }
  for (const connection of connections) {
    const subject = designArtwork(connection.topicName, connection.category);
    const card = element('article', '', 'card flow-card');
    card.setAttribute('data-category', connection.category);
    if (subject) card.setAttribute('data-subject', subject.name.toLowerCase().replaceAll(' ', '-'));
    const body = element('div', '', 'card-body');
    const title = element('h2', connection.topicName, 'flow-card-title');
    let cardHeading = null;
    for (const headingDesign of DESIGN.cardHeadings) {
      if (headingDesign.text.toLowerCase() === connection.topicName.toLowerCase()) {
        cardHeading = headingDesign;
        break;
      }
    }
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
    let sourceElement;
    if (connection.sourceUrl) {
      sourceElement = link('Source ↗', connection.sourceUrl, 'flow-source');
    } else {
      sourceElement = element('span', 'Source link unavailable', 'flow-source');
    }
    sourceElement.target = '_blank';
    sourceElement.rel = 'noopener noreferrer';
    sourceElement.referrerPolicy = 'no-referrer';
    body.append(sourceElement);
    const button = element('button', 'Explore', 'flow-button flow-continue');
    button.type = 'button';
    const arrow = element('span', '', 'flow-card-arrow');
    const icon = element('img');
    icon.src = CONNECTION_ARROWS[connection.category];
    icon.alt = '';
    icon.width = 16;
    icon.height = 16;
    arrow.setAttribute('aria-hidden', 'true');
    arrow.append(icon);
    button.append(arrow);
    button.setAttribute('aria-label', 'Continue Thread to ' + connection.topicName);
    button.onclick = function openConnection() {
      const connectionIndex = savedConnections.indexOf(connection);
      location.href = choiceUrl('connection.html', index, connectionIndex);
    };
    body.append(button);
    card.append(body);
    {
      const picture = element('div', '', 'card-image');
      const fallback = element('div', '', 'cultural-fallback');
      const ribbon = element('img');
      ribbon.src = 'assets/reveal-thread.svg';
      ribbon.alt = '';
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
    resultsContainer.append(card);
  }
}

async function discoverConnections(index) {
  // Eén aanvraag aan onze eigen serverfunctie. De API-sleutel staat alleen daar.
  if (busy || nextRequestAt() > Date.now()) return;
  const requestThreadId = state.id;
  const requestTopic = state.steps[index].topic;
  const topicContext = topicEvidence(requestTopic, state.steps[index].category, { storage });
  busy = true;
  message('');
  const controller = new AbortController();
  activeRequest = controller;
  const requestTimeout = setTimeout(function cancelSlowRequest() {
    controller.abort();
  }, 25000);
  setCooldown(10);
  getElement('loading-connections').hidden = false;
  getElement('ai-results').setAttribute('aria-busy', 'true');
  refreshButton();
  try {
    const requestBody = { topic: requestTopic, excludedTopics: visitedTopics(state) };
    if (topicContext) requestBody.topicContext = topicContext;
    const response = await fetch('/.netlify/functions/cloudflare-connections', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody), signal: controller.signal
    });
    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After'));
      // Gebruik een veilige standaard als de server geen geldige wachttijd geeft.
      let cooldownSeconds = 60;
      if (Number.isFinite(seconds) && seconds > 0) {
        cooldownSeconds = Math.min(seconds, 86400);
      }
      setCooldown(cooldownSeconds);
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error('The server did not return JSON. Use Netlify Dev locally or check the site’s function configuration.');
    }
    if (!response.ok) {
      // Toon vaste foutteksten: een serverfout kan ongewenste technische gegevens bevatten.
      if (response.status === 429) {
        throw new Error('The request limit has been reached. Wait for the countdown before trying again. The free daily allowance may need to reset.');
      }
      if (response.status === 503) throw new Error('Connections are temporarily unavailable. Please try again later.');
      if (response.status === 504) throw new Error('The connection request timed out. Please try again later.');
      throw new Error('We could not get valid connections. Please try again later.');
    }
    if (!validResults(data)) throw new Error('The server returned incomplete or unsafe connections. No results were accepted.');
    const latestThread = loadState(storage);
    if (controller.signal.aborted || !latestThread || latestThread.id !== requestThreadId || latestThread.steps[index]?.topic !== requestTopic) {
      throw new Error('This thread changed in another tab. Reload to continue.');
    }
    const filteredResults = filterConnections(data.connections, visitedTopics(latestThread));
    // Vervang alleen de aangevraagde stap; behoud de rest van de route.
    const steps = latestThread.steps.slice();
    const savedStep = { ...steps[index] };
    savedStep.results = filteredResults.connections;
    delete savedStep.diagnostics;
    if (data.topicOneLiner) savedStep.oneLiner = data.topicOneLiner;
    steps[index] = savedStep;
    const updatedThread = { ...latestThread };
    updatedThread.steps = steps;
    saveThread(updatedThread);
    showResults(index);
    const connectionCount = filteredResults.connections.length;
    getElement('generate-connections').hidden = connectionCount > 0;
    let summary = '';
    if (connectionCount === 1) {
      summary = '1 connection to explore. Fewer suitable new connections were available this time.';
    } else if (connectionCount === 2) {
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
    clearTimeout(requestTimeout);
    activeRequest = null;
    busy = false;
    getElement('loading-connections').hidden = true;
    getElement('ai-results').setAttribute('aria-busy', 'false');
    refreshButton();
  }
}

function renderRoute(index) {
  // Elke opgeslagen stap krijgt een nummer, een onderwerp en een categoriekleur.
  const routeList = getElement('visited-topics');
  const routeColors = { Music: 'music', Film: 'film', Books: 'literature', Art: 'art', Photography: 'photography', Fashion: 'fashion' };
  routeList.replaceChildren();
  let stepIndex = 0;
  for (const step of state.steps) {
    const routeItem = element('li', '', 'route-stop');
    const topicLink = link(step.topic, stepUrl('intro.html', state, stepIndex), 'route-name flow-route-topic');
    const knownSubject = designTopic(step.topic, step.category);
    if (knownSubject) {
      const artworkIndex = DESIGN.catalog.indexOf(knownSubject);
      const title = element('img');
      title.src = 'assets/figma/route-title-' + artworkIndex + '.svg';
      title.alt = '';
      topicLink.textContent = '';
      topicLink.append(element('span', step.topic, 'flow-visually-hidden'), title);
    }
    routeItem.append(element('span', String(stepIndex + 1), 'route-number'), topicLink);
    const category = designCategory(step.topic, step.category);
    if (category) routeItem.append(element('span', category, `route-category route-${routeColors[category]}`));
    routeList.append(routeItem);
    stepIndex += 1;
  }
  getElement('resume-route').href = stepUrl('intro.html', state, state.steps.length - 1);
  getElement('page-back').href = stepUrl('intro.html', state, index);
}

// Herstel de opgeslagen thread en toon de huidige pagina.
function renderPage() {
  renderVersion++;
  state = loadState(storage);
  if (page === 'home' || page === 'start') {
    const resumeLink = getElement('resume-thread');
    if (!resumeLink) return; // Oudere pagina's hebben niet altijd een hervatlink.
    if (state) {
      const lastStepIndex = state.steps.length - 1;
      resumeLink.href = stepUrl('intro.html', state, lastStepIndex);
      resumeLink.hidden = false;
      resumeLink.textContent = 'Continue your thread: ' + state.steps[lastStepIndex].topic;
    } else resumeLink.hidden = true;
    return;
  }
  const index = currentIndex();
  if (index < 0) {
    showMissing();
    return;
  }
  getElement('flow-content').hidden = false;
  getElement('missing-thread').hidden = true;
  const step = state.steps[index];
  let pageTitle = step.topic;
  if (page === 'route') pageTitle = 'Your thread';
  document.title = 'THREAD — ' + pageTitle;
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
  const introLink = getElement('intro-link');
  if (introLink) introLink.href = stepUrl('intro.html', state, index);
  const discoverLink = getElement('discover-link');
  if (discoverLink) {
    let discoverUrl = stepUrl('reveal.html', state, index);
    if (step.results === null) discoverUrl += '&discover=1';
    discoverLink.href = discoverUrl;
  }
  const routeLink = getElement('route-link');
  if (routeLink) routeLink.href = stepUrl('route.html', state, index);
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
    const savedResults = step.results || [];
    const newConnections = filterConnections(savedResults, visitedTopics(state)).connections;
    getElement('generate-connections').hidden = newConnections.length > 0;
  }
  if (page === 'route') renderRoute(index);
}

// Koppel zoeken en verrassingsknoppen aan hun eigen acties.
function setupStartPage() {
  const searchParameters = new URLSearchParams(location.search);
  const suppliedTopic = searchParameters.get('topic');
  if (suppliedTopic && validTopic(suppliedTopic)) getElement('topic-input').value = suppliedTopic;
  // Ondersteunt alleen nog de bewaarde, niet-actieve artist-pickerpagina.
  for (const button of document.querySelectorAll('[data-start-topic]')) {
    button.onclick = function startSelectedArtist() {
      getElement('topic-input').value = button.dataset.startTopic;
      getElement('start-thread-form').requestSubmit();
    };
  }
  getElement('surprise-topic').onclick = startSurpriseThread;
  // Gebruik submit zodat zoeken met Enter ook blijft werken.
  getElement('start-thread-form').addEventListener('submit', startSearchThread);
}
function startSearchThread(event) {
  // Zoeken begint meteen met de ingevoerde naam, zonder categorie te kiezen.
  event.preventDefault();
  startTopic(getElement('topic-input').value.trim());
}
function startSurpriseThread() {
  // Kies uit de vaste culturele lijst en vermijd de laatst gekozen verrassing.
  let previousTopic;
  try {
    previousTopic = storage.getItem('threadLastSurprise');
  } catch { /* Opslaan wordt hieronder gecontroleerd. */ }
  let currentTopic = previousTopic;
  if (!currentTopic && state) currentTopic = state.steps[0].topic;
  if (!currentTopic) currentTopic = getElement('topic-input').value;
  const topic = surpriseTopic(currentTopic);
  if (startTopic(topic, SURPRISE_CATEGORIES[topic])) {
    try {
      storage.setItem('threadLastSurprise', topic);
    } catch { /* De thread zelf is al opgeslagen. */ }
  }
}
function startTopic(topic, category = null) {
  try {
    if (!validTopic(topic)) throw new Error('Enter one cultural topic between 1 and 160 characters, without control characters.');
    const nextThread = newThread(topic, crypto.randomUUID());
    nextThread.steps[0].category = category;
    saveThread(nextThread);
    try {
      storage.removeItem('selectedConnection');
    } catch { /* Oude opgeslagen selectie mag weg. */ }
    location.href = stepUrl('intro.html', state, 0);
    return true;
  } catch (error) {
    message(error.message);
    return false;
  }
}
// Koppel alleen knoppen die bij deze pagina horen.
if (page === 'start') setupStartPage();
if (page === 'connection') getElement('continue-connection').onclick = continueSelected;
if (page === 'connections') {
  getElement('generate-connections').onclick = function discoverCurrentConnections() {
    const index = currentIndex();
    if (index >= 0) return discoverConnections(index);
  };
}
// Stop lopende aanvragen en timers wanneer de gebruiker de pagina verlaat.
window.addEventListener('pagehide', function stopPageRequests() {
  if (activeRequest) activeRequest.abort();
  clearTimeout(cooldownTimer);
});
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  // clear() uit een ander tabblad heeft geen sleutel; ook dan is de route veranderd.
  if (event.key === STATE_KEY || event.key === null) {
    if (activeRequest) activeRequest.abort();
    renderPage();
  }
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
