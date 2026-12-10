import { normalizeTopic, topicKey } from './thread-topics.mjs';
import { designArtwork } from './thread-design.mjs';
import { curatedTopicLine, editorialLine, editorialSentences } from './thread-editorial.mjs';

const WIKI = 'https://en.wikipedia.org/w/api.php';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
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
export function imagePresentation(topic, category, { image, profile, storage } = {}) {
  if (!profile && image && !image.local) {
    try {
      const cacheKey = CONTENT_PREFIX + normalizeTopic(topic) + ':' + (category || '');
      const stored = JSON.parse(optionalStorage(storage)?.getItem(cacheKey));
      if (stored?.profile?.image?.url === image.url) profile = stored.profile;
    } catch { /* Zonder extra cachegegevens gebruiken we de gewone uitsnede. */ }
  }
  const key = topicKey(profile?.title || image?.subject || topic);
  const local = designArtwork(topic, category);
  let person = PEOPLE.some(name => topicKey(name) === key);
  const knownWork = WORKS.some(name => topicKey(name) === key);
  if (!person && !knownWork) {
    const describesPerson = /\b(?:singer|songwriter|record producer|film director|filmmaker|author|writer|novelist|poet|photographer|fashion designer|visual artist|painter|sculptor|composer|rapper|musician|actor|actress)\b/i.test(profile?.description || '');
    person = image?.subjectType === 'portrait' || Boolean(local?.label) || describesPerson;
  }
  if (!person) {
    return { kind: 'work', fit: 'contain', position: '50% 50%' };
  }
  const override = PORTRAIT_OVERRIDES[key];
  return { kind: 'portrait', fit: override?.fit || 'cover', position: override?.position || '50% 20%' };
}
function framedImage(topic, category, image, options = {}) {
  if (!image) return null;
  const framing = imagePresentation(topic, category, { ...options, image });
  return { ...image, framing };
}
export function topicOneLiner(topic, category, { profile, generated } = {}) {
  const curated = curatedTopicLine(topic);
  if (curated) return curated;
  const local = designArtwork(topic, category);
  const localLine = editorialLine(local?.takeaway);
  if (localLine) return localLine;
  const generatedLine = editorialLine(generated);
  if (generatedLine) return generatedLine;
  // Kies alleen een bestaande bronzin; verzin geen slogan bij ontbrekende informatie.
  const source = profile?.extract || '';
  const sentences = editorialSentences(source);
  for (const sentence of sentences) {
    if (!/\b(?:explor|imagin|blend|challeng|transform|redefin|combin|experiment|creat)\w*/i.test(sentence)) continue;
    const line = editorialLine(sentence);
    if (line) return line;
  }
  return null;
}
export function topicEvidence(topic, category, { storage } = {}) {
  const local = designArtwork(topic, category);
  if (local?.paragraphs) return [local.description, ...local.paragraphs].join(' ').slice(0, 3000);
  try {
    const cached = JSON.parse(optionalStorage(storage)?.getItem(CONTENT_PREFIX + normalizeTopic(topic) + ':' + (category || '')));
    if (cached?.expires > Date.now() && safeWikiUrl(cached.profile?.sourceUrl)
      && typeof cached.profile.extract === 'string') return cached.profile.extract.slice(0, 3000);
  } catch { /* No evidence is better than invented context. */ }
  return '';
}
export const CONNECTION_ARROWS = {
  Music: 'assets/quick-photo-arrow.svg', Film: 'assets/quick-film-arrow.svg',
  Books: 'assets/quick-books-arrow.svg', Art: 'assets/figma/2328-5585-imgArrowRight2.svg',
  Photography: 'assets/quick-photo-arrow.svg', Fashion: 'assets/figma/2328-5364-imgArrowRight.svg'
};
function optionalStorage(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage; } catch { return undefined; }
}
function saveCacheEntries(storage, prefix, writeKeys, entry) {
  if (!storage) return;
  // Ruim alleen onze eigen cache op. De route en andere browsergegevens blijven staan.
  const oldKeys = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key?.startsWith(prefix)) oldKeys.push(key);
  }
  let total = oldKeys.length;
  for (const key of writeKeys) {
    if (!oldKeys.includes(key)) total++;
  }
  for (const key of oldKeys) {
    if (total <= 80) break;
    if (!writeKeys.includes(key)) {
      storage.removeItem(key);
      total--;
    }
  }
  const text = JSON.stringify(entry);
  for (const key of writeKeys) storage.setItem(key, text);
}
function validImage(image) {
  return image && safeWikiUrl(image.url, true) && safeWikiUrl(image.sourceUrl)
    && typeof image.artist === 'string' && typeof image.license === 'string'
    && (!image.licenseUrl || /^https:\/\/creativecommons.org\/(?:licenses|publicdomain)\//.test(image.licenseUrl));
}
// Elk scherm gebruikt dezelfde lokale Quick Read-foto om wisselende beelden te voorkomen.
export function topicImage(topic, category, { storage } = {}) {
  const local = designArtwork(topic, category);
  if (local?.photo) return framedImage(topic, category, { url: local.photo, local: true, subject: local.name }, { storage });
  const key = topicKey(topic) + ':' + (category || '');
  const memory = resolvedImages.get(key);
  if (memory?.expires > Date.now()) return framedImage(topic, category, memory.image, { storage });
  try {
    const cached = JSON.parse(optionalStorage(storage)?.getItem(IMAGE_PREFIX + key));
    if (cached?.expires > Date.now() && validImage(cached.image)) {
      resolvedImages.set(key, cached);
      return framedImage(topic, category, cached.image, { storage });
    }
  } catch { /* Missing or denied cache falls through to the factual source. */ }
  return null;
}
export async function resolveTopicImage(topic, category, { profile, storage, fetcher } = {}) {
  // Bewaar foto én bronvermelding onder de onderwerpnaam en bekende aliassen.
  const cached = topicImage(topic, category, { storage });
  if (cached) return cached;
  const factual = profile || await getTopicProfile(topic, category, { storage, fetcher });
  if (!validImage(factual?.image)) return null;
  const framing = imagePresentation(topic, category, { image: factual.image, profile: factual });
  const entry = { expires: Date.now() + 7 * 86400000,
    image: { ...factual.image, subject: factual.title, subjectType: framing.kind, framing } };
  const aliases = [...new Set([topic, factual.title, ...(factual.aliases || [])])].filter(name => typeof name === 'string');
  const keySet = new Set();
  for (const alias of aliases) {
    // Alleen de exacte brontitel mag ook zonder categorie worden hergebruikt.
    const categories = new Set([category || '', factual.category || '']);
    if (normalizeTopic(alias) === normalizeTopic(factual.title)) categories.add('');
    for (const kind of categories) {
      keySet.add(IMAGE_PREFIX + topicKey(alias) + ':' + kind);
    }
  }
  const keys = [...keySet];
  for (const key of keys) resolvedImages.set(key.slice(IMAGE_PREFIX.length), entry);
  try {
    storage = optionalStorage(storage);
    saveCacheEntries(storage, IMAGE_PREFIX, keys, entry);
  } catch { /* The in-memory result remains reusable. */ }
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
  const description = clean(profile.description);
  return { introduction: description || sentences[0] || 'A closer look at ' + profile.title + '.',
    heading: description ? description[0].toUpperCase() + description.slice(1) : 'Inside ' + profile.title,
    paragraphs, takeaway: topicOneLiner(profile.title, profile.category, { profile }),
    readTime: Math.max(1, Math.ceil(extract.split(/\s+/).length / 200)) + ' MIN READ' };
}
const suffixes = { Music: ['musician', 'singer', 'album', 'song'], Film: ['film', 'director'],
  Books: ['novel', 'writer', 'book'], Art: ['artist', 'painting', 'sculpture'],
  Photography: ['photographer', 'photograph'], Fashion: ['fashion designer', 'designer'] };
const clues = { Music: /music|singer|song|album|composer|rapper|band/i, Film: /film|cinema|director|actor|animation/i,
  Books: /writ|novel|book|poet|literature|essay/i, Art: /art|paint|sculpt|installation|drawing/i,
  Photography: /photograph|visual artist/i, Fashion: /fashion|designer|couture|clothing/i };
function categoryFromText(text) {
  // Fotografie gaat voor: een fotograaf kan ook als visual artist beschreven zijn.
  if (/photograph/i.test(text)) return 'Photography';
  for (const category of Object.keys(clues)) {
    if (clues[category].test(text)) return category;
  }
  return null;
}
function clean(value) {
  let text = String(value || '');
  text = text.replace(/<[^>]*>/g, '');
  text = text.replace(/&amp;/g, '&');
  text = text.replace(/&quot;/g, '"');
  text = text.replace(/&#39;/g, "'");
  return text.replace(/\s+/g, ' ').trim();
}
export function safeWikiUrl(value, image = false) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    if (image) {
      return ['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname);
    }
    return ['en.wikipedia.org', 'commons.wikimedia.org'].includes(url.hostname);
  } catch { return false; }
}
export function editorialExcerpt(extract) {
  // Bewaar volledige bronzinnen; vul ontbrekende feiten niet zelf aan.
  const text = clean(extract);
  const sentences = editorialSentences(text);
  const kept = [];
  let wordCount = 0;
  for (const sentence of sentences) {
    const sentenceWords = sentence.split(/\s+/).length;
    if (wordCount + sentenceWords > 200) break;
    kept.push(sentence);
    wordCount += sentenceWords;
  }
  if (kept.length) return kept.join(' ');
  return text.split(/\s+/).slice(0, 200).join(' ');
}
async function api(endpoint, params, fetcher, signal) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...params });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    let requestSignal = controller.signal;
    if (signal) requestSignal = AbortSignal.any([controller.signal, signal]);
    const response = await fetcher(url.href, {
      signal: requestSignal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    });
    if (!response.ok) throw new Error('Public source unavailable');
    return await response.json();
  } finally { clearTimeout(timer); }
}
export function choosePage(data, topic, category) {
  const pages = data?.query?.pages || [];
  const key = normalizeTopic(topic);
  for (const page of pages) {
    if (page.missing || page.pageprops?.disambiguation !== undefined || !page.extract || !safeWikiUrl(page.fullurl)) continue;
    const title = normalizeTopic(page.title);
    const redirected = (data.query.redirects || []).some(r => normalizeTopic(r.from) === key && normalizeTopic(r.to) === title);
    const exact = title === key || redirected;
    const qualified = (suffixes[category] || []).some(suffix => title === normalizeTopic(topic + ' ' + suffix));
    if (!exact && !qualified) continue;
    const context = page.extract + ' ' + (page.description || '');
    if (category) {
      if (clues[category]?.test(context)) return page;
    } else if (Object.values(clues).some(pattern => pattern.test(context))) {
      return page;
    }
  }
  return null;
}
export function commonsImage(data) {
  const page = data?.query?.pages?.[0];
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata;
  const license = clean(meta?.LicenseShortName?.value);
  const rawLicenseUrl = String(meta?.LicenseUrl?.value || '');
  let licenseUrl = '';
  if (rawLicenseUrl) {
    try {
      const licenseLink = new URL(rawLicenseUrl);
      if (!['http:', 'https:'].includes(licenseLink.protocol) || licenseLink.hostname !== 'creativecommons.org'
        || licenseLink.username || licenseLink.password || licenseLink.port
        || !/^\/(?:licenses|publicdomain)\//.test(licenseLink.pathname)) return null;
      // Commons still supplies some CC0 links as HTTP; use the same license over HTTPS.
      licenseLink.protocol = 'https:';
      licenseUrl = licenseLink.href;
    } catch { return null; }
  }
  if (!info || !meta || !/^(?:CC BY(?:-SA)? (?:[1-4]\.0|2\.5)|CC0(?: 1\.0)?|Public domain)$/i.test(license)
    || !safeWikiUrl(info.thumburl || info.url, true) || !safeWikiUrl(info.descriptionurl)
    || !/^image\/(?:jpeg|png|webp)$/.test(info.mime || '') || meta.NonFree?.value === 'true') return null;
  if (licenseUrl && !/^https:\/\/creativecommons.org\/(?:licenses|publicdomain)\//.test(licenseUrl)) return null;
  return { url: info.thumburl || info.url, sourceUrl: info.descriptionurl,
    artist: clean(meta.Artist?.value) || 'Wikimedia Commons contributors', license, licenseUrl,
    credit: clean(meta.Credit?.value), title: clean(page.title).replace(/^File:/, '') };
}
async function lookup(topic, category, fetcher, signal) {
  // Controleer de identiteit: het eerste zoekresultaat kan een ander onderwerp zijn.
  const titles = [topic, ...(suffixes[category] || []).map(suffix => `${topic} (${suffix})`)];
  const properties = { redirects: '1', prop: 'extracts|pageimages|pageprops|info|description',
    exintro: '1', explaintext: '1', exchars: '1200', piprop: 'name', pilicense: 'free', inprop: 'url' };
  const data = await api(WIKI, { titles: titles.join('|'), ...properties }, fetcher, signal);
  let page = choosePage(data, topic, category);
  if (!page) {
    // Search resolves capitalization and diacritics; acceptance still requires identity + category.
    const search = await api(WIKI, { list: 'search', srsearch: topic + (category ? ' ' + category : ''), srlimit: '5' }, fetcher, signal);
    const candidates = (search.query?.search || []).map(item => item.title).filter(title => typeof title === 'string').slice(0, 5);
    if (candidates.length) {
      const candidatePages = await api(WIKI, { titles: candidates.join('|'), ...properties }, fetcher, signal);
      page = choosePage(candidatePages, topic, category);
    }
  }
  if (!page) return null;
  let extract = editorialExcerpt(page.extract);
  if (extract.split(/\s+/).length < 120) {
    try {
      const fuller = await api(WIKI, { titles: page.title, prop: 'extracts', explaintext: '1', exchars: '1200' }, fetcher, signal);
      const fullText = fuller?.query?.pages?.find(item => item.title === page.title)?.extract;
      if (fullText) extract = editorialExcerpt(fullText.replace(/={2,}[^=\n]+={2,}/g, ''));
    } catch { /* Keep the shorter, accurate introduction. */ }
  }
  let image = null;
  if (page.pageimage) {
    try {
      const imageData = await api(COMMONS, { titles: 'File:' + page.pageimage, prop: 'imageinfo',
        iiprop: 'url|mime|extmetadata', iiurlwidth: '900' }, fetcher, signal);
      image = commonsImage(imageData);
    } catch { /* Factual text is still useful if Commons cannot be reached. */ }
  }
  // Een expliciete bronbeschrijving gaat voor een losse vermelding in het artikel.
  const inferred = categoryFromText(page.description || '') || categoryFromText(page.extract);
  return { title: page.title, aliases: [topic, page.title], category: category || inferred, extract,
    description: clean(page.description), sourceUrl: page.fullurl, image };
}
export async function getTopicProfile(topic, category, { fetcher = globalThis.fetch, storage } = {}) {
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
      const validCategory = profile.category == null
        || (typeof profile.category === 'string' && Object.hasOwn(clues, profile.category));
      let validAliases = Array.isArray(profile.aliases) && profile.aliases.length <= 3;
      if (validAliases) {
        for (const alias of profile.aliases) {
          if (typeof alias !== 'string' || !alias.trim() || alias.length > 200) {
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
      if (validText && validCategory && validAliases && currentImageMetadata && validPhoto) return profile;
    }
  } catch { /* Storage is optional. */ }
  if (pending.has(key)) return pending.get(key);
  const task = loadAndCacheProfile(topic, category, fetcher, storage, cacheKey);
  pending.set(key, task);
  // Onthoud ook een ontbrekend antwoord, zodat deze pagina niet blijft proberen.
  return task;
}

async function loadAndCacheProfile(topic, category, fetcher, storage, cacheKey) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const profile = await lookup(topic, category, fetcher, controller.signal);
    if (!profile) return null;
    try {
      const cached = { expires: Date.now() + 7 * 86400000, imageMetadataVersion: IMAGE_METADATA_VERSION, profile };
      const writeKeys = [cacheKey];
      if (profile.category) {
        const categoryKey = CONTENT_PREFIX + normalizeTopic(topic) + ':' + profile.category;
        if (!writeKeys.includes(categoryKey)) writeKeys.push(categoryKey);
      }
      saveCacheEntries(storage, CONTENT_PREFIX, writeKeys, cached);
    } catch { /* Content remains available in memory. */ }
    return profile;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
