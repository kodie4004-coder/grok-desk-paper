// Grok Desk Nova proxy: a Cloudflare Worker that turns a user's words into one
// typed Nova action with a model, so the browser never holds a key.
//
// Default model: Workers AI through the AI binding. That needs no API key at
// all; on the Workers Free plan, usage past the free daily allocation simply
// fails (and the app falls back to its keyword engine), so it cannot bill.
// Optional: any OpenAI-compatible provider (Groq, OpenAI, xAI, Gemini's
// OpenAI endpoint) with LLM_API_KEY stored as a Worker secret.
//
// Guards: POST only, origin allow-list, 2 KB body cap, per-IP rate limit,
// real-money words blocked before the model is called, the model's answer
// checked against the action list, and no logging of what users type.
import { buildMessages, readModel, readRequest, RESPONSE_SCHEMA, PROMPT_VERSION } from '../../../engine/nova-prompt.js';

export const DEFAULT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

export function allowedOrigin(origin, env) {
  const list = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return origin && list.includes(origin) ? origin : null;
}
const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}) },
});

export async function callModel(messages, env) {
  if (env.LLM_API_KEY && env.LLM_BASE_URL) {
    const r = await fetch(`${env.LLM_BASE_URL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.LLM_API_KEY}` },
      body: JSON.stringify({ model: env.LLM_MODEL, messages, temperature: 0, max_tokens: 200, response_format: { type: 'json_object' } }),
    });
    if (!r.ok) throw new Error(`provider ${r.status}`);
    return { out: await r.json(), model: env.LLM_MODEL };
  }
  if (!env.AI) throw new Error('no model configured');
  const model = env.MODEL || DEFAULT_MODEL;
  const out = await env.AI.run(model, { messages, temperature: 0, max_tokens: 200, response_format: { type: 'json_schema', json_schema: RESPONSE_SCHEMA } });
  return { out, model };
}

export async function handle(request, env) {
  const origin = allowedOrigin(request.headers.get('origin'), env);
  if (request.method === 'OPTIONS') {
    if (!origin) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'Origin' } });
  }
  if (!origin) return json({ error: 'origin not allowed' }, 403, null);
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405, origin);
  const len = Number(request.headers.get('content-length') || 0);
  if (len > 2048) return json({ error: 'too large' }, 413, origin);
  if (env.LIMITER) {
    const ip = request.headers.get('cf-connecting-ip') || 'anon';
    const { success } = await env.LIMITER.limit({ key: `nova:${ip}` });
    if (!success) return json({ error: 'rate limited' }, 429, origin);
  }
  let body;
  try { const raw = await request.text(); if (raw.length > 2048) return json({ error: 'too large' }, 413, origin); body = JSON.parse(raw); } catch { return json({ error: 'bad json' }, 400, origin); }
  const req = readRequest(body);
  if (!req.ok) return json({ error: req.error }, 400, origin);
  if (req.blocked) return json({ type: 'blocked.real', args: {}, confidence: 1, v: PROMPT_VERSION }, 200, origin);
  try {
    const { out, model } = await callModel(buildMessages(req.text, req.hints), env);
    const action = readModel(out);
    if (!action) return json({ error: 'no action' }, 422, origin);
    return json({ ...action, model, v: PROMPT_VERSION }, 200, origin);
  } catch {
    return json({ error: 'model unavailable' }, 503, origin);
  }
}

export default { fetch: (request, env) => handle(request, env) };
