import { STATE_KEY, SURPRISE_CATEGORIES, validTopic, newThread, stepUrl, surpriseTopic } from '../thread-state.mjs';
import { getElement, showError } from './helpers.mjs';
import { storage, readThread, saveThread } from './storage.mjs';

// Toon de hervatlink als er al een persoonlijke thread bestaat.
function renderPage() {
  const resumeLink = getElement('resume-thread');
  if (resumeLink === null) {
    return;
  }
  const thread = readThread();
  resumeLink.hidden = thread === null;
  if (thread === null) {
    return;
  }
  const lastStepIndex = thread.steps.length - 1;
  resumeLink.href = stepUrl('intro.html', thread, lastStepIndex);
  resumeLink.textContent = 'Continue your thread: ' + thread.steps[lastStepIndex].topic;
}

function setupStartPage() {
  const searchParameters = new URLSearchParams(location.search);
  const suppliedTopic = searchParameters.get('topic');
  if (suppliedTopic && validTopic(suppliedTopic)) {
    getElement('topic-input').value = suppliedTopic;
  }
  // Ondersteunt alleen nog de bewaarde, niet-actieve artist-pickerpagina.
  for (const button of document.querySelectorAll('[data-start-topic]')) {
    button.onclick = function startSelectedArtist() {
      getElement('topic-input').value = button.dataset.startTopic;
      getElement('start-thread-form').requestSubmit();
    };
  }
  const surpriseButton = getElement('surprise-topic');
  surpriseButton.onclick = startSurpriseThread;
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
  const thread = readThread();
  let currentTopic = previousTopic;
  if (!currentTopic && thread) {
    currentTopic = thread.steps[0].topic;
  }
  if (!currentTopic) {
    currentTopic = getElement('topic-input').value;
  }
  const topic = surpriseTopic(currentTopic);
  if (startTopic(topic, SURPRISE_CATEGORIES[topic])) {
    try {
      storage.setItem('threadLastSurprise', topic);
    } catch { /* De thread zelf is al opgeslagen. */ }
  }
}

function startTopic(topic, category = null) {
  try {
    if (validTopic(topic) === false) {
      throw new Error('Enter one cultural topic between 1 and 160 characters, without control characters.');
    }
    const nextThread = newThread(topic, crypto.randomUUID());
    nextThread.steps[0].category = category;
    saveThread(nextThread);
    try {
      storage.removeItem('selectedConnection');
    } catch { /* Oude opgeslagen selectie mag weg. */ }
    location.href = stepUrl('intro.html', nextThread, 0);
    return true;
  } catch (error) {
    showError(error.message);
    return false;
  }
}

setupStartPage();

// Herstel de pagina ook bij Terug en bij wijzigingen vanuit een ander tabblad.
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  if (event.key === STATE_KEY || event.key === null) {
    renderPage();
  }
});
renderPage();
