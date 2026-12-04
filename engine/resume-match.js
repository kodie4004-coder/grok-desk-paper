// Nova career match. Runs on the device: reads skills, titles, years and
// education from a resume and scores them against the 46 BLS careers using
// O*NET 31.0 skills, knowledge, in-demand technology and job titles.
// The fit score is a keyword match, not a prediction of getting hired.
import { compact, yearsOfExperience } from './resume.js';
import { eduRank } from './careers.js';

export const MATCH_NOTICE = 'Fit is a keyword match between your resume and O*NET job profiles, not a prediction. Pay is the national median from BLS. Educational, not career or financial advice.';
export const TAKE_HOME = 0.75; // rough share of a raise left after federal, state and payroll taxes; an assumption, labeled in the UI
export const SAVE_SHARE = 0.5;

// Plain-language cues for each O*NET skill or knowledge area. These are search
// words, not data: they decide which O*NET elements a resume shows evidence of.
export const CUES = Object.freeze({
  Programming: ['programming', 'coding', 'code', 'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'software development', 'react', 'node', 'sql', 'scripting', 'developer'],
  Troubleshooting: ['troubleshoot', 'diagnos', 'debug', 'fix', 'root cause'],
  Repairing: ['repair', 'fix', 'replaced', 'rebuilt'],
  'Equipment Maintenance': ['maintenance', 'preventive', 'maintained equipment', 'service equipment'],
  Installation: ['install', 'set up', 'wired', 'mounted'],
  'Operation and Control': ['operate', 'operated', 'forklift', 'machine', 'equipment operation', 'drove', 'driving', 'cdl'],
  'Operations Monitoring': ['monitor', 'gauges', 'readings'],
  'Quality Control Analysis': ['quality', 'inspect', 'qa', 'testing', 'tested'],
  Speaking: ['present', 'public speaking', 'communicat', 'phone', 'calls', 'presentation'],
  'Active Listening': ['listen', 'customer service', 'counsel', 'intake', 'interview'],
  Writing: ['writ', 'report', 'document', 'content', 'copy', 'editing', 'newsletter'],
  'Reading Comprehension': ['research', 'review', 'read', 'procedures', 'manuals'],
  'Critical Thinking': ['analy', 'problem solv', 'critical', 'evaluat'],
  'Complex Problem Solving': ['problem solv', 'solution', 'resolve', 'resolved'],
  'Judgment and Decision Making': ['decision', 'judgment', 'prioritiz', 'triage'],
  'Social Perceptiveness': ['empath', 'patient', 'client relations', 'de-escalat', 'rapport'],
  'Service Orientation': ['customer service', 'service', 'guest', 'patient care', 'hospitality', 'resident', 'client'],
  Coordination: ['coordinat', 'schedul', 'logistic', 'dispatch', 'team'],
  'Management of Personnel Resources': ['supervis', 'managed staff', 'managed a team', 'managed team', 'hiring', 'hired', 'shift lead', 'team lead', 'led a team', 'led team'],
  'Management of Financial Resources': ['budget', 'financ', 'cost', 'p&l', 'revenue'],
  'Management of Material Resources': ['inventory', 'purchas', 'supply', 'supplies', 'ordering'],
  'Time Management': ['schedul', 'deadline', 'time management', 'on time', 'fast-paced'],
  Monitoring: ['monitor', 'track', 'compliance', 'audit'],
  Instructing: ['train', 'teach', 'tutor', 'mentor', 'coach', 'onboard', 'instruct'],
  'Learning Strategies': ['curriculum', 'lesson', 'training program'],
  Persuasion: ['sales', 'sell', 'sold', 'persuad', 'pitch', 'upsell', 'fundrais'],
  Negotiation: ['negotiat', 'contract'],
  Mathematics: ['math', 'accounting', 'calculat', 'statistic', 'bookkeep', 'measur', 'estimat'],
  Science: ['science', 'lab', 'biology', 'chemistry', 'clinical'],
  'Systems Analysis': ['systems', 'requirements', 'workflow'],
  'Systems Evaluation': ['evaluat', 'audit', 'kpi', 'metrics'],
  'Technology Design': ['design', 'ux', 'architect', 'prototype'],
  'Operations Analysis': ['process improvement', 'streamlin', 'efficien'],
  'Active Learning': ['learn', 'certif', 'course'],
  'Equipment Selection': ['tools', 'equipment'],
  'Customer and Personal Service': ['customer', 'client', 'guest', 'patient', 'resident', 'service'],
  'Building and Construction': ['construction', 'building', 'carpent', 'framing', 'drywall', 'remodel'],
  Mechanical: ['mechanic', 'mechanical', 'engine', 'hvac', 'machinery', 'hydraulic'],
  'Computers and Electronics': ['computer', 'software', 'network', 'electronic', 'it support', 'help desk', 'excel', 'windows', 'hardware'],
  'English Language': ['writing', 'editing', 'grammar', 'proofread'],
  'Administration and Management': ['manag', 'admin', 'operations', 'supervis'],
  'Administrative': ['data entry', 'filing', 'office', 'clerical', 'reception', 'scheduling'],
  'Medicine and Dentistry': ['medical', 'patient', 'clinical', 'nurs', 'dental', 'vital signs', 'emr', 'ehr'],
  'Sales and Marketing': ['sales', 'marketing', 'social media', 'campaign', 'brand', 'seo'],
  'Economics and Accounting': ['accounting', 'finance', 'bookkeep', 'payroll', 'invoice', 'quickbooks', 'reconcil'],
  'Education and Training': ['teach', 'train', 'tutor', 'classroom', 'lesson'],
  Psychology: ['counsel', 'psych', 'behavior', 'mental health'],
  'Law and Government': ['legal', 'law', 'compliance', 'regulation', 'court'],
  'Engineering and Technology': ['engineer', 'technical', 'cad', 'autocad'],
  Design: ['design', 'cad', 'autocad', 'layout', 'adobe', 'figma'],
  Transportation: ['driv', 'cdl', 'delivery', 'logistics', 'route', 'truck'],
  'Public Safety and Security': ['safety', 'security', 'osha', 'emergency', 'first aid', 'cpr'],
  'Production and Processing': ['manufactur', 'production', 'assembly', 'warehouse'],
  'Personnel and Human Resources': ['human resources', 'recruit', 'hiring', 'onboarding', 'payroll'],
  'Food Production': ['food', 'cook', 'kitchen', 'menu', 'prep'],
  'Therapy and Counseling': ['therapy', 'counsel', 'rehab'],
  'Communications and Media': ['media', 'social media', 'video', 'content', 'press'],
  'Fine Arts': ['art', 'illustrat', 'animation', 'drawing'],
  Biology: ['biology', 'lab'], Chemistry: ['chemistry', 'chemical'], Physics: ['physics', 'electrical theory'],
  Telecommunications: ['telecom', 'cabling', 'fiber'],
  Geography: ['gis', 'mapping'],
  'Sociology and Anthropology': ['community', 'social work'],
  'Philosophy and Theology': ['ministry'],
  'History and Archeology': ['history'],
  'Foreign Language': ['bilingual', 'spanish', 'french', 'translation'],
});
const GENERIC_TECH = /^(microsoft (office software|word|outlook|excel|windows|powerpoint|teams)|google (docs|workspace)|adobe acrobat|email software|web browser software|zoom)$/i;
const STOP = new Set(['and', 'or', 'of', 'the', 'a', 'an', 'in', 'for', 'to', 'with', 'at', 'i', 'ii', 'iii', 'senior', 'junior', 'jr', 'sr', 'lead', 'assistant', 'associate', 'staff', 'level', 'except', 'special', 'all', 'other']);
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
const stem = (w) => { let x = w; if (x.length > 5 && x.endsWith('ing')) x = x.slice(0, -3); else if (x.length > 4 && x.endsWith('ed')) x = x.slice(0, -2); if (x.length > 4 && x.endsWith('s') && !x.endsWith('ss')) x = x.slice(0, -1); if (x.length > 4 && x.endsWith('e')) x = x.slice(0, -1); return x; };
const toks = (s) => norm(s).split(' ').filter((w) => w && !STOP.has(w)).map(stem);
// Basic skills nearly every job lists; they are neither scored nor shown as gaps.
export const BASIC = new Set(['Reading Comprehension', 'Active Listening', 'Critical Thinking', 'Speaking', 'Active Learning', 'Judgment and Decision Making', 'Monitoring', 'Social Perceptiveness', 'Coordination', 'Time Management']);
// Title words that appear across many occupations count for less (inverse document frequency).
const IDF = new WeakMap();
function idfOf(db) {
  if (IDF.has(db)) return IDF.get(db);
  const df = new Map(); const occs = Object.values(db?.occ || {});
  for (const o of occs) for (const w of new Set(o.titles.flatMap(toks))) df.set(w, (df.get(w) || 0) + 1);
  const n = occs.length || 1;
  const f = (w) => Math.log(1 + n / (1 + (df.get(w) || 0)));
  IDF.set(db, f);
  return f;
}
const has = (text, cue) => (cue.length <= 3 || /[+#]/.test(cue) ? new RegExp(`(^|[^a-z0-9])${cue.replace(/[+#.]/g, '\\$&')}($|[^a-z0-9])`).test(text) : text.includes(cue));

export function eduOfResume(edu = []) {
  let best = 0, label = '';
  for (const e of edu) {
    const d = `${e.degree} ${e.school}`.toLowerCase();
    const expected = /expected|in progress|current/i.test(`${e.year} ${e.degree}`);
    let r = 0;
    if (/doctor|ph\.?\s?d|\bmd\b|\bjd\b|\bdds\b|\bpharm\.?d/.test(d)) r = 6;
    else if (/master|\bmba\b|\bm\.?s\b|\bm\.?a\b/.test(d)) r = 5;
    else if (/bachelor|\bb\.?s\b|\bb\.?a\b|\bbsn\b/.test(d)) r = 4;
    else if (/associate|\ba\.?a\.?s?\b/.test(d)) r = 3;
    else if (/certificate|certification|diploma(?! *high)|trade|vocational|apprentice|community college/.test(d) && !/high school/.test(d)) r = 2;
    else if (/high school|ged|diploma|secondary/.test(d)) r = 1;
    if (expected) r = Math.max(1, r - 1);
    if (r > best) { best = r; label = e.degree || e.school; }
  }
  return { rank: best, label };
}

// What the resume shows. Nothing here leaves the device.
export function extractProfile(resume, rawText = '') {
  const c = compact(resume);
  const text = norm([c.headline, c.summary, c.target, ...c.exp.flatMap((e) => [e.title, ...e.bullets]), ...c.skills, ...c.certs.map((x) => x.name), rawText].join(' \n '));
  return {
    titles: [...new Set([c.headline, ...c.exp.map((e) => e.title)].filter(Boolean))].slice(0, 6),
    target: c.target,
    skills: c.skills.slice(0, 40),
    certs: c.certs.map((x) => x.name).slice(0, 10),
    years: yearsOfExperience(c.exp),
    edu: eduOfResume(c.edu),
    text,
  };
}

function titleScore(titles, occTitles, careerTitle, idf = () => 1) {
  let best = 0;
  const pool = [careerTitle, ...occTitles];
  for (const t of titles) {
    const a = new Set(toks(t)); if (!a.size) continue;
    const wa = [...a].reduce((x, w) => x + idf(w), 0);
    for (const o of pool) {
      const b = new Set(toks(o)); if (!b.size) continue;
      const wb = [...b].reduce((x, w) => x + idf(w), 0);
      let inter = 0; for (const w of a) if (b.has(w)) inter += idf(w);
      const s = inter / Math.max(wa, wb);
      if (s > best) best = s;
    }
  }
  return Math.min(1, best);
}
const cueHit = (text, name) => (CUES[name] || [name.toLowerCase()]).some((cue) => has(text, cue));
const techHit = (text, tech) => { const n = norm(tech).replace(/ software$/, ''); if (has(text, n)) return true; const w = n.split(' '); if (w.length === 2 && w[0].length >= 4 && /^(systems|suite|platform|cloud|database|ehr)$/.test(w[1]) && has(text, w[0])) return true; const short = n.replace(/^(microsoft|adobe|google|autodesk|oracle|sap|ibm|apache|amazon web services aws|amazon)\s+/, ''); return short.length >= 3 && short !== n && has(text, short); };

export function scoreCareer(profile, row, occ, idf) {
  if (!occ) return null;
  const T = titleScore(profile.titles, occ.titles, row.title, idf);
  const sk = occ.skills.filter(([n]) => !BASIC.has(n));
  const skW = sk.reduce((a, [, v]) => a + v, 0) || 1;
  const skHit = sk.filter(([n]) => cueHit(profile.text, n));
  const S = skHit.reduce((a, [, v]) => a + v, 0) / skW;
  const knW = occ.knowledge.reduce((a, [, v]) => a + v, 0) || 1;
  const knHit = occ.knowledge.filter(([n]) => cueHit(profile.text, n));
  const K = knHit.reduce((a, [, v]) => a + v, 0) / knW;
  const techs = occ.tech.map((t) => ({ t, generic: GENERIC_TECH.test(t), hit: techHit(profile.text, t) }));
  const special = techs.filter((x) => !x.generic);
  const techPts = techs.reduce((a, x) => a + (x.hit ? (x.generic ? 0.25 : 1) : 0), 0);
  const Te = Math.min(1, techPts / Math.max(2, Math.min(5, special.length || 2)));
  const need = eduRank(row.edu);
  const have = profile.edu.rank || 0;
  const eduGap = have >= need ? 0 : need - have;
  const tgt = profile.target && norm(profile.target) === norm(row.title) ? 6 : 0;
  // With no skills data (one O*NET profile has none published) titles and tech carry the weight.
  const hasSk = sk.length > 0, hasKn = occ.knowledge.length > 0;
  const wT = 38, wS = hasSk ? 24 : 0, wK = hasKn ? 14 : 0, wTe = 24;
  const raw = (T * wT + S * wS + K * wK + Te * wTe) / (wT + wS + wK + wTe) * 100;
  const score = Math.max(0, Math.min(99, Math.round(raw + tgt - Math.min(18, eduGap * 6))));
  const gaps = [
    ...sk.filter(([n, v]) => v >= 3 && !skHit.some(([h]) => h === n)).slice(0, 3).map(([n]) => ({ kind: 'skill', name: n })),
    ...(occ.demand || []).filter((t) => !GENERIC_TECH.test(t) && !techHit(profile.text, t)).slice(0, 3).map((t) => ({ kind: 'tech', name: t })),
  ];
  return {
    soc: row.soc, row, score, title: T,
    matched: [...skHit.map(([n]) => n), ...knHit.map(([n]) => n), ...techs.filter((x) => x.hit && !x.generic).map((x) => x.t)].slice(0, 8),
    gaps, eduGap, eduNeed: row.edu,
  };
}

export function matchCareers(profile, careers, skillsDb, { top = 5 } = {}) {
  const rows = careers?.rows || [];
  const occ = skillsDb?.occ || {};
  const idf = idfOf(skillsDb);
  const all = rows.map((r) => scoreCareer(profile, r, occ[r.soc], idf)).filter(Boolean).sort((a, b) => b.score - a.score || b.row.pay - a.row.pay);
  // The closest title match is treated as "where you are now" for the raise math.
  const now = [...all].sort((a, b) => b.title - a.title)[0];
  return { top: all.slice(0, top), current: now && now.title >= 0.6 ? now : null, count: all.length };
}

// Money move from a match: the raise and what to do with it. Uses the
// person's own pay when they give it, otherwise the BLS median of their
// closest current title. No pay figure is ever made up.
export function raiseMove(match, { currentPay = null, current = null } = {}) {
  if (!match) return null;
  const base = Number.isFinite(currentPay) && currentPay > 0 ? { pay: currentPay, from: 'your pay' } : current ? { pay: current.row.pay, from: `the median for ${current.row.title.toLowerCase()}` } : null;
  if (!base) return { kind: 'unknown', target: match.row.pay };
  const raise = Math.round(match.row.pay - base.pay);
  if (raise <= 0) return { kind: 'none', target: match.row.pay, base, raise };
  const monthly = Math.round((raise * TAKE_HOME) / 12);
  return { kind: 'raise', target: match.row.pay, base, raise, monthly, save: Math.round(monthly * SAVE_SHARE) };
}

// Money lessons that go with a career move (ids from the Academy).
export function lessonsFor(match, move) {
  const ids = ['tax-brackets', 'budget-503020', 'retire-accounts', 'emergency-build'];
  if (match && match.eduGap > 0) ids.splice(1, 0, 'debt-payoff');
  if (move?.kind !== 'raise') ids.splice(ids.indexOf('tax-brackets'), 1);
  return [...new Set(ids)].slice(0, 4);
}

// An anonymized summary (skills, titles, years, education level only). No
// name, email, phone, address, links or employers, and under 2 KB.
export function anonSummary(profile) {
  const clean = (s) => String(s).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '').replace(/\+?\d[\d\s().-]{6,}\d/g, '').replace(/https?:\/\/\S+|www\.\S+|\S+\.(com|org|net|io|dev)\S*/gi, '').trim();
  const o = { titles: profile.titles.map(clean).filter(Boolean).slice(0, 4), skills: profile.skills.map(clean).filter(Boolean).slice(0, 20), years: profile.years, edu: profile.edu.rank };
  let s = JSON.stringify(o);
  while (s.length > 1800 && o.skills.length) { o.skills.pop(); s = JSON.stringify(o); }
  return s;
}

// Chat: does the person want the resume builder or a career match? Handled on
// the device before Nova's model is ever asked, so resume text never leaves.
export function resumeIntent(q) {
  const t = String(q || '').toLowerCase();
  if (/\b(import|upload|read|scan|analy[sz]e|check|review)\b.{0,20}\b(resume|cv|résumé)\b/.test(t)) return /\b(import|upload)\b/.test(t) ? 'import' : 'match';
  if (/\b(what|which|best|right|good)\b.{0,30}\b(careers?|jobs?|paths?|fields?|work)\b.{0,30}\b(fits?|suits?|match(es)?|for)\b.{0,8}\bme\b|\bcareer (match|fit)\b|\bmatch (me|my resume)\b|\bwhat should i do for (a )?(living|work|career)\b|\bcareer path for me\b/.test(t)) return 'match';
  if (/\b(build|make|write|create|start|fix|improve|update|need|redo)\b.{0,25}\b(resume|cv|résumé)\b|\bresume builder\b/.test(t)) return 'build';
  return null;
}
