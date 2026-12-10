import { CATEGORIES } from './thread-state.mjs';
import { cleanWikiText, safeWikiUrl, editorialExcerpt, loadWikipediaProfile } from './thread-wikipedia.mjs';
// Bestaande imports van deze broncontroles blijven werken.
export { safeWikiUrl, editorialExcerpt, choosePage, commonsImage } from './thread-wikipedia.mjs';
import { normalizeTopic, topicKey } from './thread-topics.mjs';
import { designArtwork } from './thread-design.mjs';
import { curatedTopicLine, editorialLine, editorialSentences } from './thread-editorial.mjs';

// Deel gelijktijdige aanvragen voor hetzelfde onderwerp: één bronantwoord per pagina.
const pending = new Map();
// Oudere gemiste foto's opnieuw proberen na een wijziging in ondersteunde brongegevens.
const CONTENT_PREFIX = 'threadContent:v2:';
const IMAGE_METADATA_VERSION = 3;
const resolvedImages = new Map();
const IMAGE_PREFIX = 'threadImage:v1:';
const PEOPLE = ['Mark Ronson', 'Frank Ocean', 'Tim Burton', 'Ursula K. Le Guin', 'Wolfgang Tillmans',
  'Derek Jarman', 'James Baldwin', 'Cindy Sherman', 'Alexander McQueen', 'Danny Elfman', 'Edward Gorey'];
