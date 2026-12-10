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
let surpriseTopicIndex = 0;
for (const topic of SURPRISE_TOPICS) {
  const categoryIndex = Math.floor(surpriseTopicIndex / 4);
  SURPRISE_CATEGORIES[topic] = CATEGORIES[categoryIndex];
  surpriseTopicIndex += 1;
}

// Weiger lege, te lange of onveilige onderwerpteksten.
export function validTopic(topic, limit = 160) {
  if (typeof topic !== 'string') {
    return false;
  }
  if (topic.trim() === '' || topic.length > limit) {
    return false;
  }
  if (/[\u0000-\u001f\u007f]/.test(topic)) {
    return false;
  }
  return true;
}

// Controleer verbindingen opnieuw voordat ze worden getoond of opgeslagen.
export function validConnection(connection) {
  if (!connection || typeof connection !== 'object' || Array.isArray(connection)) {
    return false;
  }
  if (connection.oneLiner !== null && connection.oneLiner !== undefined && validOneLiner(connection.oneLiner) === false) {
    return false;
  }
  if (connection.topicOneLiner !== null && connection.topicOneLiner !== undefined && validOneLiner(connection.topicOneLiner) === false) {
    return false;
  }
  if (CATEGORIES.includes(connection.category) === false) {
    return false;
  }
  if (['low', 'medium', 'high'].includes(connection.confidence) === false) {
    return false;
  }
  // AI-uitvoer mag nooit doen alsof de feiten of bronnen al gecontroleerd zijn.
  if (connection.verified !== false || connection.sourceVerified !== false) {
    return false;
  }
  if (validTopic(connection.topicName, 200) === false) {
    return false;
  }
  if (validTopic(connection.explanation, 700) === false) {
    return false;
  }
  if (connection.sourceUrl === null || connection.sourceUrl === undefined || connection.sourceUrl === '') {
    return true;
  }
  if (validTopic(connection.sourceUrl, 2000) === false) {
    return false;
  }
  try {
    const sourceUrl = new URL(connection.sourceUrl);
    return ['http:', 'https:'].includes(sourceUrl.protocol) && !sourceUrl.username && !sourceUrl.password;
  } catch {
    return false;
  }
}

export function validResults(data) {
  if (!data || data.verified !== false) {
    return false;
  }
  if (Array.isArray(data.connections) === false || data.connections.length > 3) {
    return false;
  }
  if (data.topicOneLiner !== null && data.topicOneLiner !== undefined && validOneLiner(data.topicOneLiner) === false) {
    return false;
  }
  for (const connection of data.connections) {
    if (validConnection(connection) === false) {
      return false;
    }
  }
  return true;
}

function validStep(step) {
  // Elke stap moet bruikbaar zijn voordat we de hele route terugzetten.
  if (!step || typeof step !== 'object' || Array.isArray(step)) {
    return false;
  }
  if (validTopic(step.topic, 200) === false) {
    return false;
  }
  if (step.oneLiner !== null && step.oneLiner !== undefined && validOneLiner(step.oneLiner) === false) {
    return false;
  }
  if (step.aliases !== undefined) {
    if (Array.isArray(step.aliases) === false || step.aliases.length > 3) {
      return false;
    }
    for (const alternativeName of step.aliases) {
      if (validTopic(alternativeName, 200) === false) {
        return false;
      }
    }
  }
  if (step.category !== null && step.category !== undefined && CATEGORIES.includes(step.category) === false) {
    return false;
  }
  if (step.results !== null && validResults({ verified: false, connections: step.results }) === false) {
    return false;
  }
  if (step.via !== null && validConnection(step.via) === false) {
    return false;
  }
  return true;
}

