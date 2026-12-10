import test from 'node:test';
import assert from 'node:assert/strict';
import { getTopicProfile, commonsImage, editorialExcerpt, choosePage, safeWikiUrl,
  topicImage, resolveTopicImage, quickReadContent, imagePresentation, topicOneLiner } from '../thread-content.mjs';
import { validOneLiner, curatedTopicLine, relationshipLine, editorialLine, editorialSentences } from '../thread-editorial.mjs';
import { normalizeTopic, topicKey, filterConnections } from '../thread-topics.mjs';
import { newThread, continueThread } from '../thread-state.mjs';
import { designArtwork, designTopic } from '../thread-design.mjs';

const source = { title: 'Cindy Sherman', fullurl: 'https://en.wikipedia.org/wiki/Cindy_Sherman',
  description: 'American photographer and visual artist', pageimage: 'Cindy Sherman.jpg',
  extract: 'Cindy Sherman is an American photographer. Her work consists primarily of photographic self-portraits, depicting herself in many different contexts and as various imagined characters. Her Untitled Film Stills series explores representations of women in popular culture.' };
const imageData = { query: { pages: [{ title: 'File:Cindy Sherman.jpg', imageinfo: [{
  mime: 'image/jpeg', thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Cindy_Sherman.jpg/900px-Cindy_Sherman.jpg',
  descriptionurl: 'https://commons.wikimedia.org/wiki/File:Cindy_Sherman.jpg', extmetadata: {
    Artist: { value: '<a href="unsafe">Example photographer</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' },
    LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' }
  } }] }] } };
const result = name => ({ topicName: name, category: 'Art', explanation: 'Synthetic relationship.', sourceUrl: 'https://example.com', confidence: 'low', verified: false, sourceVerified: false });

test('local asset matching ignores case, punctuation, spacing and diacritics without confusing ambiguous titles', () => {
  assert.equal(designTopic('FRANK---OCEAN')?.name, 'Frank Ocean');
  assert.equal(designArtwork('  james   BALDWIN  ')?.name, 'James Baldwin');
  assert.equal(designArtwork('Boys Don’t Cry', 'Film')?.name, 'Boys Don’t Cry');
  assert.equal(designTopic('Blue'), null);
  assert.equal(designArtwork('Blue', 'Music'), null);
  assert.equal(normalizeTopic('  BJÖRK  '), 'bjork');
});

test('public lookup uses subject-linked Commons image metadata, plain factual text, attribution and cache', async () => {
  let calls = 0;
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const fetcher = async url => {
    calls++;
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get('origin'), '*');
    if (parsed.hostname === 'en.wikipedia.org') {
      if (parsed.searchParams.get('prop') === 'extracts') return Response.json({ query: { pages: [source] } });
      assert.equal(parsed.searchParams.get('pilicense'), 'free');
      assert.ok(parsed.searchParams.get('titles').includes('Cindy Sherman'));
      return Response.json({ query: { pages: [source] } });
    }
    assert.equal(parsed.hostname, 'commons.wikimedia.org');
    assert.equal(parsed.searchParams.get('titles'), 'File:Cindy Sherman.jpg');
    return Response.json(imageData);
  };
  const profile = await getTopicProfile('Cindy Sherman', 'Photography', { fetcher, storage });
  assert.equal(profile.extract, source.extract);
  assert.equal(profile.category, 'Photography');
  assert.equal(profile.image.artist, 'Example photographer');
  assert.equal(profile.image.license, 'CC BY-SA 4.0');
  assert.ok(safeWikiUrl(profile.image.url, true));
  assert.equal(calls, 3);
  await getTopicProfile('Cindy Sherman', 'Photography', { fetcher, storage });
  assert.equal(calls, 3, 'successful lookup is cached across screens');
});

