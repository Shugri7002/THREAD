import { DESIGN, designArtwork } from '../thread-design.mjs';
import { filterConnections, visitedTopics } from '../thread-topics.mjs';
import { CONNECTION_ARROWS } from '../thread-content.mjs';
import { getElement, createElement, createLink, connectionUrl } from './helpers.mjs';
import { renderTopicImage } from './images.mjs';

// Toon de opgeslagen verbindingen die nog niet bezocht zijn.
export function showResults(thread, index) {
  // Maak kaarten met DOM-elementen en textContent: AI-tekst wordt nooit HTML.
  const resultsContainer = getElement('ai-results');
  resultsContainer.replaceChildren();
  const savedConnections = thread.steps[index].results;
  if (savedConnections === null) {
    return 0;
  }
  const connections = filterConnections(savedConnections, visitedTopics(thread)).connections;
  if (connections.length === 0) {
    resultsContainer.append(createElement('p', 'No connections to new topics were returned. You can try again or choose another starting point.', 'flow-status'));
    return 0;
  }
  for (const connection of connections) {
    resultsContainer.append(createConnectionCard(thread, index, connection, savedConnections));
  }
  return connections.length;
}

// Maak één kaart met veilige tekst, bronlink, knop en afbeelding.
function createConnectionCard(thread, index, connection, savedConnections) {
  const subject = designArtwork(connection.topicName, connection.category);
  const card = createElement('article', '', 'card flow-card');
  card.setAttribute('data-category', connection.category);
  if (subject) {
    card.setAttribute('data-subject', subject.name.toLowerCase().replaceAll(' ', '-'));
  }
  const body = createElement('div', '', 'card-body');
  const title = createElement('h2', connection.topicName, 'flow-card-title');
  let cardHeading = null;
  for (const headingDesign of DESIGN.cardHeadings) {
    if (headingDesign.text.toLowerCase() === connection.topicName.toLowerCase()) {
      cardHeading = headingDesign;
      break;
    }
  }
  if (subject && cardHeading) {
    title.textContent = '';
    title.append(createElement('span', connection.topicName, 'flow-visually-hidden'));
    const artwork = createElement('img', '', 'card-title');
    artwork.src = cardHeading.path;
    artwork.alt = '';
    title.append(artwork);
  }
  body.append(createElement('p', connection.category, 'card-category'), title,
    createElement('p', connection.explanation, 'flow-explanation'));
  let sourceElement;
  if (connection.sourceUrl) {
    sourceElement = createLink('Source ↗', connection.sourceUrl, 'flow-source');
  } else {
    sourceElement = createElement('span', 'Source link unavailable', 'flow-source');
  }
  sourceElement.target = '_blank';
  sourceElement.rel = 'noopener noreferrer';
  sourceElement.referrerPolicy = 'no-referrer';
  body.append(sourceElement);
  const button = createElement('button', 'Explore', 'flow-button flow-continue');
  button.type = 'button';
  const arrow = createElement('span', '', 'flow-card-arrow');
  const icon = createElement('img');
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
    location.href = connectionUrl('connection.html', thread, index, connectionIndex);
  };
  body.append(button);
  card.append(body);
  const picture = createElement('div', '', 'card-image');
  const fallback = createElement('div', '', 'cultural-fallback');
  const ribbon = createElement('img');
  ribbon.src = 'assets/reveal-thread.svg';
  ribbon.alt = '';
  fallback.append(ribbon);
  const photo = createElement('img');
  photo.className = 'connection-photo';
  const credit = createElement('div', '', 'card-credit');
  picture.append(fallback);
  if (subject?.name === 'Blonde Cover') {
    const crop = createElement('div', '', 'card-image-slot');
    crop.append(photo);
    picture.append(crop);
  } else {
    picture.append(photo);
  }
  card.append(picture, credit);
  renderTopicImage(photo, fallback, connection.topicName, connection.category, credit);

  return card;
}
