import test from 'node:test';
import assert from 'node:assert/strict';

// All fetches are intercepted. This suite must never contact Cloudflare.
const originalFetch = globalThis.fetch;
const originalToken = process.env.CLOUDFLARE_API_TOKEN;
const originalAccount = process.env.CLOUDFLARE_ACCOUNT_ID;
const originalDev = process.env.NETLIFY_DEV;
const originalContext = process.env.CONTEXT;
const TOKEN = 'offline-test-token-not-a-real-credential';
const ACCOUNT = '0'.repeat(32);
let imports = 0;
const connection = {
  topicName: 'Example work', category: 'Film', explanation: 'Offline fixture, not a cultural claim.',
  sourceUrl: 'https://example.com/documented-connection', confidence: 'medium'
};
const event = (body = { topic: 'David Bowie' }, headers = {}) => ({
  httpMethod: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body)
});
const envelope = (connections = [connection]) => ({ success: true, result: { response: JSON.stringify({ connections }) } });
async function freshHandler() {
  return (await import(`../netlify/functions/cloudflare-connections.mjs?offline=${imports++}`)).handler;
}
function configure() {
  process.env.CLOUDFLARE_API_TOKEN = TOKEN;
  process.env.CLOUDFLARE_ACCOUNT_ID = ACCOUNT;
}
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

