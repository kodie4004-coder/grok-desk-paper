// Browser side of Nova's optional model. The keyword engine always runs
// first; the model is asked only when the words were not clearly understood,
// an endpoint is configured (nova-config.json), and the user has not turned it
// off. Whatever comes back goes through fromModel() (typed, ids checked,
// real-money block on the user's own words), then plan(), preview and Confirm.
import { interpret, fromModel, modelHints, isRealMoney } from './manager.js';

export const AI_KEY = 'gd.novaAi';
export const CONFIDENT = 0.85;
export const TIMEOUT_MS = 6000;

export function cleanEndpoint(x) {
  try { const u = new URL(String(x || '')); return u.protocol === 'https:' && !u.username && !u.password && !u.search ? u.href.replace(/\/$/, '') : ''; } catch { return ''; }
}
export function shouldAskModel(local, { endpoint = '', enabled = true, online = true } = {}) {
  if (!endpoint || !enabled || !online) return false;
  if (!local || local.type === 'blocked.real' || local.type === 'undo.last') return false;
  return (local.confidence ?? 0) < CONFIDENT;
}
export async function askModel(text, ctx, { endpoint, fetchImpl = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  if (!endpoint || typeof fetchImpl !== 'function') return null;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const r = await fetchImpl(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: String(text).slice(0, 300), hints: modelHints(ctx) }), signal: ctl?.signal, credentials: 'omit', cache: 'no-store' });
    if (!r?.ok) return null;
    return await r.json();
  } catch { return null; } finally { if (timer) clearTimeout(timer); }
}
// Pick the action. The model can only ever replace a weak keyword guess.
export function decide(local, modelJson, ctx, text) {
  if (isRealMoney(text)) return { ...interpret(text, ctx), via: 'rules' };
  if (!modelJson) return { ...local, via: 'rules' };
  const m = fromModel(modelJson, ctx, text);
  if (m.type === 'blocked.real') return m;
  if (m.type === 'help.show' && local.type !== 'help.show') return { ...local, via: 'rules' };
  if ((m.confidence ?? 0) < 0.4 && local.type !== 'help.show') return { ...local, via: 'rules' };
  return m;
}
export async function understand(text, ctx, opts = {}) {
  const local = interpret(text, ctx);
  if (!shouldAskModel(local, opts)) return { ...local, via: 'rules' };
  const j = await askModel(text, ctx, opts);
  return decide(local, j, ctx, text);
}