export function loadState(storage) {
  // Opgeslagen tekst kan oud, beschadigd of aangepast zijn: controleer hem vóór gebruik.
  try {
    const state = JSON.parse(storage.getItem(STATE_KEY));
    if (!state || state.version !== 1) {
      return null;
    }
    if (typeof state.id !== 'string' || /^[a-z0-9-]+$/.test(state.id) === false) {
      return null;
    }
    if (Array.isArray(state.steps) === false) {
      return null;
    }
    if (state.steps.length === 0 || state.steps.length > 200) {
      return null;
    }
    for (const step of state.steps) {
      if (validStep(step) === false) {
        return null;
      }
    }
    return state;
  } catch {
    return null;
  }
}

export function newThread(topic, id) {
  if (validTopic(topic) === false) {
    throw new Error('Enter one cultural topic between 1 and 160 characters, without control characters.');
  }
  // Eén stap per onderwerp. null betekent: verbindingen zijn nog niet opgevraagd.
  const firstStep = { topic: topic.trim(), category: null, via: null, results: null };
  return { version: 1, id, steps: [firstStep] };
}

// Ga verder met een opgeslagen verbinding en behoud de eerdere stappen.
export function continueThread(state, index, connection) {
  if (Number.isInteger(index) === false || index < 0 || validConnection(connection) === false) {
    throw new Error('Choose a connection from this step.');
  }
  const selectedStep = state.steps[index];
  if (!selectedStep || Array.isArray(selectedStep.results) === false) {
    throw new Error('Choose a connection from this step.');
  }
  // Vergelijk alle opgeslagen gegevens, zodat een aangepaste kaart niet wordt geaccepteerd.
  const selectedConnectionText = JSON.stringify(connection);
  let connectionWasSaved = false;
  for (const savedConnection of selectedStep.results) {
    if (JSON.stringify(savedConnection) === selectedConnectionText) {
      connectionWasSaved = true;
      break;
    }
  }
  if (!connectionWasSaved) {
    throw new Error('Choose a connection from this step.');
  }
  const connectionKey = topicKey(connection.topicName);
  for (const topic of visitedTopics(state)) {
    if (topicKey(topic) === connectionKey) {
      throw new Error('You have already visited this topic. Choose a new connection to keep exploring.');
    }
  }
  // De volgende AI-aanvraag accepteert maximaal 160 tekens; kap een naam nooit stil af.
  if (validTopic(connection.topicName.trim()) === false) {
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
  if (validOneLiner(connection.topicOneLiner)) {
    nextStep.oneLiner = connection.topicOneLiner;
  }
  steps.push(nextStep);
  // Kopieer alle bestaande velden; verander de oorspronkelijke thread niet.
  const nextThread = { ...state };
  nextThread.steps = steps;
  return nextThread;
}

export function stepUrl(page, state, index) {
  // De URL onthoudt welke thread en stap bij deze pagina horen, ook bij Terug.
  return `${page}?thread=${encodeURIComponent(state.id)}&step=${index}`;
}

export function requestedStep(state, search) {
  if (!state) {
    return -1;
  }
  const searchParameters = new URLSearchParams(search);
  if (searchParameters.has('thread') && searchParameters.get('thread') !== state.id) {
    return -1;
  }
  if (searchParameters.has('step') === false) {
    return state.steps.length - 1;
  }
  const stepText = searchParameters.get('step');
  if (/^\d+$/.test(stepText) === false) {
    return -1;
  }
  const index = Number(stepText);
  if (index < 0 || index >= state.steps.length) {
    return -1;
  }
  return index;
}

export function surpriseTopic(currentTopic, random = Math.random) {
  // De random-parameter maakt deze keuze ook voorspelbaar te testen, zonder echte API.
  const availableTopics = [];
  for (const topic of SURPRISE_TOPICS) {
    if (topic !== currentTopic) {
      availableTopics.push(topic);
    }
  }
  const randomIndex = Math.floor(random() * availableTopics.length);
  const selectedIndex = Math.min(availableTopics.length - 1, randomIndex);
  return availableTopics[selectedIndex];
}
