import { STATE_KEY, stepUrl } from '../thread-state.mjs';
import { DESIGN, designTopic, designCategory } from '../thread-design.mjs';
import { getElement, createElement, createLink, prepareThreadPage } from './helpers.mjs';
import { readThread } from './storage.mjs';

// Toon de opgeslagen stappen als aanklikbare route.
function renderPage() {
  const thread = readThread();
  const index = prepareThreadPage(thread);
  if (index < 0) {
    return;
  }
  renderRoute(thread, index);
}

function renderRoute(thread, index) {
  // Elke opgeslagen stap krijgt een nummer, een onderwerp en een categoriekleur.
  const routeList = getElement('visited-topics');
  const routeColors = { Music: 'music', Film: 'film', Books: 'literature', Art: 'art', Photography: 'photography', Fashion: 'fashion' };
  routeList.replaceChildren();
  let stepIndex = 0;
  for (const step of thread.steps) {
    const routeItem = createElement('li', '', 'route-stop');
    const topicLink = createLink(step.topic, stepUrl('intro.html', thread, stepIndex), 'route-name flow-route-topic');
    const knownSubject = designTopic(step.topic, step.category);
    if (knownSubject) {
      const artworkIndex = DESIGN.catalog.indexOf(knownSubject);
      const title = createElement('img');
      title.src = 'assets/figma/route-title-' + artworkIndex + '.svg';
      title.alt = '';
      topicLink.textContent = '';
      topicLink.append(createElement('span', step.topic, 'flow-visually-hidden'), title);
    }
    routeItem.append(createElement('span', String(stepIndex + 1), 'route-number'), topicLink);
    const category = designCategory(step.topic, step.category);
    if (category) {
      routeItem.append(createElement('span', category, `route-category route-${routeColors[category]}`));
    }
    routeList.append(routeItem);
    stepIndex += 1;
  }
  getElement('resume-route').href = stepUrl('intro.html', thread, thread.steps.length - 1);
  getElement('page-back').href = stepUrl('intro.html', thread, index);
}

// Herstel de pagina ook bij Terug en bij wijzigingen vanuit een ander tabblad.
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  if (event.key === STATE_KEY || event.key === null) {
    renderPage();
  }
});
renderPage();