const WORKS = ['Device Control', 'Endless', 'Experimental Film', 'Blue', 'Blonde Cover', 'Boys Don’t Cry', 'Spirited Away', 'The Starry Night'];
// Dezelfde uitsnede op elk scherm; uitzonderingen houden bekende gezichten in beeld.
const PORTRAIT_OVERRIDES = {
  [topicKey('Mark Ronson')]: { position: '50% 0%' },
  [topicKey('Frank Ocean')]: { position: '50% 0%' },
  [topicKey('Ursula K. Le Guin')]: { position: '50% 10%' },
  [topicKey('Tim Burton')]: { fit: 'contain' } // Dit portret is te krap voor bijsnijden in een brede kaart.
};
export function imagePresentation(topic, category, options = {}) {
  let image = options.image;
  let profile = options.profile;
  let storage = options.storage;
  if (!profile && image && !image.local) {
    try {
      const cacheKey = CONTENT_PREFIX + normalizeTopic(topic) + ':' + (category || '');
      const stored = JSON.parse(optionalStorage(storage)?.getItem(cacheKey));
      if (stored?.profile?.image?.url === image.url) {
        profile = stored.profile;
      }
    } catch { /* Zonder extra cachegegevens gebruiken we de gewone uitsnede. */ }
  }
  const key = topicKey(profile?.title || image?.subject || topic);
  const local = designArtwork(topic, category);
  let person = false;
  for (const personName of PEOPLE) {
    if (topicKey(personName) === key) {
      person = true;
      break;
    }
  }
  let knownWork = false;
  for (const workName of WORKS) {
    if (topicKey(workName) === key) {
      knownWork = true;
      break;
    }
  }
  if (person === false && knownWork === false) {
    const describesPerson = /\b(?:singer|songwriter|record producer|film director|filmmaker|author|writer|novelist|poet|photographer|fashion designer|visual artist|painter|sculptor|composer|rapper|musician|actor|actress)\b/i.test(profile?.description || '');
    person = image?.subjectType === 'portrait' || Boolean(local?.label) || describesPerson;
  }
  if (person === false) {
    return { kind: 'work', fit: 'contain', position: '50% 50%' };
  }
  const override = PORTRAIT_OVERRIDES[key];
  return { kind: 'portrait', fit: override?.fit || 'cover', position: override?.position || '50% 20%' };
}
function framedImage(topic, category, image, options = {}) {
  if (!image) {
    return null;
  }
  const framing = imagePresentation(topic, category, { ...options, image });
  return { ...image, framing };
}
export function topicOneLiner(topic, category, options = {}) {
  let profile = options.profile;
  let generated = options.generated;
  const curated = curatedTopicLine(topic);
  if (curated) {
    return curated;
  }
  const local = designArtwork(topic, category);
  const localLine = editorialLine(local?.takeaway);
  if (localLine) {
    return localLine;
  }
  const generatedLine = editorialLine(generated);
  if (generatedLine) {
    return generatedLine;
  }
  // Kies alleen een bestaande bronzin; verzin geen slogan bij ontbrekende informatie.
  const source = profile?.extract || '';
  const sentences = editorialSentences(source);
  for (const sentence of sentences) {
    if (/\b(?:explor|imagin|blend|challeng|transform|redefin|combin|experiment|creat)\w*/i.test(sentence) === false) {
      continue;
    }
    const line = editorialLine(sentence);
    if (line) {
      return line;
    }
  }
  return null;
}
export function topicEvidence(topic, category, options = {}) {
  let storage = options.storage;
  const local = designArtwork(topic, category);
  if (local?.paragraphs) {
    return [local.description, ...local.paragraphs].join(' ').slice(0, 3000);
  }
  try {
    const cached = JSON.parse(optionalStorage(storage)?.getItem(CONTENT_PREFIX + normalizeTopic(topic) + ':' + (category || '')));
    if (cached?.expires > Date.now() && safeWikiUrl(cached.profile?.sourceUrl)
      && typeof cached.profile.extract === 'string') {
        return cached.profile.extract.slice(0, 3000);
      }
  } catch { /* Geef geen verzonnen achtergrond mee als de bron ontbreekt. */ }
  return '';
}
export const CONNECTION_ARROWS = {
  Music: 'assets/quick-photo-arrow.svg', Film: 'assets/quick-film-arrow.svg',
  Books: 'assets/quick-books-arrow.svg', Art: 'assets/figma/2328-5585-imgArrowRight2.svg',
  Photography: 'assets/quick-photo-arrow.svg', Fashion: 'assets/figma/2328-5364-imgArrowRight.svg'
};
function optionalStorage(storage) {
  if (storage) {
    return storage;
  }
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
function saveCacheEntries(storage, prefix, writeKeys, entry) {
  if (!storage) {
    return;
  }
  // Ruim alleen onze eigen cache op. De route en andere browsergegevens blijven staan.
  const oldKeys = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key?.startsWith(prefix)) {
      oldKeys.push(key);
    }
  }
  let total = oldKeys.length;
  for (const key of writeKeys) {
    if (oldKeys.includes(key) === false) {
      total++;
    }
  }
  for (const key of oldKeys) {
    if (total <= 80) {
      break;
    }
    if (writeKeys.includes(key) === false) {
      storage.removeItem(key);
      total--;
    }
  }
  const text = JSON.stringify(entry);
  for (const key of writeKeys) {
    storage.setItem(key, text);
  }
}
function validImage(image) {
  return image && safeWikiUrl(image.url, true) && safeWikiUrl(image.sourceUrl)
    && typeof image.artist === 'string' && typeof image.license === 'string'
    && (!image.licenseUrl || /^https:\/\/creativecommons.org\/(?:licenses|publicdomain)\//.test(image.licenseUrl));
}
// Elk scherm gebruikt dezelfde lokale Quick Read-foto om wisselende beelden te voorkomen.
export function topicImage(topic, category, options = {}) {
  let storage = options.storage;
  const local = designArtwork(topic, category);
  if (local?.photo) {
    return framedImage(topic, category, { url: local.photo, local: true, subject: local.name }, { storage });
  }
  const key = topicKey(topic) + ':' + (category || '');
  const memory = resolvedImages.get(key);
  if (memory?.expires > Date.now()) {
    return framedImage(topic, category, memory.image, { storage });
  }
  try {
    const cached = JSON.parse(optionalStorage(storage)?.getItem(IMAGE_PREFIX + key));
    if (cached?.expires > Date.now() && validImage(cached.image)) {
      resolvedImages.set(key, cached);
      return framedImage(topic, category, cached.image, { storage });
    }
  } catch { /* Zonder bruikbare opslag wordt de openbare bron gebruikt. */ }
  return null;
}
export async function resolveTopicImage(topic, category, options = {}) {
  let profile = options.profile;
  let storage = options.storage;
  let fetcher = options.fetcher;
  // Bewaar foto én bronvermelding onder de onderwerpnaam en bekende aliassen.
  const cached = topicImage(topic, category, { storage });
  if (cached) {
    return cached;
  }
  const factual = profile || await getTopicProfile(topic, category, { storage, fetcher });
  if (!validImage(factual?.image)) {
    return null;
  }
  const framing = imagePresentation(topic, category, { image: factual.image, profile: factual });
  const entry = { expires: Date.now() + 7 * 86400000,
    image: { ...factual.image, subject: factual.title, subjectType: framing.kind, framing } };
  const possibleNames = [topic, factual.title].concat(factual.aliases || []);
  const keys = [];
  for (const alternativeName of possibleNames) {
    if (typeof alternativeName !== 'string') {
      continue;
    }
    // Alleen de exacte brontitel mag ook zonder categorie worden hergebruikt.
    const categories = [category || '', factual.category || ''];
    if (normalizeTopic(alternativeName) === normalizeTopic(factual.title)) {
      categories.push('');
    }
    for (const imageCategory of categories) {
      const imageKey = IMAGE_PREFIX + topicKey(alternativeName) + ':' + imageCategory;
      if (keys.includes(imageKey) === false) {
        keys.push(imageKey);
      }
    }
  }
  for (const key of keys) {
    resolvedImages.set(key.slice(IMAGE_PREFIX.length), entry);
  }
  try {
    storage = optionalStorage(storage);
    saveCacheEntries(storage, IMAGE_PREFIX, keys, entry);
  } catch { /* De afbeelding blijft in het paginageheugen beschikbaar. */ }
  return entry.image;
}
export function quickReadContent(profile) {
  const extract = editorialExcerpt(profile.extract);
  // Verdeel op echte zinnen, zodat initialen zoals Ursula K. Le Guin heel blijven.
  const sentences = editorialSentences(extract);
  const paragraphs = [];
  const perParagraph = Math.max(1, Math.ceil(sentences.length / 3));
  for (let at = 0; at < sentences.length; at += perParagraph) {
    const paragraph = sentences.slice(at, at + perParagraph).join(' ');
    paragraphs.push(paragraph);
  }
  const description = cleanWikiText(profile.description);
  let heading = 'Inside ' + profile.title;
  if (description) {
    heading = description[0].toUpperCase() + description.slice(1);
  }
  return { introduction: description || sentences[0] || 'A closer look at ' + profile.title + '.',
    heading,
    paragraphs, takeaway: topicOneLiner(profile.title, profile.category, { profile }),
    readTime: Math.max(1, Math.ceil(extract.split(/\s+/).length / 200)) + ' MIN READ' };
}
export async function getTopicProfile(topic, category, options = {}) {
  let fetcher = options.fetcher;
  if (fetcher === undefined) {
    fetcher = globalThis.fetch;
  }
  let storage = options.storage;
  // De optionele parameters zijn er voor offline tests; de website gebruikt gewoon fetch.
  storage = optionalStorage(storage);
  const key = normalizeTopic(topic) + ':' + (category || '');
  const cacheKey = CONTENT_PREFIX + key;
  try {
    const cached = JSON.parse(storage?.getItem(cacheKey));
    if (cached?.expires > Date.now() && cached.profile) {
      const profile = cached.profile;
      const validText = safeWikiUrl(profile.sourceUrl)
        && typeof profile.extract === 'string' && profile.extract.length <= 6000
        && typeof profile.title === 'string' && profile.title.trim().length > 0 && profile.title.length <= 200;
      const validCategory = (profile.category === null || profile.category === undefined)
        || (typeof profile.category === 'string' && CATEGORIES.includes(profile.category));
      let validAliases = Array.isArray(profile.aliases) && profile.aliases.length <= 3;
      if (validAliases) {
        for (const alias of profile.aliases) {
          if (typeof alias !== 'string' || alias.trim() === '' || alias.length > 200) {
            validAliases = false;
            break;
          }
        }
      }
      const currentImageMetadata = profile.image || cached.imageMetadataVersion === IMAGE_METADATA_VERSION;
      let validPhoto = true;
      if (profile.image) {
        validPhoto = safeWikiUrl(profile.image.url, true) && safeWikiUrl(profile.image.sourceUrl);
        if (profile.image.licenseUrl) {
          validPhoto = validPhoto && /^https:\/\/creativecommons.org\/(?:licenses|publicdomain)\//.test(profile.image.licenseUrl);
        }
      }
      if (validText && validCategory && validAliases && currentImageMetadata && validPhoto) {
        return profile;
      }
    }
  } catch { /* Openbare informatie werkt ook zonder browseropslag. */ }
  if (pending.has(key)) {
    return pending.get(key);
  }
  const task = loadAndCacheProfile(topic, category, fetcher, storage, cacheKey);
  pending.set(key, task);
  // Onthoud ook een ontbrekend antwoord, zodat deze pagina niet blijft proberen.
  return task;
}

async function loadAndCacheProfile(topic, category, fetcher, storage, cacheKey) {
  const controller = new AbortController();
  const timeout = setTimeout(function cancelSlowProfile() {
    controller.abort();
  }, 12000);
  try {
    const profile = await loadWikipediaProfile(topic, category, fetcher, controller.signal);
    if (!profile) {
      return null;
    }
    try {
      const cached = { expires: Date.now() + 7 * 86400000, imageMetadataVersion: IMAGE_METADATA_VERSION, profile };
      const writeKeys = [cacheKey];
      if (profile.category) {
        const categoryKey = CONTENT_PREFIX + normalizeTopic(topic) + ':' + profile.category;
        if (writeKeys.includes(categoryKey) === false) {
          writeKeys.push(categoryKey);
        }
      }
      saveCacheEntries(storage, CONTENT_PREFIX, writeKeys, cached);
    } catch { /* De brontekst blijft in het paginageheugen beschikbaar. */ }
    return profile;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