test('wrong subjects, disambiguation, nonfree images and unsafe URLs are rejected', async () => {
  assert.equal(choosePage({ query: { pages: [source] } }, 'Different photographer', 'Photography'), null);
  assert.equal(choosePage({ query: { pages: [{ ...source, pageprops: { disambiguation: '' } }] } }, 'Cindy Sherman', 'Photography'), null);
  assert.equal(choosePage({ query: { pages: [{ ...source, title: 'Blue', description: 'A color', extract: 'Blue is a primary color.' }] } }, 'Blue', 'Film'), null);
  assert.equal(safeWikiUrl('https://upload.wikimedia.org.evil.test/a.jpg', true), false);
  assert.equal(safeWikiUrl('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Portrait.jpg/900px-Portrait.jpg', true), true);
  assert.equal(safeWikiUrl('https://thumb.wikimedia.org.evil.test/a.jpg', true), false);
  assert.equal(safeWikiUrl('javascript:alert(1)'), false);
  for (const change of [{ mime: 'image/svg+xml' }, { thumburl: 'https://evil.test/image.jpg' },
    { extmetadata: { LicenseShortName: { value: 'Fair use' } } }]) {
    const data = structuredClone(imageData);
    Object.assign(data.query.pages[0].imageinfo[0], change);
    assert.equal(commonsImage(data), null);
  }
  const missing = await getTopicProfile('Definitely missing QA subject', 'Art', { fetcher: async () => Response.json({ query: { pages: [{ missing: true }] } }), storage: {} });
  assert.equal(missing, null);
  const offline = await getTopicProfile('Offline QA subject', null, { fetcher: async () => { throw new Error('Offline'); }, storage: {} });
  assert.equal(offline, null);
});

test('shared requests and both bounded caches preserve the saved route and unrelated storage', async () => {
  const values = new Map([['threadState', 'saved route'], ['unrelated', 'keep']]);
  for (let index = 0; index < 80; index++) {
    values.set('threadContent:v2:old-' + index, '{}');
    values.set('threadImage:v1:old-' + index, '{}');
  }
  const storage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index],
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  let calls = 0;
  const topic = 'Cache cleanup fixture';
  const fetcher = async url => {
    calls++;
    if (new URL(url).hostname === 'commons.wikimedia.org') return Response.json(imageData);
    return Response.json({ query: { pages: [{ ...source, title: topic }] } });
  };
  const options = { storage, fetcher };
  const [first, second] = await Promise.all([
    getTopicProfile(topic, null, options), getTopicProfile(topic, null, options)
  ]);
  assert.equal(first, second, 'concurrent readers share one lookup');
  assert.equal(calls, 3, 'one introduction, fuller text and Commons lookup');
  assert.equal([...values.keys()].filter(key => key.startsWith('threadContent:v2:')).length, 80);
  assert.equal(values.has('threadContent:v2:old-0'), false);
  const image = await resolveTopicImage(topic, null, { storage, profile: first });
  assert.ok(image);
  assert.equal([...values.keys()].filter(key => key.startsWith('threadImage:v1:')).length, 80);
  assert.equal(values.has('threadImage:v1:old-0'), false);
  assert.equal(topicImage(topic, null, { storage }).url, image.url);
  assert.equal(values.get('threadState'), 'saved route');
  assert.equal(values.get('unrelated'), 'keep');
});

test('Commons portraits on the official thumbnail host and CC BY-SA 2.5 remain usable', () => {
  const data = structuredClone(imageData);
  data.query.pages[0].imageinfo[0].thumburl = data.query.pages[0].imageinfo[0].thumburl.replace('upload.wikimedia.org', 'thumb.wikimedia.org');
  data.query.pages[0].imageinfo[0].extmetadata.LicenseShortName.value = 'CC BY-SA 2.5';
  data.query.pages[0].imageinfo[0].extmetadata.LicenseUrl.value = 'https://creativecommons.org/licenses/by-sa/2.5/';
  const image = commonsImage(data);
  assert.ok(image);
  assert.equal(new URL(image.url).hostname, 'thumb.wikimedia.org');
  assert.equal(image.license, 'CC BY-SA 2.5');
});