test('Cloudflare function: offline contract and failure coverage', async (t) => {
  configure();
  process.env.NETLIFY_DEV = 'true';
  process.env.CONTEXT = 'dev';
  globalThis.fetch = async () => { throw new Error('Unexpected fetch: network is blocked by this test'); };
  try {
    await t.test('former diagnostic URLs expose no configuration or response snapshots', async () => {
      const names = ['NETLIFY_DEV', 'CONTEXT'];
      const saved = names.map((name) => process.env[name]);
      let calls = 0;
      globalThis.fetch = async () => { calls++; throw new Error('GET must not fetch'); };
      try {
        for (const context of ['dev', 'production']) {
          process.env.NETLIFY_DEV = 'true';
          process.env.CONTEXT = context;
          const handler = await freshHandler();
          for (const diagnostic of ['env', 'response']) {
            const result = await handler({ httpMethod: 'GET', queryStringParameters: { diagnostic } });
            assert.equal(result.statusCode, 405);
            assert.deepEqual(JSON.parse(result.body), { error: 'Use POST with a JSON topic.' });
            assert.equal(result.headers.Allow, 'POST');
          }
        }
        assert.equal(calls, 0);
      } finally {
        names.forEach((name, index) => {
          if (saved[index] === undefined) delete process.env[name];
          else process.env[name] = saved[index];
        });
      }
    });
    await t.test('rejects malformed requests before fetch', async () => {
      const handler = await freshHandler();
      const cases = [
        [{ ...event(), httpMethod: 'GET' }, 405],
        [{ ...event(), headers: { 'content-type': 'text/plain' } }, 415],
        [{ ...event(), body: '{' }, 400],
        [{ ...event(), body: 'null' }, 400],
        [event({ topic: 42 }), 400], [event({ topic: ' ' }), 400],
        [event({ topic: 'a'.repeat(161) }), 400], [event({ topic: 'a\u0000b' }), 400],
        [event({ topic: 'valid', extra: true }), 400],
        [event({ topic: 'valid', topicContext: 123 }), 400],
        [event({ topic: 'valid', topicContext: 'x'.repeat(3001) }), 400],
        [event({ topic: 'valid', topicContext: 'source\u0000context' }), 400],
        [{ ...event(), isBase64Encoded: true }, 400],
        [{ ...event(), body: 'x'.repeat(4097) }, 400]
      ];
      for (const [request, expected] of cases) assert.equal((await handler(request)).statusCode, expected);
    });
    await t.test('bounds the request in UTF-8 bytes before parsing or calling the provider', async () => {
      const handler = await freshHandler();
      let calls = 0;
      globalThis.fetch = async () => {
        calls++;
        return jsonResponse(envelope([]));
      };
      const request = event();
      const limit = 128 * 1024;
      // Spaties na JSON zijn geldig: zo testen we de bytegrens zonder andere invoerfout.
      const atLimit = request.body + ' '.repeat(limit - Buffer.byteLength(request.body, 'utf8'));
      const accepted = await handler({ ...request, body: atLimit });
      assert.equal(accepted.statusCode, 200);
      assert.equal(calls, 1);

      // Deze tekst heeft minder tekens dan de limiet, maar meer UTF-8-bytes.
      const multibyteBody = JSON.stringify({ topic: 'David Bowie', topicContext: 'é'.repeat(70000) });
      assert.ok(multibyteBody.length < limit);
      assert.ok(Buffer.byteLength(multibyteBody, 'utf8') > limit);
      for (const body of [atLimit + ' ', multibyteBody]) {
        const rejected = await handler({ ...request, body });
        assert.equal(rejected.statusCode, 400);
        assert.match(JSON.parse(rejected.body).error, /small JSON request/);
      }
      assert.equal(calls, 1, 'oversized bodies stop before another provider request');
    });
    await t.test('requires server configuration without exposing it', async () => {
      const handler = await freshHandler();
      let calls = 0;
      globalThis.fetch = async () => { calls++; throw new Error('Unexpected fetch'); };
      try {
        for (const name of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID']) {
          for (const value of [undefined, '', ' \t\n ']) {
            configure();
            if (value === undefined) delete process.env[name];
            else process.env[name] = value;
            assert.equal((await handler(event())).statusCode, 503);
          }
        }
        for (const account of ['invalid/account', '..', 'id?query', 'id#fragment', 'id%2fpath', 'id with spaces', 'id\nvalue']) {
          configure();
          process.env.CLOUDFLARE_ACCOUNT_ID = account;
          assert.equal((await handler(event())).statusCode, 503);
        }
        assert.equal(calls, 0);
      } finally { configure(); }
    });
    await t.test('reads trimmed process.env at invocation time and accepts opaque safe account IDs', async () => {
      // Import without configuration, then inject synthetic values as a Lambda runtime does.
      delete process.env.CLOUDFLARE_API_TOKEN;
      delete process.env.CLOUDFLARE_ACCOUNT_ID;
      const handler = await freshHandler();
      let calls = 0;
      let expectedAccount;
      globalThis.fetch = async (url, options) => {
        calls++;
        assert.ok(new URL(url).pathname.startsWith(`/client/v4/accounts/${expectedAccount}/ai/run/`));
        assert.ok(options.headers.Authorization === `Bearer ${TOKEN}`);
        return jsonResponse(envelope([]));
      };
      try {
        for (const account of [ACCOUNT, 'ABCDEF0123456789'.repeat(2), 'g'.repeat(32), 'offline-account_ID']) {
          expectedAccount = account;
          process.env.CLOUDFLARE_API_TOKEN = ` \t${TOKEN}\n`;
          process.env.CLOUDFLARE_ACCOUNT_ID = ` \t${account}\n`;
          const result = await handler(event(undefined, { 'x-nf-client-connection-ip': `config-client-${calls}` }));
          assert.equal(result.statusCode, 200);
          assert.ok(!result.body.includes(TOKEN) && !result.body.includes(account));
        }
        assert.equal(calls, 4);
      } finally { configure(); }
    });
    await t.test('uses the preferred REST model, simple messages and output bounds', async () => {
      const handler = await freshHandler();
      let calls = 0;
      globalThis.fetch = async (url, options) => {
        calls++;
        assert.equal(url, `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/@cf/meta/llama-3.3-70b-instruct-fp8-fast`);
        assert.equal(options.headers.Authorization, `Bearer ${TOKEN}`);
        assert.equal(options.method, 'POST');
        assert.ok(options.signal instanceof AbortSignal);
        const request = JSON.parse(options.body);
        assert.equal(request.max_tokens, 2200);
        assert.equal(request.stream, false);
        assert.equal(request.response_format.type, 'json_schema');
        const schema = request.response_format.json_schema;
        assert.deepEqual(schema.required, ['connections']);
        assert.equal(schema.properties.connections.maxItems, 3);
        assert.equal(schema.properties.connections.minItems, undefined, 'never force fabricated fillers');
        assert.ok(!schema.properties.connections.items.required.includes('sourceUrl'));
        assert.equal(request.messages[0].role, 'system');
        assert.deepEqual(JSON.parse(request.messages[1].content), { topic: 'David Bowie', excludedTopics: ['David Bowie'] });
        assert.equal(request.tools, undefined);
        return jsonResponse(envelope());
      };
      const result = await handler(event());
      assert.equal(calls, 1);
      assert.equal(result.statusCode, 200);
      assert.equal(result.headers['Cache-Control'], 'no-store');
      const data = JSON.parse(result.body);
      assert.equal(data.verified, false);
      assert.equal(data.connections[0].verified, false);
      assert.equal(data.connections[0].sourceVerified, false);
      assert.match(data.notice, /unverified/);
      assert.ok(!result.body.includes(TOKEN) && !result.body.includes(ACCOUNT));
    });
    await t.test('allows zero, one, two or three valid connections', async () => {
      for (const count of [0, 1, 2, 3]) {
        const handler = await freshHandler();
        globalThis.fetch = async () => jsonResponse(envelope(Array.from({ length: count }, (_, i) => ({ ...connection, topicName: 'Example work ' + i }))));
        const result = await handler(event());
        assert.equal(result.statusCode, 200);
        assert.equal(JSON.parse(result.body).connections.length, count);
      }
    });
    await t.test('one existing request returns grounded topic and connection editorial lines without changing legacy required fields', async () => {
      const handler = await freshHandler();
      const topicLine = 'Tim Burton makes the strange feel strangely familiar.';
      const connectionLine = 'Danny Elfman gives Tim Burton’s strange worlds a musical heartbeat.';
      const targetLine = 'Danny Elfman turns film scores into worlds you can hear.';
      const topicContext = 'Tim Burton is a filmmaker whose work includes gothic fantasy and films such as Edward Scissorhands and Batman.';
      let calls = 0;
      globalThis.fetch = async (_url, options) => {
        calls++;
        const request = JSON.parse(options.body);
        assert.equal(request.max_tokens, 2200, 'editorial copy shares the single-request output budget');
        assert.equal(JSON.parse(request.messages[1].content).topicContext, topicContext);
        assert.match(request.messages[0].content, /TOPIC identity from CONNECTION relationship/);
        assert.match(request.messages[0].content, /preferably 8-18 words/);
        return jsonResponse({ success: true, result: { response: { topicOneLiner: topicLine, connections: [{ ...connection,
          topicName: 'Danny Elfman', category: 'Music', oneLiner: connectionLine, topicOneLiner: targetLine }] } } });
      };
      const response = await handler(event({ topic: 'Tim Burton', topicContext }));
      assert.equal(response.statusCode, 200);
      const data = JSON.parse(response.body);
      assert.equal(data.topicOneLiner, topicLine);
      assert.equal(data.connections[0].oneLiner, connectionLine);
      assert.equal(data.connections[0].topicOneLiner, targetLine);
      assert.equal(data.connections[0].verified, false);
      assert.equal(calls, 1);
    });
    await t.test('unsupported or malformed editorial lines are omitted while valid connections survive', async () => {
      const handler = await freshHandler();
      globalThis.fetch = async () => jsonResponse({ success: true, result: { response: {
        topicOneLiner: 'This invented topic line has no supplied factual evidence.',
        connections: [{ ...connection, oneLiner: 'Follow this connection into music.', topicOneLiner: 'Two sentences. This second sentence is not allowed in an editorial line.' }]
      } } });
      const response = await handler(event());
      assert.equal(response.statusCode, 200);
      const data = JSON.parse(response.body);
      assert.equal(data.connections.length, 1);
      assert.equal(data.topicOneLiner, undefined);
      assert.equal(data.connections[0].oneLiner, undefined);
      assert.equal(data.connections[0].topicOneLiner, undefined);
    });
    await t.test('new editorial fields cannot expose provider credentials', async () => {
      const handler = await freshHandler();
      globalThis.fetch = async () => jsonResponse({ success: true, result: { response: {
        topicOneLiner: TOKEN + ' turns the supplied cultural context into an engaging editorial sentence.',
        connections: [connection]
      } } });
      const result = await handler(event({ topic: 'Fixture topic', topicContext: 'A deliberately long, synthetic factual source context for the offline credential-suppression regression test.' }));
      assert.equal(result.statusCode, 502);
      assert.ok(!result.body.includes(TOKEN));
    });
    await t.test('excludes history and duplicate aliases in one request', async () => {
      const handler = await freshHandler();
      let calls = 0;
      globalThis.fetch = async (_url, options) => {
        calls++;
        const request = JSON.parse(options.body);
        assert.deepEqual(JSON.parse(request.messages[1].content).excludedTopics, ['Untitled Film Still #21 (City Girl)', 'Cindy Sherman']);
        return jsonResponse(envelope([
          { ...connection, topicName: 'CÍNDY--SHERMAN' },
          { ...connection, topicName: 'New work' }, { ...connection, topicName: 'NEW-WORK' }
        ]));
      };
      const response = await handler(event({ topic: 'Untitled Film Still #21 (City Girl)', excludedTopics: ['Cindy Sherman'] }));
      assert.equal(response.statusCode, 200);
      const data = JSON.parse(response.body);
      assert.deepEqual(data.connections.map(item => item.topicName), ['New work']);
      assert.equal(Object.hasOwn(data, 'diagnostics'), false);
      assert.equal(calls, 1);
    });
    await t.test('keeps otherwise valid candidates when one candidate fails validation', async () => {
      const handler = await freshHandler();
      globalThis.fetch = async () => jsonResponse(envelope([
        connection, { ...connection, topicName: 'Another valid work' }, { ...connection, sourceUrl: 'javascript:alert(1)' }
      ]));
      const response = await handler(event());
      assert.equal(response.statusCode, 200);
      const data = JSON.parse(response.body);
      assert.equal(data.connections.length, 2);
      assert.deepEqual(data.connections.map(item => item.topicName), ['Example work', 'Another valid work']);
    });
    await t.test('requests evidence-led cross-category discoveries while allowing same-category results', async () => {
      const handler = await freshHandler();
      let calls = 0;
      globalThis.fetch = async (_url, options) => {
        calls++;
        const { messages } = JSON.parse(options.body);
        const prompt = messages[0].content;
        assert.match(prompt, /Prioritize unexpected cross-category discoveries/);
        assert.match(prompt, /Same-category connections are allowed/);
        assert.match(prompt, /Evidence takes priority over novelty or category diversity/);
        assert.match(prompt, /collaborations, credits, influences and shared projects/);
        assert.match(prompt, /Do not use vague thematic similarity/);
        assert.match(prompt, /one or two specific, meaningful sentences/);
        assert.match(prompt, /naming both subjects and a relevant film, book, artwork, recording or project/);
        assert.match(prompt, /Omit an unsupported candidate rather than inventing/);
        assert.match(prompt, /Do not imply direct contact or collaboration/);
        assert.match(prompt, /Never invent facts, guess URLs/);
        assert.match(prompt, /THREE distinct/);
        assert.match(prompt, /All generated claims and source links are unverified/);
        assert.match(prompt, /never say you checked them/);
        for (const category of ['Music', 'Film', 'Books', 'Art', 'Photography', 'Fashion']) {
          assert.ok(prompt.includes(category));
        }
        assert.deepEqual(JSON.parse(messages[1].content), { topic: 'Frank Ocean', excludedTopics: ['Frank Ocean'] });
        return jsonResponse(envelope([
          { ...connection, category: 'Music' },
          { ...connection, topicName: 'Another subject', category: 'Photography' }
        ]));
      };
      const result = await handler(event({ topic: 'Frank Ocean' }));
      assert.equal(result.statusCode, 200);
      const data = JSON.parse(result.body);
      assert.deepEqual(data.connections.map((item) => item.category), ['Music', 'Photography']);
      assert.ok(data.connections.every((item) => item.verified === false && item.sourceVerified === false));
      assert.equal(calls, 1);
    });
    await t.test('accepts documented REST envelopes, JSON-mode objects and complete code fences for Frank Ocean', async () => {
      const generated = { connections: [connection] };
      for (const response of [
        JSON.stringify(generated), generated,
        ` \n\u0060\u0060\u0060json\n${JSON.stringify(generated)}\n\u0060\u0060\u0060\n `,
        `\u0060\u0060\u0060\n${JSON.stringify(generated)}\n\u0060\u0060\u0060`
      ]) {
        const handler = await freshHandler();
        let calls = 0;
        globalThis.fetch = async (_url, options) => {
          calls++;
          assert.deepEqual(JSON.parse(JSON.parse(options.body).messages[1].content), { topic: 'Frank Ocean', excludedTopics: ['Frank Ocean'] });
          return jsonResponse({ success: true, errors: [], messages: [], result: { response, tool_calls: [], usage: { total_tokens: 250 } } });
        };
        const result = await handler(event({ topic: 'Frank Ocean' }));
        assert.equal(result.statusCode, 200);
        assert.equal(JSON.parse(result.body).connections[0].sourceVerified, false);
        assert.equal(calls, 1);
      }
    });
    await t.test('keeps three, two or one genuine candidates with optional sources and low confidence', async () => {
      for (const count of [3, 2, 1, 0]) {
        const handler = await freshHandler();
        let calls = 0;
        const candidates = Array.from({ length: count }, (_, index) => {
          const item = { ...connection, topicName: `Distinct work ${index}`, explanation: 'A named collaboration on the credited project.', confidence: 'low' };
          if (index === 0) delete item.sourceUrl;
          else item.sourceUrl = index === 1 ? null : '';
          return item;
        });
        globalThis.fetch = async (_url, options) => {
          calls++;
          assert.match(JSON.parse(options.body).messages[0].content, /source URL is OPTIONAL/);
          return jsonResponse(envelope(candidates));
        };
        const result = await handler(event({ topic: 'Frank Ocean' }));
        assert.equal(result.statusCode, 200);
        const data = JSON.parse(result.body);
        assert.equal(data.connections.length, count);
        assert.ok(data.connections.every(item => item.sourceUrl === null && item.confidence === 'low'));
        assert.equal(Object.hasOwn(data, 'diagnostics'), false);
        assert.equal(calls, 1, 'no filler or automatic retry');
      }
    });
    await t.test('returns an honest empty result when invalid and visited candidates are removed', async () => {
      const handler = await freshHandler();
      globalThis.fetch = async () => jsonResponse(envelope([
        { ...connection, topicName: 'Christopher Breaux' },
        { ...connection, topicName: 'Other work', explanation: '' }, null
      ]));
      const result = await handler(event({ topic: 'Frank Ocean' }));
      assert.equal(result.statusCode, 200);
      const data = JSON.parse(result.body);
      assert.deepEqual(data.connections, []);
      assert.equal(Object.hasOwn(data, 'diagnostics'), false);
    });
    await t.test('counts remain inaccessible in production and deploy previews', async () => {
      try {
        for (const [dev, context] of [['true', 'production'], ['true', 'deploy-preview'], ['false', 'dev']]) {
          process.env.NETLIFY_DEV = dev; process.env.CONTEXT = context;
          const handler = await freshHandler();
          globalThis.fetch = async () => jsonResponse(envelope());
          const result = await handler({ ...event(), queryStringParameters: { diagnostic: 'counts' } });
          assert.equal(result.statusCode, 200);
          assert.equal(Object.hasOwn(JSON.parse(result.body), 'diagnostics'), false);
        }
      } finally { process.env.NETLIFY_DEV = 'true'; process.env.CONTEXT = 'dev'; }
    });
    await t.test('rejects incomplete connections and ambiguous or malformed JSON without repairing facts', async () => {
      const outputs = [
        'Here is the answer: {"connections":[]}',
        '{"connections":[]} trailing prose', '{"connections":[]} {"connections":[]}',
        '```json\n{"connections":[]', '```json\n{"connections":[}\n```',
        { connections: [null] }, { connections: 'none' },
        ...Object.keys(connection).filter(field => field !== 'sourceUrl').map((field) => {
          const incomplete = { ...connection };
          delete incomplete[field];
          return { connections: [incomplete] };
        })
      ];
      for (const response of outputs) {
        const handler = await freshHandler();
        globalThis.fetch = async () => jsonResponse({ success: true, result: { response } });
        assert.equal((await handler(event())).statusCode, 502);
      }
    });
    await t.test('rejects malformed, truncated, unsafe and out-of-schema output', async () => {
      const invalid = [
        { success: false },
        { success: true },
        { success: true, result: { response: null } },
        { success: true, result: { response: [] } },
        { success: true, result: { response: { connections: [], padding: 'x'.repeat(12001) } } },
        { success: true, result: { response: '```json\n{}\n```' } },
        { success: true, result: { response: '{"connections":[' } },
        { success: true, result: { response: 'x'.repeat(12001) } },
        { success: true, result: { response: '{"connections":[],"extra":true}' } },
        { ...envelope(), result: { ...envelope().result, tool_calls: [{}] } },
        envelope([connection, connection, connection, connection]),
        ...[
          { category: 'Sport' }, { confidence: 'certain' }, { confidence: 0.9 },
          { topicName: '' }, { explanation: 'x'.repeat(701) }, { extra: 'unexpected' },
          { sourceUrl: 'javascript:alert(1)' }, { sourceUrl: 'data:text/html,hello' },
          { sourceUrl: '/relative' }, { sourceUrl: 'https://user:pass@example.com/' },
          { topicName: 'bad\u0000value' }, { explanation: TOKEN }, { explanation: ACCOUNT }
        ].map((changes) => envelope([{ ...connection, ...changes }]))
      ];
      for (const payload of invalid) {
        const handler = await freshHandler();
        globalThis.fetch = async () => jsonResponse(payload);
        const result = await handler(event());
        assert.equal(result.statusCode, 502);
        assert.ok(!result.body.includes(TOKEN) && !result.body.includes(ACCOUNT));
      }
      const handler = await freshHandler();
      globalThis.fetch = async () => new Response('x'.repeat(32769));
      assert.equal((await handler(event())).statusCode, 502);
    });
    await t.test('sanitizes provider failures and handles quota without retrying', async () => {
      for (const [status, expected] of [[429, 429], [401, 503], [403, 503], [408, 504], [504, 504], [500, 502]]) {
        const handler = await freshHandler();
        let calls = 0;
        globalThis.fetch = async () => { calls++; return jsonResponse({ error: `${TOKEN} ${ACCOUNT} raw error` }, status); };
        const result = await handler(event());
        assert.equal(calls, 1);
        assert.equal(result.statusCode, expected);
        assert.ok(!result.body.includes(TOKEN) && !result.body.includes('raw error'));
        if (status === 429) assert.equal(result.headers['Retry-After'], '60');
      }
      const handler = await freshHandler();
      globalThis.fetch = async () => { throw new Error(TOKEN); };
      const result = await handler(event());
      assert.equal(result.statusCode, 502);
      assert.ok(!result.body.includes(TOKEN));
    });
    await t.test('aborts a stalled provider and releases its busy lock', async () => {
      const originalSetTimeout = globalThis.setTimeout;
      try {
        globalThis.setTimeout = (fn, ms) => originalSetTimeout(fn, ms === 20000 ? 5 : ms);
        const handler = await freshHandler();
        globalThis.fetch = async (_url, { signal }) => new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
        });
        assert.equal((await handler(event())).statusCode, 504);
        globalThis.fetch = async () => jsonResponse(envelope([]));
        assert.equal((await handler(event(undefined, { 'x-nf-client-connection-ip': 'another-client' }))).statusCode, 200);
      } finally { globalThis.setTimeout = originalSetTimeout; }
    });
    await t.test('throttles repeated requests and enforces per-client and instance limits', async () => {
      const originalNow = Date.now;
      let now = originalNow();
      Date.now = () => now;
      try {
        let calls = 0;
        globalThis.fetch = async () => { calls++; return jsonResponse(envelope([])); };
        let handler = await freshHandler();
        assert.equal((await handler(event())).statusCode, 200);
        const repeated = await handler(event());
        assert.equal(repeated.statusCode, 429);
        assert.equal(repeated.headers['Retry-After'], '10');
        assert.equal(calls, 1);
        for (let i = 0; i < 4; i++) { now += 10001; assert.equal((await handler(event())).statusCode, 200); }
        now += 10001;
        assert.equal((await handler(event())).statusCode, 429);
        now += 600001;
        assert.equal((await handler(event())).statusCode, 200);
        handler = await freshHandler();
        for (let i = 0; i < 20; i++) assert.equal((await handler(event(undefined, { 'x-nf-client-connection-ip': `client-${i}` }))).statusCode, 200);
        assert.equal((await handler(event(undefined, { 'x-nf-client-connection-ip': 'client-21' }))).statusCode, 429);
      } finally { Date.now = originalNow; }
    });
    await t.test('rejects concurrent calls before a second provider request', async () => {
      const handler = await freshHandler();
      let release;
      globalThis.fetch = () => new Promise((resolve) => { release = resolve; });
      const first = handler(event());
      assert.equal((await handler(event(undefined, { 'x-nf-client-connection-ip': 'second' }))).statusCode, 429);
      release(jsonResponse(envelope([])));
      assert.equal((await first).statusCode, 200);
    });
  } finally {
    for (const [name, value] of [['NETLIFY_DEV', originalDev], ['CONTEXT', originalContext]]) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.CLOUDFLARE_API_TOKEN;
    else process.env.CLOUDFLARE_API_TOKEN = originalToken;
    if (originalAccount === undefined) delete process.env.CLOUDFLARE_ACCOUNT_ID;
    else process.env.CLOUDFLARE_ACCOUNT_ID = originalAccount;
  }
});

