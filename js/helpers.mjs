import { requestedStep, stepUrl } from '../thread-state.mjs';
import { DESIGN, designTopic, designCategory } from '../thread-design.mjs';

const page = document.body.dataset.threadPage;

// Haal een HTML-element op via zijn ID.
export function getElement(id) {
  return document.getElementById(id);
}

export function setText(id, value) {
  const textElement = getElement(id);
  if (textElement !== null) {
    textElement.textContent = value;
  }
}

export function showError(value) {
  const errorMessage = getElement('flow-error');
  if (errorMessage === null) {
    return;
  }
  errorMessage.textContent = value;
  errorMessage.hidden = !value;
}

export function createElement(tag, value, className) {
  const htmlElement = document.createElement(tag);
  if (value) {
    htmlElement.textContent = value;
  }
  if (className) {
    htmlElement.className = className;
  }
  return htmlElement;
}

export function createLink(value, href, className) {
  const linkElement = createElement('a', value, className);
  linkElement.href = href;
  return linkElement;
}

export function setImage(id, source, alternativeText = '') {
  const imageElement = getElement(id);
  if (imageElement === null) {
    return;
  }
  imageElement.hidden = !source;
  if (source) {
    imageElement.src = source;
    imageElement.alt = alternativeText;
  } else {
    imageElement.removeAttribute('src');
    imageElement.alt = '';
  }
}

export function showHeading(textId, artworkId, value, source) {
  setText(textId, value);
  setImage(artworkId, source);
  const textElement = getElement(textId);
  if (textElement !== null) {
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

export function setTheme(topic, category) {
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

export function showMissing() {
  getElement('flow-content').hidden = true;
  getElement('missing-thread').hidden = false;
}

// Herstel de gedeelde titel en navigatielinks, zonder een pagina te kiezen.
export function prepareThreadPage(thread) {
  const index = requestedStep(thread, location.search);
  if (index < 0) {
    showMissing();
    return -1;
  }
  getElement('flow-content').hidden = false;
  getElement('missing-thread').hidden = true;
  const step = thread.steps[index];
  let pageTitle = step.topic;
  if (page === 'route') {
    pageTitle = 'Your thread';
  }
  document.title = 'THREAD — ' + pageTitle;
  setText('current-topic', step.topic);
  setText('topic-category', step.category || 'Your starting point');
  if (page !== 'topic') {
    setText('step-count', `Step ${index + 1} of your thread`);
  }
  const backButton = getElement('topic-back');
  if (backButton !== null) {
    if (page === 'topic') {
      backButton.href = stepUrl('intro.html', thread, index);
    } else if (index > 0) {
      backButton.href = stepUrl('reveal.html', thread, index - 1);
    } else {
      backButton.href = 'start.html';
    }
  }
  const introLink = getElement('intro-link');
  if (introLink !== null) {
    introLink.href = stepUrl('intro.html', thread, index);
  }
  const discoverLink = getElement('discover-link');
  if (discoverLink !== null) {
    let discoverUrl = stepUrl('reveal.html', thread, index);
    if (step.results === null) {
      discoverUrl += '&discover=1';
    }
    discoverLink.href = discoverUrl;
  }
  const routeLink = getElement('route-link');
  if (routeLink !== null) {
    routeLink.href = stepUrl('route.html', thread, index);
  }
  return index;
}

export function connectionUrl(file, thread, stepIndex, connectionIndex) {
  return stepUrl(file, thread, stepIndex) + "&choice=" + connectionIndex;
}

// Lees de gekozen kaart uit de URL.
export function readChoice(savedThread, index) {
  const searchParameters = new URLSearchParams(location.search);
  const choiceText = searchParameters.get('choice');
  let connectionIndex = -1;
  if (choiceText !== null && /^\d+$/.test(choiceText)) {
    connectionIndex = Number(choiceText);
  }
  let connection = null;
  const selectedStep = savedThread && savedThread.steps[index];
  if (selectedStep && selectedStep.results) {
    connection = selectedStep.results[connectionIndex] || null;
  }
  return { connectionIndex, connection };
}

export const AI_NOTICE = 'AI-generated connections. Details may be inaccurate.';
