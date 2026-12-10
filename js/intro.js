import { STATE_KEY, stepUrl } from '../thread-state.mjs';
import { designTopic, designCategory } from '../thread-design.mjs';
import { getTopicProfile } from '../thread-content.mjs';
import { getElement, setText, setImage, showHeading, setTheme, prepareThreadPage } from './helpers.mjs';
import { readThread, rememberProfile } from './storage.mjs';
import { beginImageRender, renderTopicImage } from './images.mjs';

let renderVersion = 0;

// Toon deze introductie met de huidige opgeslagen stap.
function renderPage() {
  renderVersion += 1;
  beginImageRender();
  const thread = readThread();
  const index = prepareThreadPage(thread);
  if (index < 0) {
    return;
  }
  renderIntro(thread, index, thread.steps[index]);
}

function renderIntro(thread, index, step) {
  const subject = designTopic(step.topic, step.category);
  const category = designCategory(step.topic, step.category);
  setTheme(step.topic, step.category);
  showHeading('current-topic', 'intro-heading', step.topic, subject?.introHeading);
  getElement('intro-photo').className = 'intro-photo is-public';
  renderTopicImage(getElement('intro-photo'), getElement('intro-fallback'), step.topic, step.category, getElement('image-credit'));
  getElement('intro-progress').hidden = Boolean(subject);
  const introCard = getElement('intro-card');
  introCard.className = 'figma-intro-card';
  if (!subject) {
    introCard.className = 'figma-intro-card is-dynamic';
  }
  setText('topic-category', category || 'Culture');
  if (subject) {
    document.body.dataset.figmaNode = subject.introNode;
    setImage('thread-logo', subject.introLogo, 'THREAD');
    setImage('header-arrow', subject.introBack);
    setImage('intro-next-icon', subject.nextIcon);
  }
  getElement('intro-next').href = stepUrl('topic.html', thread, index);
  loadIntroduction(thread, index, step);
}

// Bekende onderwerpen houden hun ontwerp; vul alleen onbekende onderwerpen aan.
async function loadIntroduction(thread, index, step) {
  if (designTopic(step.topic, step.category)) {
    return;
  }
  const requestedVersion = renderVersion;
  const profile = await getTopicProfile(step.topic, step.category);
  if (requestedVersion !== renderVersion || profile === null) {
    return;
  }
  rememberProfile(thread, index, profile);
  setTheme(step.topic, profile.category);
  setText('topic-category', profile.category || 'Culture');
}

// Herstel de pagina ook bij Terug en bij wijzigingen vanuit een ander tabblad.
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  if (event.key === STATE_KEY || event.key === null) {
    renderPage();
  }
});
renderPage();
