import { validResults } from '../thread-state.mjs';
import { filterConnections, visitedTopics } from '../thread-topics.mjs';
import { topicEvidence } from '../thread-content.mjs';
import { storage, readThread, saveThread, nextRequestAt, setCooldown } from './storage.mjs';

let activeRequest = null;

export function isConnectionRequestBusy() {
  return activeRequest !== null;
}

export function cancelConnectionRequest() {
  if (activeRequest !== null) {
    activeRequest.abort();
  }
}

// Vraag verbindingen op en bewaar alleen een geldig, actueel antwoord.
export async function requestConnections(thread, index) {
  // Eén aanvraag aan onze eigen serverfunctie. De API-sleutel staat alleen daar.
  if (isConnectionRequestBusy() || nextRequestAt() > Date.now()) {
    return null;
  }
  const requestThreadId = thread.id;
  const requestTopic = thread.steps[index].topic;
  const topicContext = topicEvidence(requestTopic, thread.steps[index].category, { storage });
  const controller = new AbortController();
  activeRequest = controller;
  const requestTimeout = setTimeout(function cancelSlowRequest() {
    controller.abort();
  }, 25000);
  setCooldown(10);
  try {
    const requestBody = { topic: requestTopic, excludedTopics: visitedTopics(thread) };
    if (topicContext) {
      requestBody.topicContext = topicContext;
    }
    const response = await fetch('/.netlify/functions/cloudflare-connections', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody), signal: controller.signal
    });
    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After'));
      // Gebruik een veilige standaard als de server geen geldige wachttijd geeft.
      let cooldownSeconds = 60;
      if (Number.isFinite(seconds) && seconds > 0) {
        cooldownSeconds = Math.min(seconds, 86400);
      }
      setCooldown(cooldownSeconds);
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error('The server did not return JSON. Use Netlify Dev locally or check the site’s function configuration.');
    }
    if (!response.ok) {
      // Toon vaste foutteksten: een serverfout kan ongewenste technische gegevens bevatten.
      if (response.status === 429) {
        throw new Error('The request limit has been reached. Wait for the countdown before trying again. The free daily allowance may need to reset.');
      }
      if (response.status === 503) {
        throw new Error('Connections are temporarily unavailable. Please try again later.');
      }
      if (response.status === 504) {
        throw new Error('The connection request timed out. Please try again later.');
      }
      throw new Error('We could not get valid connections. Please try again later.');
    }
    if (validResults(data) === false) {
      throw new Error('The server returned incomplete or unsafe connections. No results were accepted.');
    }
    const latestThread = readThread();
    if (controller.signal.aborted || !latestThread || latestThread.id !== requestThreadId || latestThread.steps[index]?.topic !== requestTopic) {
      throw new Error('This thread changed in another tab. Reload to continue.');
    }
    const filteredResults = filterConnections(data.connections, visitedTopics(latestThread));
    // Vervang alleen de aangevraagde stap; behoud de rest van de route.
    const steps = latestThread.steps.slice();
    const savedStep = { ...steps[index] };
    savedStep.results = filteredResults.connections;
    delete savedStep.diagnostics;
    if (data.topicOneLiner) {
      savedStep.oneLiner = data.topicOneLiner;
    }
    steps[index] = savedStep;
    const updatedThread = { ...latestThread };
    updatedThread.steps = steps;
    saveThread(updatedThread);
    return updatedThread;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('The request timed out or was cancelled. You can try again.');
    } else if (error instanceof TypeError) {
      throw new Error('Could not reach the server. Check your connection and use Netlify Dev locally.');
    } else {
      throw error;
    }
  } finally {
    clearTimeout(requestTimeout);
    activeRequest = null;
  }
}
