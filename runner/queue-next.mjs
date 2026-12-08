// Decide whether the snapshot chain should start another run.
// The Actions list sometimes omits the run that is asking. On
// 2026-11-19T02:09:20Z run 44441797302 logged queued=0 in_progress=0 while
// that step was still executing, the guard required in_progress==1, and the
// chain stopped on a green job.
//
// The opposite also happens. Run 47899683615 (workflow_dispatch,
// 2026-12-07T19:13:46Z) stayed "queued" in the run list for 19+ hours and
// "gh run cancel" answered that it was already completed. Every guard read it
// as a live successor and skipped, so the chain died after each pass until
// 2026-12-08T14:18Z. A queued-type row older than GHOST_MS is a ghost and is
// ignored. A real successor waits at most one 10-minute snapshot job.

export const ACTIVE_STATUSES = new Set(['queued', 'in_progress', 'waiting', 'pending', 'requested']);
export const WAITING_STATUSES = new Set(['queued', 'waiting', 'pending', 'requested']);
export const GHOST_MS = 30 * 60 * 1000;

function created(run) {
  const t = Date.parse(run?.createdAt || run?.created_at || '');
  return Number.isFinite(t) ? t : null;
}

/** A waiting row with a known age past GHOST_MS. Rows with no time stay active. */
export function isGhost(run, now = Date.now(), ghostMs = GHOST_MS) {
  if (!WAITING_STATUSES.has(run?.status)) return false;
  const t = created(run);
  return t != null && now - t > ghostMs;
}

/** @param {unknown} runs @param {unknown} selfId @param {number} [now] */
export function otherActive(runs, selfId, now = Date.now()) {
  const self = Number(selfId);
  if (!Array.isArray(runs) || !Number.isFinite(self)) throw new Error('run list is missing');
  return runs.filter((run) => Number(run.databaseId) !== self && ACTIVE_STATUSES.has(run.status) && !isGhost(run, now));
}

/** @param {unknown} runs @param {unknown} selfId @param {number} [now] */
export function decision(runs, selfId, now = Date.now()) {
  return otherActive(runs, selfId, now).length === 0 ? 'dispatch' : 'skip';
}

const invoked = process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href;
if (invoked) {
  const raw = await new Response(process.stdin).text();
  const runs = JSON.parse(raw);
  const now = Number(process.env.WATCH_NOW || Date.now());
  for (const run of runs) if (isGhost(run, now)) console.error(`${run.databaseId} ${run.status} ignored as a ghost (created ${run.createdAt})`);
  const others = otherActive(runs, process.argv[2], now);
  for (const run of others) console.error(`${run.databaseId} ${run.status}`);
  console.log(decision(runs, process.argv[2], now));
}