test('CC0 portraits accept legacy Creative Commons HTTP license links via an HTTPS equivalent', () => {
  const data = structuredClone(imageData);
  const meta = data.query.pages[0].imageinfo[0].extmetadata;
  meta.LicenseShortName.value = 'CC0';
  meta.LicenseUrl.value = 'http://creativecommons.org/publicdomain/zero/1.0/deed.en';
  const image = commonsImage(data);
  assert.ok(image);
  assert.equal(image.license, 'CC0');
  assert.equal(image.licenseUrl, 'https://creativecommons.org/publicdomain/zero/1.0/deed.en');
  for (const unsafe of ['http://creativecommons.org.evil.test/publicdomain/zero/1.0/',
    'https://user:password@creativecommons.org/publicdomain/zero/1.0/', 'javascript:alert(1)']) {
    meta.LicenseUrl.value = unsafe;
    assert.equal(commonsImage(data), null);
  }
});

test('old cached image rejections refresh once after the license metadata correction', async () => {
  const topic = 'Legacy Metadata Musician';
  const values = new Map([['threadContent:v2:legacy metadata musician:Music', JSON.stringify({
    expires: Date.now() + 100000, profile: { title: topic, aliases: [topic], category: 'Music',
      extract: 'Old cached article.', sourceUrl: 'https://en.wikipedia.org/wiki/Legacy_Metadata_Musician', image: null }
  })]]);
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  let calls = 0;
  const updated = await getTopicProfile(topic, 'Music', { storage, fetcher: async url => {
    calls++;
    if (new URL(url).hostname === 'commons.wikimedia.org') {
      const data = structuredClone(imageData);
      data.query.pages[0].imageinfo[0].extmetadata.LicenseShortName.value = 'CC0';
      data.query.pages[0].imageinfo[0].extmetadata.LicenseUrl.value = 'http://creativecommons.org/publicdomain/zero/1.0/deed.en';
      return Response.json(data);
    }
    return Response.json({ query: { pages: [{ ...source, title: topic,
      description: 'Musician', extract: 'A musician in a synthetic offline source fixture.' }] } });
  } });
  assert.ok(updated.image);
  const before = calls;
  const reused = await getTopicProfile(topic, 'Music', { storage, fetcher: async () => { throw new Error('Already cached'); } });
  assert.ok(reused.image);
  assert.equal(calls, before);
});

test('Quick Read excerpts remain source sentences, bounded, and honest when source is short', () => {
  const sentence = 'This synthetic sentence is only a unit test for factual text extraction. ';
  const excerpt = editorialExcerpt(sentence.repeat(40));
  assert.ok(excerpt.split(/\s+/).length <= 200);
  assert.ok(excerpt.endsWith('.'));
  assert.equal(editorialExcerpt('A short source.'), 'A short source.');
});

test('cached profiles reject malformed categories, aliases and empty titles before reuse', async () => {
  const changes = [
    { category: { name: 'Books' } }, { category: 'Unknown category' },
    { aliases: [null] }, { aliases: [''] }, { aliases: ['one', 'two', 'three', 'four'] }, { title: '' }
  ];
  for (let index = 0; index < changes.length; index++) {
    const topic = 'Invalid cache fixture ' + index;
    const cached = JSON.stringify({ expires: Date.now() + 100000, imageMetadataVersion: 3,
      profile: { title: topic, aliases: [topic], category: 'Books', extract: 'Synthetic source text.',
        sourceUrl: 'https://en.wikipedia.org/wiki/Cache_fixture', image: null, ...changes[index] } });
    let calls = 0;
    const profile = await getTopicProfile(topic, null, {
      storage: { getItem: () => cached },
      fetcher: async () => { calls++; throw new Error('Offline lookup unavailable'); }
    });
    assert.equal(profile, null, 'invalid metadata: ' + JSON.stringify(changes[index]));
    assert.equal(calls, 1, 'try the source once instead of trusting the invalid cache');
  }
});

