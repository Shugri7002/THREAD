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
  const key = normalizeTopic(value);
  for (const group of TOPIC_ALIASES) {
    // De eerste naam van iedere groep is de vaste naam voor het vergelijken.
    const canonicalName = group[0];
    for (const alias of group) {
      if (normalizeTopic(alias) === key) return normalizeTopic(canonicalName);
    }
  }
  return key;
}
export function visitedTopics(state) {
  const names = [];
  for (const step of state.steps) {
    const stepNames = [step.topic, ...(step.aliases || [])];
    for (const name of stepNames) {
      if (!names.includes(name)) names.push(name);
    }
  }
  return names;
}
export function filterConnections(connections, excluded = []) {
  const visitedKeys = excluded.map(topicKey);
  const suggestedKeys = [];
  const reasons = { visited: 0, duplicate: 0 };
  const kept = [];
  for (const item of connections) {
    const key = topicKey(item.topicName);
    if (visitedKeys.includes(key)) {
      reasons.visited++;
      continue;
    }
    if (suggestedKeys.includes(key)) {
      reasons.duplicate++;
      continue;
    }
    suggestedKeys.push(key);
    kept.push(item);
  }
  return { connections: kept, reasons };
}
