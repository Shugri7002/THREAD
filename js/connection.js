import { STATE_KEY, stepUrl, continueThread } from '../thread-state.mjs';
import { designTopic, designArtwork, designPair, designCategory, designLabel } from '../thread-design.mjs';
import { getTopicProfile } from '../thread-content.mjs';
import { visitedTopics, topicKey } from '../thread-topics.mjs';
import { relationshipLine } from '../thread-editorial.mjs';
import { getElement, setText, setImage, showHeading, setTheme, showError, showMissing, readChoice, connectionUrl, prepareThreadPage, AI_NOTICE } from './helpers.mjs';
import { readThread, saveThread } from './storage.mjs';
import { beginImageRender, renderTopicImage } from './images.mjs';

// De bewaarde pair-pagina toont dezelfde onderwerpen met een andere uitlegstap.
const page = document.body.dataset.threadPage;
let thread = null;
let stepIndex = -1;

function renderPage() {
  beginImageRender();
  thread = readThread();
  stepIndex = prepareThreadPage(thread);
  if (stepIndex < 0) {
    return;
  }
  renderSelection(stepIndex, thread.steps[stepIndex]);
}

function renderSubject(prefix, name, category, title) {
  getElement(prefix + '-subject').setAttribute('data-category', category || 'neutral');
  showHeading(prefix + '-name', prefix + '-title', name, title);
  setText(prefix + '-category', category || 'Your starting point');
  renderTopicImage(getElement(prefix + '-photo'), getElement(prefix + '-fallback'), name, category, getElement(prefix + '-credit'));
}

function renderSelection(index, step) {
  const selectedChoice = readChoice(thread, index);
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
  setTheme(step.topic, step.category);
  if (designNode) {
    document.body.dataset.figmaNode = designNode;
  }
  renderSubject('from', step.topic, designCategory(step.topic, step.category), designLabel(step.topic, labelRole, designNode));
  renderSubject('to', connection.topicName, connection.category, designLabel(connection.topicName, labelRole, designNode));
  const knownSubject = designTopic(step.topic, step.category);
  if (knownSubject) {
    setImage('thread-logo', knownSubject.logo, 'THREAD');
    setImage('header-arrow', knownSubject.backIcon);
  }
  if (page === 'pair') {
    setImage('pair-thread', pairDesign?.thread || 'assets/reveal-thread.svg');
    getElement('pair-back').href = stepUrl('reveal.html', thread, index);
    getElement('reveal-connection').href = connectionUrl('connection.html', thread, index, selectedChoice.connectionIndex);
  } else {
    getElement('connection-back').href = stepUrl('reveal.html', thread, index);
    setText('connection-text', connection.explanation);
    const oneLiner = relationshipLine(connection.explanation, connection.oneLiner, step.topic, connection.topicName);
    setText('takeaway-text', oneLiner || '');
    const takeawayContainer = getElement('takeaway-text').parentElement;
    if (takeawayContainer) {
      takeawayContainer.hidden = !oneLiner;
    }
    setText('connection-notice', AI_NOTICE);
    if (connection.sourceUrl) {
      getElement('connection-source').href = connection.sourceUrl;
    } else {
      getElement('connection-source').removeAttribute('href');
      setText('connection-source', 'Source link unavailable');
    }
  }
}

async function continueWith(index, connection) {
  try {
    const requestThreadId = thread.id;
    const connectionKey = topicKey(connection.topicName);
    for (const visitedName of visitedTopics(thread)) {
      if (topicKey(visitedName) === connectionKey) {
        throw new Error('You have already visited this topic. Choose a new connection.');
      }
    }
    let profile = null;
    if (!designArtwork(connection.topicName, connection.category)) {
      profile = await getTopicProfile(connection.topicName, connection.category);
    }
    const latestThread = readThread();
    if (!latestThread || latestThread.id !== requestThreadId) {
      throw new Error('This thread changed in another tab. Reload to continue.');
    }
    if (profile) {
      const latestVisitedKeys = [];
      for (const visitedName of visitedTopics(latestThread)) {
        latestVisitedKeys.push(topicKey(visitedName));
      }
      for (const alias of profile.aliases) {
        if (latestVisitedKeys.includes(topicKey(alias))) {
          throw new Error('You have already visited this subject under another name. Choose a new connection.');
        }
      }
    }
    saveThread(continueThread(latestThread, index, connection));
    location.href = stepUrl('intro.html', thread, index + 1);
  } catch (error) {
    showError(error.message);
  }
}

async function continueSelected() {
  const index = stepIndex;
  if (index < 0) {
    return;
  }
  const connection = readChoice(thread, index).connection;
  if (!connection) {
    return;
  }
  const button = getElement('continue-connection');
  if (button.disabled) {
    return;
  }
  button.disabled = true;
  try {
    await continueWith(index, connection);
  } finally {
    button.disabled = false;
  }
}

// De oudere pair-pagina gebruikt een link en heeft geen Continue-knop.
const continueButton = getElement('continue-connection');
if (continueButton !== null) {
  continueButton.onclick = continueSelected;
}

// Herstel de pagina ook bij Terug en bij wijzigingen vanuit een ander tabblad.
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  if (event.key === STATE_KEY || event.key === null) {
    renderPage();
  }
});
renderPage();
