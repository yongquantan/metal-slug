import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import scores from './api/scores.mjs';
import { createGameServer } from './server.mjs';

async function setup(t, options) {
  const server = createGameServer(options).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  async function share(player, score, room, expected = 200) {
    const response = await fetch(url + '/api/scores', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: url },
      body: JSON.stringify({ player, score, room }),
    });
    assert.equal(response.status, expected);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    return response.json();
  }
  return { url, share };
}

test('only the private server enables sharing; it serves game files, not repository data', async t => {
  const { url } = await setup(t);
  assert.match(await (await fetch(url)).text(), /data-endpoint="\.\/api\/scores"/);
  for (const path of ['board.css', 'board.mjs', 'main.mjs']) {
    assert.equal((await fetch(url + '/' + path)).status, 200);
  }
  for (const path of ['api/scores', '.git/config', 'server.mjs', 'game.test.mjs']) {
    assert.equal((await fetch(url + '/' + path)).status, 404);
  }
});

test('two players see the same personal bests, ranked with stable ties and no player keys', async t => {
  const { share } = await setup(t);
  const a = randomUUID(), b = randomUUID();
  const { room } = await share(a, 150, null);
  const first = await share(b, 500, room);
  assert.deepEqual(first.rows, [
    { name: 'Kestrel', score: 500, you: true },
    { name: 'Mako', score: 150, you: false },
  ]);
  const next = await share(a, 500, room);
  assert.equal(next.rows[0].you, true);
  await Promise.all([share(a, 1500, room), share(a, 300, room)]);
  const view = await share(b, 0, room);
  assert.deepEqual(view.rows.map(r => r.score), [1500, 500]);
  assert.equal(view.rows[1].you, true);
  const separate = await share(a, 100, null);
  assert.notEqual(separate.room, room);
  assert.deepEqual(separate.rows.map(r => r.score), [100]);
});

test('invalid or expired invites never create boards; active boards survive', async t => {
  let time = 0;
  const { share } = await setup(t, { now: () => time });
  const player = randomUUID();
  const { room } = await share(player, 0, null);
  await share(player, 0, undefined, 404);
  await share(player, 0, randomUUID(), 404);
  const day = 86400000;
  time = day - 1;
  await share(player, 150, room);
  time += day;
  await share(player, 150, room, 404);
});

test('rejects malformed scores, non-JSON bodies, oversized inputs and other origins', async t => {
  const { share, url } = await setup(t);
  for (const score of [-1, 0.5, '300', null, 1000000]) {
    await share(randomUUID(), score, null, 400);
  }
  await share('not an id', 0, null, 400);
  for (const [body, headers, expected] of [
    ['{}', { 'Content-Type': 'text/plain' }, 415],
    ['{', {}, 400],
    ['x'.repeat(513), {}, 413],
    ['{}', { Origin: 'https://example.org' }, 403],
  ]) {
    const res = await fetch(url + '/api/scores', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: url, ...headers }, body,
    });
    assert.equal(res.status, expected);
  }
});

test('Vercel handler checks origin and accepts parsed bodies, without leaking keys', async t => {
  const player = randomUUID();
  const host = 'game.example.org';
  const req = {
    method: 'POST', headers: { host, origin: 'https://other.example.org', 'content-type': 'application/json' },
    body: { player, score: 150, room: null },
  };
  const res = {
    setHeader() {},
    writeHead(status) { this.status = status; return this; },
    end(json) { this.body = JSON.parse(json); },
  };
  await scores(req, res);
  assert.equal(res.status, 403);
  req.headers.origin = 'https://' + host;
  process.env.UPSTASH_REDIS_REST_URL = 'https://storage.invalid';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'placeholder';
  let command;
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    command = JSON.parse(options.body);
    return Response.json({ result: [player, '150'] });
  });
  await scores(req, res);
  assert.equal(command[0], 'EVAL');
  assert.deepEqual(command.slice(2), [1, 'riptide:board:' + res.body.room, player, 150, 'create', 16]);
  assert.deepEqual(res.body.rows, [{ name: 'Mako', score: 150, you: true }]);
});

test('a full board still accepts improvements from its members', async t => {
  const { share } = await setup(t);
  const player = randomUUID();
  const { room } = await share(player, 0, null);
  for (let i = 1; i < 16; i++) await share(randomUUID(), 0, room);
  await share(randomUUID(), 0, room, 409);
  const { rows } = await share(player, 150, room);
  assert.equal(rows.length, 16);
  assert.equal(rows[0].score, 150);
});