test('a descriptive category takes priority over an incidental mention of photography', async () => {
  const topic = 'Novelist category fixture';
  const page = { title: topic, fullurl: 'https://en.wikipedia.org/wiki/Novelist_fixture',
    description: 'American novelist',
    extract: 'This novelist writes books about family and memory. One book includes photographs supplied by a collaborator.' };
  const profile = await getTopicProfile(topic, null, {
    storage: {}, fetcher: async () => Response.json({ query: { pages: [page] } })
  });
  assert.equal(profile.category, 'Books');
});

test('excerpt limits do not mistake a name initial for the end of a complete source sentence', () => {
  const firstSentence = Array(195).fill('word').join(' ') + '.';
  const text = firstSentence + ' Ursula K. Le Guin wrote speculative fiction about societies, language and imagination.';
  assert.equal(editorialExcerpt(text), firstSentence);
});

test('public search resolves capitalization and diacritics but rejects unrelated search hits', async () => {
  let queries = 0;
  const profile = await getTopicProfile('BJORK', 'Music', { storage: {}, fetcher: async url => {
    queries++;
    const params = new URL(url).searchParams;
    if (params.get('list') === 'search') return Response.json({ query: { search: [{ title: 'Björk' }, { title: 'Unrelated band' }] } });
    if (params.get('titles') === 'Björk|Unrelated band' || params.get('titles') === 'Björk') return Response.json({ query: { pages: [{
      title: 'Björk', description: 'Icelandic singer and composer', fullurl: 'https://en.wikipedia.org/wiki/Bj%C3%B6rk',
      extract: 'Björk is an Icelandic singer, songwriter, composer, record producer, and actress.'
    }] } });
    return Response.json({ query: { pages: [{ title: 'BJORK', missing: true }] } });
  } });
  assert.equal(profile.title, 'Björk');
  assert.equal(profile.category, 'Music');
  assert.ok(queries <= 4, 'one bounded search, no retries');
});

test('forward exploration excludes visited topics, duplicates, aliases and direct reversals; intentional history stays intact', () => {
  assert.equal(topicKey('Untitled Film Still #21 (City Girl)'), topicKey('Untitled Film Still #21'));
  assert.equal(topicKey('David Robert Jones'), topicKey('DAVID BOWIE'));
  const filtered = filterConnections([result('CÍNDY SHERMAN'), result('David Robert Jones'), result('New Work'), result('NEW-work')], ['Cindy Sherman', 'David Bowie']);
  assert.deepEqual(filtered.connections.map(item => item.topicName), ['New Work']);
  assert.deepEqual(filtered.reasons, { visited: 2, duplicate: 1 });
  const state = newThread('Cindy Sherman', 'forward');
  state.steps[0].results = [result('Untitled Film Still #21 (City Girl)'), result('Another subject')];
  const next = continueThread(state, 0, state.steps[0].results[0]);
  next.steps[1].results = [result('cindy-sherman')];
  assert.throws(() => continueThread(next, 1, next.steps[1].results[0]), /already visited/);
  assert.throws(() => continueThread(next, 0, state.steps[0].results[0]), /already visited/);
  const branch = continueThread(next, 0, state.steps[0].results[1]);
  assert.deepEqual(branch.steps.map(step => step.topic), ['Cindy Sherman', 'Another subject']);
  assert.equal(next.steps[0].topic, 'Cindy Sherman', 'history remains readable');
});

