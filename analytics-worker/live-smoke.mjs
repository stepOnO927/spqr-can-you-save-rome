import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

const base = 'http://127.0.0.1:8787';
const origin = 'https://stepono927.github.io';
const admin = { Authorization: 'Bearer cloud-smoke-only' };

async function ready() {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const response = await fetch(base + '/');
      if (response.status === 404) return;
    } catch {}
    await delay(500);
  }
  throw new Error('Local Worker did not start within 60 seconds');
}

async function send(payload, requestOrigin = origin) {
  return fetch(base + '/api/session', {
    method: 'POST',
    headers: { Origin: requestOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

async function summary(channel = 'production') {
  const response = await fetch(base + '/admin/summary?channel=' + channel, { headers: admin });
  assert.equal(response.status, 200);
  return response.json();
}

await ready();

const id = randomUUID();
const initial = {
  sessionId: id,
  channel: 'production',
  sequence: 1,
  releaseVersion: 'cloud-smoke',
  context: { campaign: 'roman', civilization: 'caesar', difficulty: 'standard' },
  totals: { pageMs: 0, foregroundMs: 0, activeMs: 0, actions: 0 },
  turns: 0,
  events: [{ name: 'page_view', params: { campaign: 'roman' } }]
};
let response = await send(initial);
assert.equal(response.status, 200);
assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
assert.deepEqual(await response.json(), { ok: true });

const started = {
  ...initial,
  sequence: 2,
  gameStarted: true,
  totals: { pageMs: 100, foregroundMs: 100, activeMs: 100, actions: 1 },
  events: [{ name: 'game_start', params: { campaign: 'roman' } }]
};
response = await send(started);
assert.equal(response.status, 200);
assert.deepEqual(await response.json(), { ok: true });

let report = await summary();
assert.equal(report.totals.sessions, 1);
assert.equal(report.totals.starts, 1);
assert.equal(report.events.find(event => event.name === 'game_start')?.count, 1);
assert.equal(report.events.find(event => event.name === 'page_view')?.count, 1);
assert.equal(report.recent[0].version, 'cloud-smoke');

response = await send(started);
assert.equal(response.status, 200);
assert.deepEqual(await response.json(), { ok: true, ignored: true });
report = await summary();
assert.equal(report.events.find(event => event.name === 'game_start')?.count, 1);

const stageId = randomUUID();
response = await send({
  ...initial,
  sessionId: stageId,
  channel: 'staging',
  events: [{ name: 'turn_advanced', params: { campaign: 'roman' } }]
});
assert.equal(response.status, 200);
report = await summary('staging');
assert.equal(report.totals.sessions, 1);
assert.deepEqual(report.events.map(event => event.name), ['turn_advanced']);
report = await summary('production');
assert.equal(report.totals.sessions, 1);
assert.equal(report.events.some(event => event.name === 'turn_advanced'), false);

response = await send({ ...started, sequence: 3, channel: 'staging' });
assert.equal(response.status, 409);
response = await send(initial, 'https://foreign.example');
assert.equal(response.status, 403);
response = await fetch(base + '/admin/summary');
assert.equal(response.status, 401);
response = await fetch(base + '/admin', { headers: admin });
assert.equal(response.status, 200);
assert.match(await response.text(), /Recent anonymous sessions/);

response = await fetch(base + '/cdn-cgi/local/scheduled');
assert.equal(response.ok, true, 'Scheduled retention trigger failed');
await delay(250);
report = await summary('all');
assert.equal(report.totals.sessions, 2, 'Retention removed a current session');

console.log('Cloud VM Worker HTTP + D1 + scheduled retention smoke passed');
