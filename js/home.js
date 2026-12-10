import { STATE_KEY, stepUrl } from '../thread-state.mjs';
import { getElement } from './helpers.mjs';
import { readThread } from './storage.mjs';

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

// Herstel de pagina ook bij Terug en bij wijzigingen vanuit een ander tabblad.
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  if (event.key === STATE_KEY || event.key === null) {
    renderPage();
  }
});
renderPage();
