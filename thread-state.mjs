import { topicKey, visitedTopics } from './thread-topics.mjs';
import { validOneLiner } from './thread-editorial.mjs';
export const STATE_KEY = 'threadState';
export const CATEGORIES = ['Music', 'Film', 'Books', 'Art', 'Photography', 'Fashion'];
export const SURPRISE_TOPICS = [
  'Frank Ocean', 'David Bowie', 'Björk', 'FKA twigs',
  'Moonlight', 'Spirited Away', 'Paris, Texas', 'Do the Right Thing',
  'James Baldwin', 'Toni Morrison', 'Ursula K. Le Guin', 'Patti Smith',
  'Jean-Michel Basquiat', 'Yayoi Kusama', 'Kara Walker', 'Keith Haring',
  'Wolfgang Tillmans', 'Vivian Maier', 'Gordon Parks', 'Cindy Sherman',
  'Vivienne Westwood', 'Rei Kawakubo', 'Alexander McQueen', 'Iris van Herpen'
];
// De lijst hierboven bevat steeds vier onderwerpen per categorie.
export const SURPRISE_CATEGORIES = {};
for (let index = 0; index < SURPRISE_TOPICS.length; index++) {
  const categoryIndex = Math.floor(index / 4);
  SURPRISE_CATEGORIES[SURPRISE_TOPICS[index]] = CATEGORIES[categoryIndex];
}

export function validTopic(topic, limit = 160) {
  if (typeof topic !== 'string') return false;
  if (!topic.trim() || topic.length > limit) return false;
  if (/[\u0000-\u001f\u007f]/.test(topic)) return false;
  return true;
}

export function validConnection(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  if (item.oneLiner != null && !validOneLiner(item.oneLiner)) return false;
  if (item.topicOneLiner != null && !validOneLiner(item.topicOneLiner)) return false;
  if (!CATEGORIES.includes(item.category)) return false;
  if (!['low', 'medium', 'high'].includes(item.confidence)) return false;
  // AI-uitvoer mag nooit doen alsof de feiten of bronnen al gecontroleerd zijn.
  if (item.verified !== false || item.sourceVerified !== false) return false;
  if (!validTopic(item.topicName, 200)) return false;
  if (!validTopic(item.explanation, 700)) return false;
  if (item.sourceUrl == null || item.sourceUrl === '') return true;
  if (!validTopic(item.sourceUrl, 2000)) return false;
  try {
    const url = new URL(item.sourceUrl);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

export function validResults(data) {
  if (!data || data.verified !== false) return false;
  if (!Array.isArray(data.connections) || data.connections.length > 3) return false;
  if (data.topicOneLiner != null && !validOneLiner(data.topicOneLiner)) return false;
  for (const connection of data.connections) {
    if (!validConnection(connection)) return false;
  }
  return true;
}

function validStep(step) {
  // Elke stap moet bruikbaar zijn voordat we de hele route terugzetten.
  if (!step || typeof step !== 'object' || Array.isArray(step)) return false;
  if (!validTopic(step.topic, 200)) return false;
  if (step.oneLiner != null && !validOneLiner(step.oneLiner)) return false;
  if (step.aliases !== undefined) {
    if (!Array.isArray(step.aliases) || step.aliases.length > 3) return false;
    if (!step.aliases.every(name => validTopic(name, 200))) return false;
  }
  if (step.category != null && !CATEGORIES.includes(step.category)) return false;
  if (step.results !== null && !validResults({ verified: false, connections: step.results })) return false;
  if (step.via !== null && !validConnection(step.via)) return false;
  return true;
}

export function loadState(storage) {
  // Opgeslagen tekst kan oud, beschadigd of aangepast zijn: controleer hem vóór gebruik.
  try {
    const state = JSON.parse(storage.getItem(STATE_KEY));
    if (!state || state.version !== 1) return null;
    if (typeof state.id !== 'string' || !/^[a-z0-9-]+$/.test(state.id)) return null;
    if (!Array.isArray(state.steps)) return null;
    if (state.steps.length === 0 || state.steps.length > 200) return null;
    if (!state.steps.every(validStep)) return null;
    return state;
  } catch { return null; }
}

export function newThread(topic, id) {
  if (!validTopic(topic)) throw new Error('Enter one cultural topic between 1 and 160 characters, without control characters.');
  // Eén stap per onderwerp. null betekent: verbindingen zijn nog niet opgevraagd.
  const firstStep = { topic: topic.trim(), category: null, via: null, results: null };
  return { version: 1, id, steps: [firstStep] };
}

export function continueThread(state, index, connection) {
  if (!Number.isInteger(index) || index < 0 || !validConnection(connection)) {
    throw new Error('Choose a connection from this step.');
  }
  const results = state.steps[index]?.results;
  let savedConnection = false;
  if (Array.isArray(results)) {
    // Vergelijk alle opgeslagen gegevens, zodat een aangepaste kaart niet wordt geaccepteerd.
    const selected = JSON.stringify(connection);
    for (const item of results) {
      if (JSON.stringify(item) === selected) {
        savedConnection = true;
        break;
      }
    }
  }
  if (!savedConnection) throw new Error('Choose a connection from this step.');
  const connectionKey = topicKey(connection.topicName);
  for (const topic of visitedTopics(state)) {
    if (topicKey(topic) === connectionKey) {
      throw new Error('You have already visited this topic. Choose a new connection to keep exploring.');
    }
  }
  // De volgende AI-aanvraag accepteert maximaal 160 tekens; kap een naam nooit stil af.
  if (!validTopic(connection.topicName.trim())) {
    throw new Error('This connection name is too long to continue. Start a new thread with a shorter title.');
  }
  if (index >= 199) {
    throw new Error('This thread has reached 200 steps. Start a new thread to keep exploring.');
  }
  // Verdergaan vanuit een oudere stap maakt vanaf die plek een nieuwe tak.
  // We maken een kopie: de huidige opgeslagen route verandert pas bij het opslaan.
  const steps = state.steps.slice(0, index + 1);
  const nextStep = {
    topic: connection.topicName.trim(), category: connection.category, via: connection, results: null
  };
  if (validOneLiner(connection.topicOneLiner)) nextStep.oneLiner = connection.topicOneLiner;
  steps.push(nextStep);
  return { ...state, steps };
}

export function stepUrl(page, state, index) {
  // De URL onthoudt welke thread en stap bij deze pagina horen, ook bij Terug.
  return `${page}?thread=${encodeURIComponent(state.id)}&step=${index}`;
}

export function requestedStep(state, search) {
  if (!state) return -1;
  const params = new URLSearchParams(search);
  if (params.has('thread') && params.get('thread') !== state.id) return -1;
  if (!params.has('step')) return state.steps.length - 1;
  const raw = params.get('step');
  if (!/^\d+$/.test(raw)) return -1;
  const index = Number(raw);
  if (index < 0 || index >= state.steps.length) return -1;
  return index;
}

export function surpriseTopic(current, random = Math.random) {
  // De random-parameter maakt deze keuze ook voorspelbaar te testen, zonder echte API.
  const choices = SURPRISE_TOPICS.filter((topic) => topic !== current);
  return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
}
