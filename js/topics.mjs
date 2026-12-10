// Browser en server gebruiken dezelfde namencontrole, zodat een onderwerp niet terugkomt.
// Alleen bekende alternatieve namen horen in deze lijst.
export function normalizeTopic(value) {
  let name = String(value || '');
  // Splits accenten van letters, zodat bijvoorbeeld Björk en Bjork gelijk worden.
  name = name.normalize('NFKD');
  name = name.replace(/\p{M}/gu, '');
  name = name.toLowerCase();
  name = name.replace(/[’'`]/g, '');
  name = name.replace(/[^\p{L}\p{N}]+/gu, ' ');
  return name.trim();
}
const TOPIC_ALIASES = [
  ['David Bowie', 'David Robert Jones'], ['Björk', 'Bjork Gudmundsdottir', 'Björk Guðmundsdóttir'],
  ['FKA twigs', 'Tahliah Debrett Barnett'], ['Frank Ocean', 'Christopher Breaux', 'Christopher Edwin Breaux'],
  ['Jean-Michel Basquiat', 'Jean Michel Basquiat'],
  ['Untitled Film Still #21', 'Untitled Film Still #21 (City Girl)', 'Untitled Film Still 21', 'Untitled Film Stills No. 21']
];
export function topicKey(value) {
  const comparisonName = normalizeTopic(value);
  for (const alternativeNames of TOPIC_ALIASES) {
    // De eerste naam van iedere groep is de vaste naam voor het vergelijken.
    const canonicalName = alternativeNames[0];
    for (const alternativeName of alternativeNames) {
      if (normalizeTopic(alternativeName) === comparisonName) {
        return normalizeTopic(canonicalName);
      }
    }
  }
  return comparisonName;
}
// Verzamel de hoofdnamen en alternatieve namen zonder dubbele vermeldingen.
export function visitedTopics(state) {
  const visitedNames = [];
  for (const step of state.steps) {
    if (visitedNames.includes(step.topic) === false) {
      visitedNames.push(step.topic);
    }
    const alternativeNames = step.aliases || [];
    for (const alternativeName of alternativeNames) {
      if (visitedNames.includes(alternativeName) === false) {
        visitedNames.push(alternativeName);
      }
    }
  }
  return visitedNames;
}
// Bewaar alleen nieuwe onderwerpen; tel waarom andere verbindingen afvallen.
export function filterConnections(connections, excludedTopics = []) {
  const visitedKeys = [];
  for (const topic of excludedTopics) {
    visitedKeys.push(topicKey(topic));
  }
  const suggestedKeys = [];
  const reasons = { visited: 0, duplicate: 0 };
  const newConnections = [];
  for (const connection of connections) {
    const comparisonName = topicKey(connection.topicName);
    if (visitedKeys.includes(comparisonName)) {
      reasons.visited++;
      continue;
    }
    if (suggestedKeys.includes(comparisonName)) {
      reasons.duplicate++;
      continue;
    }
    suggestedKeys.push(comparisonName);
    newConnections.push(connection);
  }
  return { connections: newConnections, reasons };
}
