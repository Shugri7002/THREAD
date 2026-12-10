import { normalizeTopic } from './thread-topics.mjs';
import { editorialSentences } from './thread-editorial.mjs';

const WIKI = 'https://en.wikipedia.org/w/api.php';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const suffixes = { Music: ['musician', 'singer', 'album', 'song'], Film: ['film', 'director'],
  Books: ['novel', 'writer', 'book'], Art: ['artist', 'painting', 'sculpture'],
  Photography: ['photographer', 'photograph'], Fashion: ['fashion designer', 'designer'] };
const clues = { Music: /music|singer|song|album|composer|rapper|band/i, Film: /film|cinema|director|actor|animation/i,
  Books: /writ|novel|book|poet|literature|essay/i, Art: /art|paint|sculpt|installation|drawing/i,
  Photography: /photograph|visual artist/i, Fashion: /fashion|designer|couture|clothing/i };
function categoryFromText(text) {
  // Fotografie gaat voor: een fotograaf kan ook als visual artist beschreven zijn.
  if (/photograph/i.test(text)) {
    return 'Photography';
  }
  for (const category of Object.keys(clues)) {
    if (clues[category].test(text)) {
      return category;
    }
  }
  return null;
}
export function cleanWikiText(value) {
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
    if (url.protocol !== 'https:' || url.username || url.password) {
      return false;
    }
    if (image) {
      return ['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(url.hostname);
    }
    return ['en.wikipedia.org', 'commons.wikimedia.org'].includes(url.hostname);
  } catch {
    return false;
  }
}
export function editorialExcerpt(extract) {
  // Bewaar volledige bronzinnen; vul ontbrekende feiten niet zelf aan.
  const text = cleanWikiText(extract);
  const sentences = editorialSentences(text);
  const kept = [];
  let wordCount = 0;
  for (const sentence of sentences) {
    const sentenceWords = sentence.split(/\s+/).length;
    if (wordCount + sentenceWords > 200) {
      break;
    }
    kept.push(sentence);
    wordCount += sentenceWords;
  }
  if (kept.length) {
    return kept.join(' ');
  }
  return text.split(/\s+/).slice(0, 200).join(' ');
}
async function requestPublicSource(endpoint, parameters, fetcher, signal) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...parameters });
  const controller = new AbortController();
  const timer = setTimeout(function cancelSlowSource() {
    controller.abort();
  }, 8000);
  try {
    let requestSignal = controller.signal;
    if (signal) {
      requestSignal = AbortSignal.any([controller.signal, signal]);
    }
    const response = await fetcher(url.href, {
      signal: requestSignal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer'
    });
    if (!response.ok) {
      throw new Error('Public source unavailable');
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
// Controleer naam en categorie; het eerste zoekresultaat is niet altijd juist.
export function choosePage(data, topic, category) {
  const pages = data?.query?.pages || [];
  const requestedName = normalizeTopic(topic);
  for (const page of pages) {
    if (page.missing || page.pageprops?.disambiguation !== undefined || !page.extract || safeWikiUrl(page.fullurl) === false) {
      continue;
    }
    const pageName = normalizeTopic(page.title);
    let matchingName = pageName === requestedName;
    for (const redirect of data.query.redirects || []) {
      if (normalizeTopic(redirect.from) === requestedName && normalizeTopic(redirect.to) === pageName) {
        matchingName = true;
      }
    }
    for (const suffix of suffixes[category] || []) {
      if (pageName === normalizeTopic(topic + ' ' + suffix)) {
        matchingName = true;
      }
    }
    if (matchingName === false) {
      continue;
    }
    const context = page.extract + ' ' + (page.description || '');
    if (category) {
      if (clues[category]?.test(context)) {
        return page;
      }
      continue;
    }
    for (const categoryPattern of Object.values(clues)) {
      if (categoryPattern.test(context)) {
        return page;
      }
    }
  }
  return null;
}
export function commonsImage(data) {
  const page = data?.query?.pages?.[0];
  const imageInformation = page?.imageinfo?.[0];
  const imageMetadata = imageInformation?.extmetadata;
  const license = cleanWikiText(imageMetadata?.LicenseShortName?.value);
  const rawLicenseUrl = String(imageMetadata?.LicenseUrl?.value || '');
  let licenseUrl = '';
  if (rawLicenseUrl) {
    try {
      const licenseLink = new URL(rawLicenseUrl);
      if (['http:', 'https:'].includes(licenseLink.protocol) === false || licenseLink.hostname !== 'creativecommons.org'
        || licenseLink.username || licenseLink.password || licenseLink.port
        || /^\/(?:licenses|publicdomain)\//.test(licenseLink.pathname) === false) {
          return null;
        }
      // Gebruik dezelfde Creative Commons-licentie via HTTPS.
      licenseLink.protocol = 'https:';
      licenseUrl = licenseLink.href;
    } catch {
      return null;
    }
  }
  if (!imageInformation || !imageMetadata || /^(?:CC BY(?:-SA)? (?:[1-4]\.0|2\.5)|CC0(?: 1\.0)?|Public domain)$/i.test(license) === false
    || safeWikiUrl(imageInformation.thumburl || imageInformation.url, true) === false || safeWikiUrl(imageInformation.descriptionurl) === false
    || /^image\/(?:jpeg|png|webp)$/.test(imageInformation.mime || '') === false || imageMetadata.NonFree?.value === 'true') {
      return null;
    }
  if (licenseUrl && /^https:\/\/creativecommons.org\/(?:licenses|publicdomain)\//.test(licenseUrl) === false) {
    return null;
  }
  return { url: imageInformation.thumburl || imageInformation.url, sourceUrl: imageInformation.descriptionurl,
    artist: cleanWikiText(imageMetadata.Artist?.value) || 'Wikimedia Commons contributors', license, licenseUrl,
    credit: cleanWikiText(imageMetadata.Credit?.value), title: cleanWikiText(page.title).replace(/^File:/, '') };
}
export async function loadWikipediaProfile(topic, category, fetcher, signal) {
  // Controleer de identiteit: het eerste zoekresultaat kan een ander onderwerp zijn.
  const titles = [topic];
  for (const suffix of suffixes[category] || []) {
    titles.push(topic + ' (' + suffix + ')');
  }
  const properties = { redirects: '1', prop: 'extracts|pageimages|pageprops|info|description',
    exintro: '1', explaintext: '1', exchars: '1200', piprop: 'name', pilicense: 'free', inprop: 'url' };
  const data = await requestPublicSource(WIKI, { titles: titles.join('|'), ...properties }, fetcher, signal);
  let page = choosePage(data, topic, category);
  if (!page) {
    // Zoeken helpt bij hoofdletters en accenten; de naam en categorie moeten nog steeds kloppen.
    let searchText = topic;
    if (category) {
      searchText += ' ' + category;
    }
    const search = await requestPublicSource(WIKI, { list: 'search', srsearch: searchText, srlimit: '5' }, fetcher, signal);
    const candidates = [];
    for (const result of search.query?.search || []) {
      if (typeof result.title === 'string') {
        candidates.push(result.title);
      }
      if (candidates.length === 5) {
        break;
      }
    }
    if (candidates.length) {
      const candidatePages = await requestPublicSource(WIKI, { titles: candidates.join('|'), ...properties }, fetcher, signal);
      page = choosePage(candidatePages, topic, category);
    }
  }
  if (!page) {
    return null;
  }
  let extract = editorialExcerpt(page.extract);
  if (extract.split(/\s+/).length < 120) {
    try {
      const fuller = await requestPublicSource(WIKI, { titles: page.title, prop: 'extracts', explaintext: '1', exchars: '1200' }, fetcher, signal);
      let fullText;
      for (const fullPage of fuller?.query?.pages || []) {
        if (fullPage.title === page.title) {
          fullText = fullPage.extract;
          break;
        }
      }
      if (fullText) {
        extract = editorialExcerpt(fullText.replace(/={2,}[^=\n]+={2,}/g, ''));
      }
    } catch { /* Behoud de kortere brontekst als deze aanvraag mislukt. */ }
  }
  let image = null;
  if (page.pageimage) {
    try {
      const imageData = await requestPublicSource(COMMONS, { titles: 'File:' + page.pageimage, prop: 'imageinfo',
        iiprop: 'url|mime|extmetadata', iiurlwidth: '900' }, fetcher, signal);
      image = commonsImage(imageData);
    } catch { /* De brontekst blijft bruikbaar als de afbeelding ontbreekt. */ }
  }
  // Een expliciete bronbeschrijving gaat voor een losse vermelding in het artikel.
  const inferred = categoryFromText(page.description || '') || categoryFromText(page.extract);
  return { title: page.title, aliases: [topic, page.title], category: category || inferred, extract,
    description: cleanWikiText(page.description), sourceUrl: page.fullurl, image };
}
