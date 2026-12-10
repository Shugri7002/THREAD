import { topicImage, resolveTopicImage, imagePresentation } from '../thread-content.mjs';
import { storage } from './storage.mjs';
import { createElement, createLink } from './helpers.mjs';

let renderVersion = 0;

// Negeer later binnenkomende afbeeldingen van een eerder getoond scherm.
export function beginImageRender() {
  renderVersion += 1;
}

function showImageCredit(container, image) {
  if (!container) {
    return;
  }
  container.replaceChildren();
  container.hidden = !image;
  if (!image) {
    return;
  }
  const details = createElement('details', '', 'image-credit');
  details.append(createElement('summary', 'Image credit'));
  details.append(createElement('span', image.artist + ' · '));
  const sourceLink = createLink(image.title || 'Wikimedia Commons', image.sourceUrl);
  sourceLink.target = '_blank';
  sourceLink.rel = 'noopener noreferrer';
  details.append(sourceLink, createElement('span', ' · ' + image.license));
  if (image.licenseUrl) {
    details.append(createLink('License', image.licenseUrl));
  }
  container.append(details);
}

function loadImage(photo, fallback, imageUrl, alternativeText, credit, image = null, wrapper = null) {
  if (!photo) {
    return;
  }
  // Laat de ontworpen fallback staan totdat de foto echt geladen is.
  photo.hidden = true;
  if (fallback) {
    fallback.hidden = false;
  }
  if (wrapper) {
    wrapper.hidden = true;
  }
  showImageCredit(credit, null);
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
    if (fallback) {
      fallback.hidden = true;
    }
    if (wrapper) {
      wrapper.hidden = false;
    }
    showImageCredit(credit, image);
  };
  photo.onerror = function showFallbackImage() {
    photo.hidden = true;
    if (fallback) {
      fallback.hidden = false;
    }
    if (wrapper) {
      wrapper.hidden = true;
    }
    showImageCredit(credit, null);
  };
  photo.src = imageUrl;
  if (photo.complete && photo.naturalWidth > 0) {
    photo.onload();
  }
}

function showTopicImage(photo, fallback, topic, category, credit, wrapper, image) {
  let framing = image && image.framing;
  if (!framing) {
    framing = imagePresentation(topic, category, { image, storage });
  }
  const photoClasses = photo.className || '';
  if (photoClasses.includes('thread-subject-photo') === false) {
    photo.className = (photoClasses + ' thread-subject-photo').trim();
  }
  photo.setAttribute('data-image-kind', framing.kind);
  photo.setAttribute('style', 'object-fit: ' + framing.fit + '; object-position: ' + framing.position + ';');
  let imageUrl;
  if (image) {
    imageUrl = image.url;
  }
  let imageSource = image;
  if (image && image.local) {
    imageSource = null;
  }
  loadImage(photo, fallback, imageUrl, topic, credit, imageSource, wrapper);
}

export async function renderTopicImage(photo, fallback, topic, category, credit, wrapper = null) {
  // Eerst de bestaande foto/cache; alleen zonder foto vragen we de openbare bron op.
  const savedImage = topicImage(topic, category, { storage });
  showTopicImage(photo, fallback, topic, category, credit, wrapper, savedImage);
  if (savedImage) {
    return;
  }
  const requestedRenderVersion = renderVersion;
  const image = await resolveTopicImage(topic, category, { storage });
  // Een laat antwoord hoort niet bij een inmiddels vernieuwd scherm.
  if (requestedRenderVersion !== renderVersion || !image) {
    return;
  }
  showTopicImage(photo, fallback, topic, category, credit, wrapper, image);
}
