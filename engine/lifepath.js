// Nova life path. You describe work, school, goals and where you live; this
// suggests three paths from the 46 BLS careers (keyword fit via O*NET, real
// median pay and outlook), starts a resume, and links to real job searches.
// Job links are search URLs built from a title and your location. Nothing is
// invented and nothing leaves the device.
import { extractProfile, matchCareers } from './resume-match.js';
import { cleanResume, isEmpty } from './resume.js';
import { eduRank } from './careers.js';

export const LP_KEY = 'gd.lifepath';
export const LP_NOTICE = 'Your answers stay on this device. Paths are a keyword match against BLS and O*NET data, not a prediction. Pay is the national median; local pay differs. Educational, not career advice.';
export const SCHOOL = Object.freeze([
  ['none', 'No diploma yet', ''], ['hs', 'High school or GED', 'High school diploma'], ['cert', 'Trade certificate or some college', 'Certificate'],
  ['assoc', 'Associate degree', 'Associate degree'], ['bach', 'Bachelor\'s degree', 'Bachelor\'s degree'], ['adv', 'Master\'s or higher', 'Master\'s degree'],
]);
export const GOALS = Object.freeze([
  ['pay', 'Earn more'], ['fast', 'Start soon'], ['growth', 'Growing field'], ['help', 'Help people'], ['hands', 'Hands-on work'], ['tech', 'Tech'], ['remote', 'Remote-friendly'],
]);
const GOAL_CATS = { help: ['health', 'education', 'service'], hands: ['trades', 'engineering'], tech: ['tech'] };
// O*NET-flavored remote-friendliness is not in our data, so "Remote-friendly"
// only nudges toward desk categories and adds remote job-search links.
const REMOTE_CATS = ['tech', 'business', 'creative', 'legal'];

