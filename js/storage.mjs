import { STATE_KEY, loadState, validTopic } from '../thread-state.mjs';

// Browseropslag kan geblokkeerd zijn; de bestaande foutmeldingen vangen dit op.
let storage = null;
try {
  storage = localStorage;
} catch { /* De website kan nog steeds een herstelmelding tonen. */ }
export { storage };

export function readThread() {
  return loadState(storage);
}

// Bewaar de volledige thread en de bestaande extra namenlijst.
export function saveThread(nextThread) {
  // localStorage bewaart de route als tekst, ook als je naar een andere pagina gaat.
  try {
    storage.setItem(STATE_KEY, JSON.stringify(nextThread));
  } catch {
    throw new Error('Your thread could not be saved. Allow browser storage or free some space, then try again.');
  }
  // De volledige route is al bewaard; een fout in deze extra namenlijst mag die niet blokkeren.
  try {
    const visitedNames = [];
    for (const step of nextThread.steps) {
      visitedNames.push(step.topic);
    }
    storage.setItem('visitedTopics', JSON.stringify(visitedNames));
  } catch { /* threadState blijft de bron voor navigatie en bezochte onderwerpen. */ }
  return nextThread;
}

// Werk brongegevens bij zonder een andere thread te overschrijven.
export function rememberProfile(thread, index, profile) {
  const latestThread = loadState(storage);
  if (!latestThread || latestThread.id !== thread.id) {
    return;
  }
  if (latestThread.steps[index]?.topic !== thread.steps[index]?.topic) {
    return;
  }
  const step = latestThread.steps[index];
  const alternativeNames = [];
  for (const name of [step.topic, profile.title]) {
    if (validTopic(name, 200) && alternativeNames.includes(name) === false) {
      alternativeNames.push(name);
    }
  }
  if (JSON.stringify(step.aliases) === JSON.stringify(alternativeNames) && step.category) {
    return;
  }
  const steps = latestThread.steps.slice();
  // Kopieer de bestaande velden voordat we deze stap aanpassen.
  const updatedStep = { ...step };
  updatedStep.aliases = alternativeNames;
  updatedStep.category = step.category || profile.category;
  steps[index] = updatedStep;
  const updatedThread = { ...latestThread };
  updatedThread.steps = steps;
  try {
    saveThread(updatedThread);
  } catch { /* Openbare informatie blijft leesbaar als de opslag vol is. */ }
}

// Lees en bewaar de bestaande wachttijd in dezelfde browsersleutel.
export function nextRequestAt() {
  try {
    return Number(storage.getItem('threadNextRequestAt')) || 0;
  } catch {
    return 0;
  }
}

export function setCooldown(seconds) {
  const nextRequestTime = Date.now() + seconds * 1000;
  try {
    storage.setItem('threadNextRequestAt', String(nextRequestTime));
  } catch { /* De server blijft aanvragen zelf begrenzen. */ }
}