test('one image resolver prefers local Quick Read photos and reuses sourced images with aliases and attribution', async () => {
  const { DESIGN } = await import('../thread-design.mjs');
  for (const subject of DESIGN.catalog) {
    assert.equal(topicImage(subject.name, subject.category).url, subject.photo);
    assert.equal((await resolveTopicImage(subject.name.toUpperCase(), subject.category)).url, subject.photo);
  }
  const values = new Map();
  const storage = { get length() { return values.size; }, key: i => [...values.keys()][i],
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  const image = commonsImage(imageData);
  const profile = { title: 'Ursula K. Le Guin', category: 'Books', aliases: ['Ursula Le Guin', 'Ursula K. Le Guin'], image };
  const first = await resolveTopicImage('Ursula K. Le Guin', null, { profile, storage });
  assert.equal(first.url, image.url);
  assert.equal(first.artist, image.artist);
  assert.deepEqual(first.framing, { kind: 'portrait', fit: 'cover', position: '50% 10%' });
  const cached = topicImage('URSULA K LE GUIN', 'Books', { storage });
  assert.deepEqual(cached, first);
  assert.deepEqual(topicImage('Ursula Le Guin', 'Books', { storage }), first);
  assert.deepEqual(topicImage('Ursula K Le Guin', null, { storage }), first);
  assert.ok([...values.values()].every(value => JSON.parse(value).image.artist === image.artist));
  const reuse = await resolveTopicImage('Ursula Le Guin', 'Books', { storage, fetcher: () => { throw new Error('Already cached'); } });
  assert.deepEqual(reuse, first);
  assert.equal(await resolveTopicImage('Missing image fixture', 'Books', { profile: { title: 'Missing image fixture', image: null }, storage }), null);
});

test('sourced Quick Reads keep the master introduction, paragraphs, reading time and factual takeaway', () => {
  const profile = { title: 'Ursula K. Le Guin', description: 'American author', extract:
    'Ursula K. Le Guin was an American author. Her work includes speculative fiction, including science fiction and fantasy. She wrote the Earthsea series and the Hainish novels. Her writing explored cultural and social questions.' };
  const article = quickReadContent(profile);
  assert.equal(article.introduction, profile.description);
  assert.equal(article.heading, 'American author');
  assert.ok(article.paragraphs.length >= 2 && article.paragraphs.length <= 3);
  assert.equal(article.paragraphs.join(' '), profile.extract);
  assert.equal(article.takeaway, 'Ursula K. Le Guin imagined other worlds to question our own.');
  assert.equal(article.readTime, '1 MIN READ');
  const short = quickReadContent({ title: 'Short source', extract: 'Only a short source is available.' });
  assert.deepEqual(short.paragraphs, ['Only a short source is available.']);
  assert.equal(short.takeaway, null, 'insufficient evidence must not produce an invented slogan');
});

test('connection takeaway extracts one actual relationship sentence without adding category templates or unsupported facts', () => {
  const explanation = 'Danny Elfman composed the scores for Tim Burton’s Batman and Edward Scissorhands. The supplied source describes the scores’ role in these films.';
  assert.equal(relationshipLine(explanation), 'Danny Elfman composed the scores for Tim Burton’s Batman and Edward Scissorhands.');
  const comparison = 'The supplied source compares Tim Burton’s drawings with Edward Gorey’s illustrations. It does not establish a collaboration or direct influence.';
  assert.equal(relationshipLine(comparison), comparison.split('. ')[0] + '.');
  assert.doesNotMatch(relationshipLine(comparison), /collaborated|influenced|Follow this connection into/);
  assert.equal(relationshipLine('A supplied relationship without final punctuation'), null);
  assert.equal(relationshipLine(''), null);
});

test('portrait focal points and subject overrides are shared; works keep their full composition', () => {
  for (const [name, category] of [['Cindy Sherman', 'Photography'], ['Alexander McQueen', 'Fashion']]) {
    assert.deepEqual(imagePresentation(name, category), { kind: 'portrait', fit: 'cover', position: '50% 20%' });
  }
  const mark = imagePresentation('MARK---RONSON', 'Music');
  assert.deepEqual(mark, { kind: 'portrait', fit: 'cover', position: '50% 0%' });
  assert.deepEqual(imagePresentation('Frank Ocean', 'Music'), mark);
  assert.deepEqual(imagePresentation('Ursula K. Le Guin', 'Books'), { kind: 'portrait', fit: 'cover', position: '50% 10%' });
  assert.deepEqual(imagePresentation('Tim Burton', 'Film'), { kind: 'portrait', fit: 'contain', position: '50% 20%' });
  // Inspected source: 960 x 1526, head within its upper 31%. All existing slots retain that region.
  for (const [width, height] of [[350, 200], [320, 200], [350, 309], [317.8, 447.8], [167, 148]]) {
    const scale = Math.max(width / 960, height / 1526);
    const visibleSourceHeight = height / scale;
    assert.ok(visibleSourceHeight / 1526 >= .31, `${width} x ${height}: face remains inside the top crop`);
  }
  for (const [name, category] of [['The Starry Night', 'Art'], ['Spirited Away', 'Film'], ['Blonde Cover', 'Photography'], ['Endless', 'Music']]) {
    assert.deepEqual(imagePresentation(name, category), { kind: 'work', fit: 'contain', position: '50% 50%' });
  }
  const painting = imagePresentation('A painting fixture', 'Art', { profile: {
    description: 'Painting by an artist', extract: 'This is a painting by a painter.' } });
  assert.equal(painting.fit, 'contain', 'mentioning an artist does not make an artwork a portrait');
});

test('editorial topic lines are single, distinctive sentences; connection lines describe the relationship', () => {
  for (const name of ['Frank Ocean', 'Tim Burton', 'Mark Ronson', 'Ursula K. Le Guin']) {
    const line = topicOneLiner(name);
    assert.equal(line, curatedTopicLine(name));
    assert.ok(validOneLiner(line), name + ': valid one-sentence line');
    assert.ok(line.split(/\s+/).length >= 8 && line.split(/\s+/).length <= 18);
  }
  for (const bad of ['Follow this connection into music.', 'Explore this artist’s work and discover a cultural topic.',
    'Tim Burton is an American film director and writer.', 'Tim Burton is  an American film director and writer.',
    'First sentence has enough words to appear valid. Here is a second.',
    'A '.repeat(40) + '.', '<script>Some potentially unsafe editorial text with enough words to pass.</script>']) assert.equal(validOneLiner(bad), false);
  const explanation = 'Danny Elfman composed the scores for Tim Burton’s Batman and Edward Scissorhands.';
  const connection = relationshipLine(explanation, null, 'Tim Burton', 'Danny Elfman');
  assert.ok(validOneLiner(connection));
  assert.match(connection, /Elfman.*Burton.*musical/);
  assert.notEqual(connection, topicOneLiner('Tim Burton'));
  assert.equal(relationshipLine('Influenced Tim Burton’s visual style and aesthetic.'), null);
  assert.equal(topicOneLiner('Unknown topic', 'Books', { profile: { extract: 'An unknown person.' } }), null);
  const supported = 'The work blends intimate storytelling with striking experiments in sound.';
  assert.equal(topicOneLiner('A sourced work', 'Music', { profile: { extract: supported } }), supported);
});

test('editorial fallback preserves quoted sentences and initials without Intl.Segmenter', () => {
  const original = Intl.Segmenter;
  try {
    Intl.Segmenter = undefined;
    for (const quoted of [
      '“A quiet record turns personal memories into an expansive imaginary landscape.”',
      '‘A quiet record turns personal memories into an expansive imaginary landscape.’'
    ]) {
      assert.deepEqual(editorialSentences(quoted), [quoted]);
      assert.equal(editorialLine(quoted), quoted);
    }
    const initials = 'Ursula K. Le Guin imagined other worlds to question our own.';
    assert.deepEqual(editorialSentences(initials), [initials]);
    assert.equal(validOneLiner(initials + ' Another sentence also has enough words to be considered complete.'), false);
  } finally {
    Intl.Segmenter = original;
  }
});

test('common negations do not become a positive curated collaboration line', () => {
  for (const explanation of [
    "Danny Elfman didn't compose music for Tim Burton's Batman in this synthetic example.",
    'Danny Elfman wasn’t credited as composer for Tim Burton’s Batman in this synthetic example.',
    'Danny Elfman refused to score Tim Burton’s Batman in this synthetic example.'
  ]) {
    assert.equal(relationshipLine(explanation, null, 'Tim Burton', 'Danny Elfman'), explanation);
  }
});
