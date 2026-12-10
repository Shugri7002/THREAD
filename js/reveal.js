import { STATE_KEY, stepUrl } from '../thread-state.mjs';
import { designTopic } from '../thread-design.mjs';
import { getElement, setText, setImage, setTheme, showError, prepareThreadPage, AI_NOTICE } from './helpers.mjs';
import { readThread, nextRequestAt } from './storage.mjs';
import { beginImageRender } from './images.mjs';
import { showResults } from './cards.mjs';
import { requestConnections, isConnectionRequestBusy, cancelConnectionRequest } from './ai.mjs';

let thread = null;
let stepIndex = -1;
let cooldownTimer;

// Toon opgeslagen resultaten; opnieuw tonen start geen nieuwe AI-aanvraag.
function renderPage() {
  beginImageRender();
  thread = readThread();
  stepIndex = prepareThreadPage(thread);
  if (stepIndex < 0) {
    return;
  }
  const step = thread.steps[stepIndex];
  setText('unverified-notice', AI_NOTICE);
  setTheme(step.topic, step.category);
  const subject = designTopic(step.topic, step.category);
  if (subject) {
    setImage('thread-logo', subject.logo, 'THREAD');
    setImage('header-arrow', subject.backIcon);
  }
  const connectionCount = showResults(thread, stepIndex);
  const discoverButton = getElement('generate-connections');
  discoverButton.hidden = connectionCount > 0;
  refreshButton();
}

function refreshButton() {
  const button = getElement('generate-connections');
  if (button === null) {
    return;
  }
  const seconds = Math.max(0, Math.ceil((nextRequestAt() - Date.now()) / 1000));
  button.disabled = isConnectionRequestBusy() || seconds > 0;
  if (isConnectionRequestBusy()) {
    button.textContent = 'Finding connections…';
  } else if (seconds > 0) {
    button.textContent = `Try again in ${seconds}s`;
  } else {
    button.textContent = 'Discover connections';
  }
  clearTimeout(cooldownTimer);
  if (seconds > 0 && isConnectionRequestBusy() === false) {
    cooldownTimer = setTimeout(refreshButton, 1000);
  }
}

// Alleen een bewuste klik of de eenmalige Discover-link vraagt AI-resultaten op.
export async function discoverConnections() {
  if (stepIndex < 0 || isConnectionRequestBusy() || nextRequestAt() > Date.now()) {
    return;
  }
  const loadingMessage = getElement('loading-connections');
  const resultsContainer = getElement('ai-results');
  showError('');
  loadingMessage.hidden = false;
  resultsContainer.setAttribute('aria-busy', 'true');
  try {
    const request = requestConnections(thread, stepIndex);
    refreshButton();
    const updatedThread = await request;
    if (updatedThread === null) {
      return;
    }
    thread = updatedThread;
    const connectionCount = showResults(thread, stepIndex);
    const discoverButton = getElement('generate-connections');
    discoverButton.hidden = connectionCount > 0;
    let summary = '';
    if (connectionCount === 1) {
      summary = '1 connection to explore. Fewer suitable new connections were available this time.';
    } else if (connectionCount === 2) {
      summary = '2 connections to explore. Fewer suitable new connections were available this time.';
    }
    setText('result-summary', summary);
  } catch (error) {
    showError(error.message);
  } finally {
    loadingMessage.hidden = true;
    resultsContainer.setAttribute('aria-busy', 'false');
    refreshButton();
  }
}

const discoverButton = getElement('generate-connections');
discoverButton.onclick = discoverConnections;

window.addEventListener('pagehide', function stopPageRequests() {
  cancelConnectionRequest();
  clearTimeout(cooldownTimer);
});
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  if (event.key === STATE_KEY || event.key === null) {
    cancelConnectionRequest();
    renderPage();
  }
  if (event.key === 'threadNextRequestAt' || event.key === null) {
    refreshButton();
  }
});
renderPage();

// Wis de eenmalige opdracht uit de URL; verversen en Terug hergebruiken de opslag.
const searchParameters = new URLSearchParams(location.search);
if (searchParameters.get('discover') === '1' && stepIndex >= 0) {
  history.replaceState(null, '', stepUrl('reveal.html', thread, stepIndex));
  if (thread.steps[stepIndex].results === null) {
    discoverConnections();
  }
}
