import { STATE_KEY } from '../thread-state.mjs';
import { designTopic, designCategory } from '../thread-design.mjs';
import { getTopicProfile, quickReadContent, topicOneLiner } from '../thread-content.mjs';
import { getElement, setText, createElement, createLink, setImage, showHeading, setTheme, prepareThreadPage, AI_NOTICE } from './helpers.mjs';
import { readThread, rememberProfile } from './storage.mjs';
import { beginImageRender, renderTopicImage } from './images.mjs';
import { showResults } from './cards.mjs';

let renderVersion = 0;

// Toon de Quick Read van deze opgeslagen stap.
function renderPage() {
  renderVersion += 1;
  beginImageRender();
  const thread = readThread();
  const index = prepareThreadPage(thread);
  if (index < 0) {
    return;
  }
  renderRead(thread, index, thread.steps[index]);
}

function renderRead(thread, index, step) {
  const subject = designTopic(step.topic, step.category);
  setTheme(step.topic, step.category);
  showHeading('current-topic', 'topic-title-art', step.topic, subject?.readHeading);
  renderTopicImage(getElement('topic-photo'), getElement('topic-fallback'), step.topic, step.category, getElement('image-credit'), getElement('topic-artwork'));
  const titleFrames = {
    'Frank Ocean': [108, 1.144, 16.656], 'Wolfgang Tillmans': [108, .312, 15.824],
    'Device Control': [108, 1.144, 15.824], Endless: [54, 1.664, 15.772],
    'Experimental Film': [90, 1.472, 13.388], 'Derek Jarman': [45, 1.472, 13.388], Blue: [45, 1.472, 13.388]
  };
  let titleFrame = [0, 0, 0];
  if (subject) {
    titleFrame = titleFrames[subject.name];
  }
  const pageStyle = '--title-height: ' + titleFrame[0] + 'px; '
    + '--title-left: ' + titleFrame[1] + 'px; '
    + '--title-top: ' + titleFrame[2] + 'px';
  getElement('topic-page').setAttribute('style', pageStyle);
  if (subject) {
    document.body.dataset.figmaNode = subject.readNode;
    setImage('thread-logo', subject.logo, 'THREAD');
    setImage('header-arrow', subject.backIcon);
  }
  setText('topic-category', designCategory(step.topic, step.category) || 'Your starting point');
  setText('topic-intro-copy', subject?.description || 'A closer look at ' + step.topic + '.');
  setText('article-lead', subject?.lead || 'Inside ' + step.topic);
  setText('article-one', subject?.paragraphs[0] || 'Finding an introduction from Wikipedia…');
  setText('article-two', subject?.paragraphs[1] || '');
  getElement('article-two').hidden = !subject?.paragraphs[1];
  getElement('article-three').hidden = true;
  let readTime = 'QUICK READ';
  if (subject) {
    readTime = '4 MIN READ';
  }
  setText('read-time', readTime);
  const oneLiner = topicOneLiner(step.topic, step.category, { generated: step.oneLiner || step.via?.topicOneLiner });
  getElement('article-takeaway').hidden = !oneLiner;
  setText('article-takeaway-copy', oneLiner || '');
  loadArticle(thread, index, step);
  setText('unverified-notice', AI_NOTICE);
  const connectionCount = showResults(thread, index);
  getElement('discover-link').hidden = connectionCount > 0;
}

// Vul de leestekst aan; negeer antwoorden van een eerder scherm.
async function loadArticle(thread, index, step) {
  const requestedRenderVersion = renderVersion;
  if (designTopic(step.topic, step.category)) {
    return;
  } // Bekende onderwerpen houden hun ontworpen tekst en beeld.
  const profile = await getTopicProfile(step.topic, step.category);
  if (requestedRenderVersion !== renderVersion || !profile) {
    if (requestedRenderVersion === renderVersion) {
      setText('article-one',
        'A reliable introduction is not available for this topic yet. You can still explore connections, or try a more specific title.');
    }
    return;
  }
  rememberProfile(thread, index, profile);
  setTheme(step.topic, profile.category);
  setText('topic-category', profile.category || 'Culture');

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
  articleSource.replaceChildren(createLink('Wikipedia · ' + profile.title, profile.sourceUrl), createElement('span', ' · Excerpt, '),
    createLink('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'));
}

// Herstel de pagina ook bij Terug en bij wijzigingen vanuit een ander tabblad.
window.addEventListener('pageshow', renderPage);
window.addEventListener('storage', function handleStorageChange(event) {
  if (event.key === STATE_KEY || event.key === null) {
    renderPage();
  }
});
renderPage();
