import { topicKey } from './thread-topics.mjs';

export function editorialSentences(value) {
  // Bescherm initialen: de punt in bijvoorbeeld K. betekent niet dat de zin stopt.
  const protectedText = String(value || '').replace(/\b(\p{Lu})\.(?=\s+\p{Lu})/gu, '$1\uE000');
  let parts = [];
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
    for (const item of segmenter.segment(protectedText)) {
      parts.push(item.segment);
    }
  } else {
    // Een afsluitend aanhalingsteken hoort bij de zin, niet bij een nieuwe zin.
    parts = protectedText.match(/[^.!?]+[.!?]+[”’'"]*|[^.!?]+$/g) || [];
  }
  const sentences = [];
  for (const part of parts) {
    const sentence = part.replaceAll('\uE000', '.').trim();
    if (sentence) {
      sentences.push(sentence);
    }
  }
  return sentences;
}

export function validOneLiner(value) {
  if (typeof value !== 'string' || value.length > 280) {
    return false;
  }
  if (/[\u0000-\u001f\u007f<>]/.test(value)) {
    return false;
  }
  const text = value.trim().replace(/\s+/g, ' ');
  const words = text.split(/\s+/).length;
  if (words < 8 || words > 24) {
    return false;
  }
  if (/[.!?][”’'"]?$/.test(text) === false) {
    return false;
  }
  if (/explore this|discover this|follow this connection|cultural topic|collaborated .*numerous|influenced .*visual style/i.test(text)) {
    return false;
  }
  const genericBiography = /\b(?:is|was) an? (?:[\p{L}-]+ ){0,4}(?:artist|author|writer|musician|photographer|designer|director|filmmaker|composer|rapper|singer|songwriter)\.$/iu.test(text);
  if (genericBiography) {
    return false;
  }
  return editorialSentences(text).length === 1;
}
export function editorialLine(value) {
  if (validOneLiner(value) === false) {
    return null;
  }
  return value.trim().replace(/\s+/g, ' ');
}
// Vaste redactionele zinnen uit de projectbrief, zonder nieuwe feiten toe te voegen.
const TOPIC_LINES = {
  'Frank Ocean': 'Frank Ocean turns vulnerability into a world of his own.',
  'Tim Burton': 'Tim Burton makes the strange feel strangely familiar.',
  'Mark Ronson': "Mark Ronson brings yesterday’s sounds into tomorrow’s hits.",
  'Ursula K. Le Guin': 'Ursula K. Le Guin imagined other worlds to question our own.'
};
export function curatedTopicLine(topic) {
  const key = topicKey(topic);
  for (const name of Object.keys(TOPIC_LINES)) {
    if (topicKey(name) === key) {
      return TOPIC_LINES[name];
    }
  }
  return null;
}
export function relationshipLine(explanation, generated, fromTopic, toTopic) {
  const text = String(explanation || '').replace(/\s+/g, ' ').trim();
  const generatedLine = editorialLine(generated);
  if (generatedLine) {
    return generatedLine;
  }
  const pair = [topicKey(fromTopic), topicKey(toTopic)];
  // Maak een ontkende relatie niet alsnog positief met de vaste redactionele zin.
  const hasNegation = /\b(?:not|never|no|without|refused|declined|cannot)\b|n['’]t\b/i.test(text);
  const knownPair = pair.includes(topicKey('Tim Burton')) && pair.includes(topicKey('Danny Elfman'));
  const namesBothPeople = /elfman/i.test(text) && /burton/i.test(text);
  const describesMusic = /scor|compos|music/i.test(text);
  const namesKnownFilm = /batman|edward scissorhands|beetlejuice|pee-wee|sleepy hollow/i.test(text);
  if (knownPair && namesBothPeople && describesMusic && namesKnownFilm && hasNegation === false) {
    return 'Danny Elfman gives Tim Burton’s strange worlds a musical heartbeat.';
  }
  const sentences = editorialSentences(text);
  for (const sentence of sentences) {
    const line = editorialLine(sentence);
    if (line) {
      return line;
    }
  }
  return null;
}