const s = (x, n = 120) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '');
export function cleanLifePath(x) {
  const o = x && typeof x === 'object' ? x : {};
  const work = (Array.isArray(o.work) ? o.work : []).slice(0, 4).map((w) => ({ title: s(w?.title, 80), org: s(w?.org, 80), years: Number.isFinite(+w?.years) && +w.years >= 0 ? Math.min(50, Math.round(+w.years * 2) / 2) : null, did: s(w?.did, 400) })).filter((w) => w.title || w.did);
  return {
    work,
    school: SCHOOL.some(([k]) => k === o.school) ? o.school : 'hs',
    field: s(o.field, 80),
    enjoy: s(o.enjoy, 300),
    goals: [...new Set((Array.isArray(o.goals) ? o.goals : []).filter((g) => GOALS.some(([k]) => k === g)))],
    location: cleanLocation(o.location),
    updated: Number.isFinite(o.updated) ? o.updated : 0,
  };
}
export const cleanLocation = (x) => s(String(x ?? '').replace(/[^\p{L}\p{N} ,.'-]/gu, ''), 60);
export const hasAnswers = (lp) => { const c = cleanLifePath(lp); return !!(c.work.length || c.enjoy || c.field); };

const DUTY_SPLIT = /\s*(?:[\n;•]|\.\s+|,\s*(?:and\s+)?|\band\b)\s*/i;
// Answers -> a resume draft. Duties become bullets; placeholders stay visible
// so the resume checker asks for numbers instead of guessing them.
export function toResume(lp, { target = '' } = {}) {
  const c = cleanLifePath(lp);
  const edu = SCHOOL.find(([k]) => k === c.school)?.[2];
  const skills = [...new Set(c.work.flatMap((w) => w.did.split(DUTY_SPLIT)).map((x) => x.trim().replace(/\.$/, '')).filter((x) => x.length >= 3 && x.length <= 40 && x.split(' ').length <= 4 && !/^\w+ed$/i.test(x)).map((x) => x[0].toUpperCase() + x.slice(1)))].slice(0, 12);
  return cleanResume({
    contact: { location: c.location },
    target,
    headline: c.work[0]?.title || '',
    summary: '',
    exp: c.work.map((w) => ({ title: w.title, org: w.org, bullets: w.did.split(/\s*[\n;•]\s*|\.\s+/).map((b) => b.trim()).filter((b) => b.length > 2).map((b) => b[0].toUpperCase() + b.slice(1).replace(/\.$/, '')).slice(0, 5) })),
    edu: edu ? [{ degree: c.field && c.school !== 'hs' ? `${edu} in ${c.field}` : edu }] : [],
    skills,
  });
}
// Profile text for matching: the resume draft plus what they enjoy.
export function lifeProfile(lp) {
  const c = cleanLifePath(lp);
  const p = extractProfile(toResume(c), [c.enjoy, c.field].join(' \n '));
  const years = c.work.reduce((a, w) => a + (w.years || 0), 0);
  return { ...p, years: Math.max(p.years, Math.floor(years)) };
}

export function rankPaths(lp, careers, skillsDb) {
  const c = cleanLifePath(lp);
  const res = matchCareers(lifeProfile(c), careers, skillsDb, { top: 999 });
  const all = res.top;
  if (!all.length) return { all: [], current: null };
  const maxPay = Math.max(...all.map((m) => m.row.pay || 0)) || 1;
  const g = new Set(c.goals);
  for (const m of all) {
    let b = 0; const why = [];
    if (g.has('pay')) { b += 18 * (m.row.pay / maxPay); }
    if (g.has('fast')) { b += m.eduGap ? -8 * m.eduGap : 12; if (!m.eduGap) why.push('No extra degree needed'); }
    if (g.has('growth')) { b += 14 * Math.max(-0.3, Math.min(1, (m.row.growth || 0) / 20)); if (m.row.growth >= 10) why.push(`${m.row.growth}% job growth`); }
    for (const k of ['help', 'hands', 'tech']) if (g.has(k) && GOAL_CATS[k].includes(m.row.cat)) { b += 12; why.push(GOALS.find(([x]) => x === k)[1]); }
    if (g.has('remote') && REMOTE_CATS.includes(m.row.cat)) b += 6;
    m.rank = m.score + b; m.why = why;
  }
  all.sort((a, b) => b.rank - a.rank || b.row.pay - a.row.pay);
  return { all, current: res.current };
}

// Three distinct paths: one you could start now, one step up, one long game.
export function pickPaths(ranked) {
  const all = ranked?.all || [];
  const used = new Set();
  const take = (m, kind, label) => (m ? (used.add(m.soc), { kind, label, m }) : null);
  const now = all.find((m) => m.eduGap === 0) || all[0];
  const a = take(now, 'now', 'Start now');
  const payNow = now?.row.pay || 0;
  const up = all.find((m) => !used.has(m.soc) && m.row.pay > payNow * 1.08 && m.eduGap <= 2) || all.find((m) => !used.has(m.soc));
  const b = take(up, 'up', 'Step up');
  const top = all[0]?.score || 0;
  const cats = new Set([now?.row.cat, up?.row.cat]);
  const leapPool = all.filter((m) => !used.has(m.soc) && (cats.has(m.row.cat) || m.score >= Math.max(8, top * 0.5)));
  const leap = leapPool.sort((x, y) => y.row.pay * (1 + Math.max(0, y.row.growth || 0) / 100) - x.row.pay * (1 + Math.max(0, x.row.growth || 0) / 100))[0];
  const cc = take(leap || all.find((m) => !used.has(m.soc)), 'leap', 'Big leap');
  return [a, b, cc].filter(Boolean);
}

// ---------- job searches (links, never listings) ----------
const SEARCH = Object.freeze({
  '29-2061': 'LPN', '21-1012': 'school counselor', '25-2021': 'elementary school teacher', '47-2152': 'plumber', '49-9021': 'HVAC technician',
  '53-3032': 'CDL truck driver', '51-4121': 'welder', '33-3051': 'police officer', '17-3023': 'electrical engineering technician', '13-1161': 'marketing specialist',
  '29-2034': 'radiologic technologist', '15-1244': 'systems administrator', '27-1014': 'animator', '13-2051': 'financial analyst', '23-2011': 'paralegal',
  '15-1232': 'IT support specialist', '35-2014': 'line cook', '35-1011': 'chef', '15-1255': 'web designer', '13-2011': 'accountant', '13-2052': 'financial advisor',
  '29-1292': 'dental hygienist', '31-2021': 'physical therapist assistant', '29-1123': 'physical therapist', '31-9092': 'medical assistant', '29-2052': 'pharmacy technician',
  '49-9081': 'wind turbine technician', '11-3031': 'financial manager', '11-2021': 'marketing manager', '21-1013': 'counselor',
});
export function searchTitle(row) {
  if (!row) return '';
  if (SEARCH[row.soc]) return SEARCH[row.soc];
  const t = String(row.title || '').split(',')[0].trim().toLowerCase();
  return t.replace(/ies$/, 'y').replace(/([^s])s$/, '$1');
}
export function jobLinks(title, location = '', { remote = false } = {}) {
  const q = s(title, 80); const l = cleanLocation(location);
  if (!q) return [];
  const e = encodeURIComponent;
  const out = [
    { site: 'Indeed', url: `https://www.indeed.com/jobs?q=${e(q)}${l ? `&l=${e(l)}` : ''}` },
    { site: 'LinkedIn', url: `https://www.linkedin.com/jobs/search/?keywords=${e(q)}${l ? `&location=${e(l)}` : ''}` },
    { site: 'USAJobs', url: `https://www.usajobs.gov/Search/Results?k=${e(q)}${l ? `&l=${e(l)}` : ''}` },
  ];
  if (remote) out.push({ site: 'Indeed remote', url: `https://www.indeed.com/jobs?q=${e(q)}&l=Remote` });
  return out;
}
export const TRAIN = Object.freeze({
  training: { name: 'CareerOneStop training finder', url: 'https://www.careeronestop.org/FindTraining/find-training.aspx' },
  apprentice: { name: 'Apprenticeship.gov job finder', url: 'https://www.apprenticeship.gov/apprenticeship-job-finder' },
});
export function nextSteps(p, lp) {
  const c = cleanLifePath(lp); const m = p.m; const steps = [];
  const have = SCHOOL.findIndex(([k]) => k === c.school);
  if (m.eduGap > 0) steps.push({ text: `Training: this path usually asks for ${m.row.edu.toLowerCase()}${have >= 0 ? ` (you have ${SCHOOL[have][1].toLowerCase()})` : ''}.`, link: m.row.cat === 'trades' ? TRAIN.apprentice : TRAIN.training });
  else steps.push({ text: `You likely meet the usual education bar (${m.row.edu.toLowerCase()}).`, link: m.row.cat === 'trades' ? TRAIN.apprentice : null });
  if (m.gaps?.length) steps.push({ text: `Skills to build: ${m.gaps.slice(0, 3).map((g) => g.name).join(', ')}.` });
  steps.push({ text: 'Start a resume aimed at this path, then apply to a few local openings each week.' });
  return steps;
}
export { isEmpty as resumeIsEmpty, eduRank };

// Nova: "find a job in Tampa", "find me nursing jobs near 33602", "life path".
export function lifeIntent(text) {
  const t = String(text || '').toLowerCase();
  if (!/\b(life path|career path|find (me )?(a )?(new )?(job|work|career)s?|jobs? (near|in|around)|job hunt|what (job|career) (should|fits)|which (job|career)|change careers?|new career|hiring near)\b/.test(t)) return null;
  const loc = t.match(/\b(?:in|near|around)\s+([a-z0-9][a-z0-9 ,.'-]{1,40}?)(?:\s+(?:area|for|that|with|please)\b|[?!]|\.?\s*$)/);
  const title = t.match(/\bfind (?:me )?(?:an? )?(?:new )?([a-z][a-z ]{2,40}?) (?:jobs?|work|positions?)\b/);
  const STOP = new Set(['a', 'an', 'new', 'good', 'better', 'local', 'some', 'any', 'me', 'my', 'the', 'real', 'decent']);
  const tt = title ? title[1].split(' ').filter((w) => w && !STOP.has(w)).join(' ') : '';
  return { location: loc ? cleanLocation(loc[1]).replace(/\b\w/g, (ch) => ch.toUpperCase()).replace(/,\s*([a-z]{2})$/i, (_, st) => `, ${st.toUpperCase()}`) : '', title: tt.length >= 3 ? tt : '' };
}

// Start (or aim) a resume at a path. An existing resume is never wiped: only
// the target changes, and missing jobs, school and skills are added.
export function mergeIntoResume(existing, lp, target) {
  const draft = toResume(lp, { target });
  if (!existing || isEmpty(existing)) return draft;
  const r = cleanResume(existing);
  const haveJob = new Set(r.exp.map((e) => e.title.toLowerCase()));
  const skills = new Set(r.skills.map((x) => x.toLowerCase()));
  return cleanResume({
    ...r,
    target,
    contact: { ...r.contact, location: r.contact.location || draft.contact.location },
    exp: [...r.exp, ...draft.exp.filter((e) => e.title && !haveJob.has(e.title.toLowerCase()))],
    edu: r.edu.length ? r.edu : draft.edu,
    skills: [...r.skills, ...draft.skills.filter((x) => !skills.has(x.toLowerCase()))],
  });
}
