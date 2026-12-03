// Round 10: Nova's optional AI model path (Cloudflare Worker proxy).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as M from '../engine/manager.js';
import { buildMessages, readModel, readRequest, systemPrompt, RESPONSE_SCHEMA, MAX_TEXT } from '../engine/nova-prompt.js';
import { shouldAskModel, askModel, decide, understand, cleanEndpoint } from '../engine/nova-ai.js';
import { handle, allowedOrigin } from '../worker/nova-proxy/src/index.js';

const NOW = Date.parse('2026-12-03T15:00:00Z');
const ctx = { now: NOW, goals: [{ id: 'g1', name: 'Trip', target: 2000, saved: 100, source: 'manual' }], portfolios: [{ id: 'p1', name: 'Core' }], bots: ['momentum'], coins: [{ symbol: 'WIF', ca: 'abc123' }] };
const ORIGIN = 'https://kodie4004-coder.github.io';
const env = (over = {}) => ({ ALLOWED_ORIGINS: ORIGIN, AI: { run: async () => ({ response: { type: 'goal.create', args: { name: 'Emergency', target: 3000 }, confidence: 0.9 } }) }, ...over });
const req = (body, { origin = ORIGIN, method = 'POST' } = {}) => new Request('https://w.example/', { method, headers: { origin, 'content-type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body) : undefined });

test('sanitizeArgs keeps declared typed keys and rejects unknown ids/tabs', () => {
  const a = M.sanitizeArgs('goal.create', { name: 'Car', target: '5000', evil: 'x' }, ctx);
  assert.equal(a.evil, undefined);
  assert.equal(a.target, 5000);
  assert.equal(M.sanitizeArgs('nav.open', { tab: 'wallet' }, ctx), null);
  assert.equal(M.sanitizeArgs('goal.update', { id: 'nope', add: 5 }, ctx), null);
  assert.equal(M.sanitizeArgs('follow.bot', { id: 'not-a-bot' }, ctx).id, null, 'unknown bot id dropped');
  assert.equal(M.plan({ type: 'follow.bot', args: { id: null, on: true } }, ctx).ok, false, 'so Nova asks which bot');
});

test('fromModel blocks real money from the user words even if the model says otherwise', () => {
  const r = M.fromModel({ type: 'goal.create', args: { name: 'x', target: 10 }, confidence: 1 }, ctx, 'buy 2 SOL with my real wallet');
  assert.equal(r.type, 'blocked.real');
  assert.equal(M.fromModel({ type: 'wire.money', args: {} }, ctx, 'hello').type, 'help.show');
  const ok = M.fromModel({ type: 'goal.update', args: { id: 'g1', add: 100 }, confidence: 0.8 }, ctx, 'toss 100 at the trip');
  assert.equal(ok.type, 'goal.update');
  assert.equal(ok.via, 'model');
  assert.ok(M.plan(ok, ctx).ok, 'model actions still go through plan()');
});

test('modelHints carries names and ids only, never balances', () => {
  const h = JSON.stringify(M.modelHints({ ...ctx, goals: [{ id: 'g1', name: 'Trip', target: 2000, saved: 1234 }] }));
  assert.doesNotMatch(h, /1234|2000/);
  assert.match(h, /Trip/);
});

test('prompt is built from INTENT_SCHEMA and JSON schema excludes blocked.real', () => {
  const s = systemPrompt({});
  for (const a of M.INTENT_SCHEMA.filter((x) => x.type !== 'blocked.real')) assert.ok(s.includes(a.type), a.type);
  assert.ok(!RESPONSE_SCHEMA.properties.type.enum.includes('blocked.real'));
  assert.equal(buildMessages('x'.repeat(900))[1].content.length, MAX_TEXT);
});

test('readModel accepts Workers AI and OpenAI shapes, rejects junk', () => {
  assert.equal(readModel({ response: { type: 'help.show', args: {}, confidence: 0.2 } }).type, 'help.show');
  assert.equal(readModel({ choices: [{ message: { content: '```json\n{"type":"brief.today","args":{},"confidence":0.9}\n```' } }] }).type, 'brief.today');
  assert.equal(readModel({ response: 'no json here' }), null);
  assert.equal(readModel({ response: { type: 'send.wire', args: {} } }), null);
  assert.equal(readModel({ response: { type: 'blocked.real', args: {} } }), null);
});

test('readRequest trims text, filters hints, flags real money', () => {
  assert.equal(readRequest({}).ok, false);
  const r = readRequest({ text: ' hi ', hints: { goals: [{ id: 'g1', name: 'Trip' }, { id: '<script>', name: 'x' }], today: 'bad' } });
  assert.equal(r.text, 'hi');
  assert.equal(r.hints.goals.length, 1);
  assert.equal(r.hints.today, null);
  assert.equal(readRequest({ text: 'connect my coinbase and buy' }).blocked, true);
});

test('worker: origin, method, size, rate limit', async () => {
  assert.equal(allowedOrigin('https://evil.example', env()), null);
  assert.equal((await handle(req({ text: 'hi' }, { origin: 'https://evil.example' }), env())).status, 403);
  assert.equal((await handle(req(null, { method: 'GET' }), env())).status, 405);
  assert.equal((await handle(new Request('https://w.example/', { method: 'OPTIONS', headers: { origin: ORIGIN } }), env())).status, 204);
  assert.equal((await handle(req({ text: 'x'.repeat(3000) }), env())).status, 413);
  const limited = await handle(req({ text: 'hi' }), env({ LIMITER: { limit: async () => ({ success: false }) } }));
  assert.equal(limited.status, 429);
});

test('worker: real money never reaches the model; good answers pass through', async () => {
  let called = 0;
  const e = env({ AI: { run: async () => { called++; return { response: { type: 'goal.create', args: {}, confidence: 1 } }; } } });
  const b = await (await handle(req({ text: 'withdraw $500 to my bank' }), e)).json();
  assert.equal(b.type, 'blocked.real');
  assert.equal(called, 0);
  const r = await handle(req({ text: 'save 3 grand for emergencies' }), env());
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal((await r.json()).type, 'goal.create');
  const bad = await handle(req({ text: 'hi' }), env({ AI: { run: async () => ({ response: { type: 'rm -rf' } }) } }));
  assert.equal(bad.status, 422);
  const down = await handle(req({ text: 'hi' }), env({ AI: { run: async () => { throw new Error('quota'); } } }));
  assert.equal(down.status, 503);
});

test('worker: OpenAI-compatible provider uses the secret only in the auth header', async () => {
  const seen = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => { seen.push({ url, init }); return new Response(JSON.stringify({ choices: [{ message: { content: '{"type":"brief.today","args":{},"confidence":0.9}' } }] })); };
  try {
    const r = await handle(req({ text: 'how am i doing' }), env({ AI: undefined, LLM_API_KEY: 'test-secret', LLM_BASE_URL: 'https://api.example/v1', LLM_MODEL: 'm' }));
    const body = await r.json();
    assert.equal(body.type, 'brief.today');
    assert.doesNotMatch(JSON.stringify(body), /test-secret/);
    assert.equal(seen[0].init.headers.authorization, 'Bearer test-secret');
  } finally { globalThis.fetch = real; }
});

test('client: keyword engine unless endpoint set, AI on, and words unclear', async () => {
  const strong = M.interpret('set a goal of $3000 for emergency fund', ctx);
  assert.equal(shouldAskModel(strong, { endpoint: '' }), false);
  assert.equal(shouldAskModel({ type: 'help.show', confidence: 0.2 }, { endpoint: 'https://x', enabled: false }), false);
  assert.equal(shouldAskModel({ type: 'blocked.real', confidence: 0.2 }, { endpoint: 'https://x' }), false);
  assert.equal(shouldAskModel({ type: 'help.show', confidence: 0.2 }, { endpoint: 'https://x' }), true);
  const noCall = await understand('blah', ctx, { endpoint: '', fetchImpl: () => { throw new Error('should not fetch'); } });
  assert.equal(noCall.via, 'rules');
});

test('client: falls back to keywords on failure, uses model when it helps', async () => {
  const fail = await understand('toss a hundy at the vacay fund', ctx, { endpoint: 'https://x', fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal(fail.via, 'rules');
  const good = await understand('toss a hundy at the vacay fund', ctx, { endpoint: 'https://x', fetchImpl: async (u, init) => { assert.equal(init.credentials, 'omit'); return new Response(JSON.stringify({ type: 'goal.update', args: { id: 'g1', add: 100 }, confidence: 0.8 })); } });
  assert.equal(good.type, 'goal.update');
  assert.equal(good.via, 'model');
  const sneaky = decide({ type: 'help.show', confidence: 0.1 }, { type: 'goal.create', args: { name: 'x', target: 1 }, confidence: 1 }, ctx, 'send real money from my wallet');
  assert.equal(sneaky.type, 'blocked.real');
  assert.equal(await askModel('x', ctx, { endpoint: 'https://x', fetchImpl: async () => new Response('', { status: 500 }) }), null);
});

test('endpoint must be plain https with no credentials or query', () => {
  assert.equal(cleanEndpoint('http://x.workers.dev'), '');
  assert.equal(cleanEndpoint('https://u:p@x.workers.dev'), '');
  assert.equal(cleanEndpoint('https://x.workers.dev/?key=abc'), '');
  assert.equal(cleanEndpoint('https://grok-desk-nova.k.workers.dev/'), 'https://grok-desk-nova.k.workers.dev');
  const cfg = JSON.parse(readFileSync(new URL('../nova-config.json', import.meta.url), 'utf8'));
  assert.equal(typeof cfg.endpoint, 'string');
});

test('no API keys or secrets in shipped client or worker files', () => {
  const root = new URL('..', import.meta.url).pathname;
  const files = ['app.js', 'nova-config.json', 'worker/nova-proxy/wrangler.toml', ...readdirSync(join(root, 'engine')).map((f) => `engine/${f}`), ...readdirSync(join(root, 'worker/nova-proxy/src')).map((f) => `worker/nova-proxy/src/${f}`)];
  for (const f of files) {
    if (!statSync(join(root, f)).isFile()) continue;
    const s = readFileSync(join(root, f), 'utf8');
    assert.doesNotMatch(s, /\b(sk-[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}|xai-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,})/, f);
  }
});
