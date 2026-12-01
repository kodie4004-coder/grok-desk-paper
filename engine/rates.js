// Rate board: parsers for the public, keyless sources and the trim the runner
// applies to DefiLlama. Every row carries its source, its date and a link.
// Educational: these are quotes, not advice, and past yields change.

export const SOURCES = Object.freeze({
  curve: { name: 'U.S. Treasury, daily par yield curve', url: 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve' },
  auctions: { name: 'Treasury FiscalData, auctions query', url: 'https://fiscaldata.treasury.gov/datasets/treasury-securities-auctions-data/' },
  ibond: { name: 'Treasury FiscalData, I bonds interest rates', url: 'https://fiscaldata.treasury.gov/datasets/i-bonds-interest-rates/' },
  cpi: { name: 'BLS CPI-U (CUUR0000SA0)', url: 'https://data.bls.gov/timeseries/CUUR0000SA0' },
  llama: { name: 'DefiLlama yields', url: 'https://defillama.com/yields' },
});

export const CURVE_URL = (yyyymm) => `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value_month=${yyyymm}`;
export const IBOND_URL = 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/od/i_bonds_interest_rates?sort=-earning_period_start&page[size]=1';
export const AUCTIONS_URL = 'https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/od/auctions_query?filter=security_type:eq:Bill&sort=-auction_date&page[size]=40&fields=security_term,auction_date,issue_date,high_investment_rate';
export const CPI_URL = 'https://api.bls.gov/publicAPI/v2/timeseries/data/CUUR0000SA0';
export const yyyymm = (d) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;

export const CURVE_TERMS = Object.freeze([
  ['BC_1MONTH', '1M', 1 / 12], ['BC_2MONTH', '2M', 2 / 12], ['BC_3MONTH', '3M', 0.25], ['BC_4MONTH', '4M', 4 / 12], ['BC_6MONTH', '6M', 0.5],
  ['BC_1YEAR', '1Y', 1], ['BC_2YEAR', '2Y', 2], ['BC_3YEAR', '3Y', 3], ['BC_5YEAR', '5Y', 5], ['BC_7YEAR', '7Y', 7],
  ['BC_10YEAR', '10Y', 10], ['BC_20YEAR', '20Y', 20], ['BC_30YEAR', '30Y', 30],
]);

// The Treasury XML feed for one month. Returns the newest day.
export function parseCurveXml(xml) {
  const entries = String(xml || '').split('<m:properties>').slice(1);
  let best = null;
  for (const e of entries) {
    const date = (e.match(/<d:NEW_DATE[^>]*>([^<]+)</) || [])[1];
    if (!date) continue;
    const points = [];
    for (const [tag, label, years] of CURVE_TERMS) {
      const m = e.match(new RegExp(`<d:${tag}[^>]*>([0-9.]+)<`));
      if (m) points.push({ term: label, years, rate: Number(m[1]) });
    }
    if (!points.length) continue;
    const day = date.slice(0, 10);
    if (!best || day > best.date) best = { date: day, points };
  }
  return best;
}
export const curveRate = (curve, term) => curve?.points?.find((p) => p.term === term)?.rate ?? null;

export function parseIbond(body) {
  const r = body?.data?.[0];
  if (!r || !Number.isFinite(Number(r.combined_rate))) return null;
  return { composite: Number(r.combined_rate), fixed: Number(r.fixed_rate), inflation: Number(r.semi_annual_inflation_rate), from: r.earning_period_start, to: r.earning_period_end };
}

// Newest result per bill term (auction results post after the auction).
export function parseAuctions(body) {
  const seen = new Map();
  for (const r of body?.data || []) {
    const rate = Number(r.high_investment_rate);
    if (!Number.isFinite(rate) || r.high_investment_rate === 'null' || seen.has(r.security_term)) continue;
    seen.set(r.security_term, { term: r.security_term, rate, auctioned: r.auction_date, issued: r.issue_date });
  }
  const weeks = (t) => { const m = String(t).match(/(\d+)-Week/); return m ? Number(m[1]) : 999; };
  return [...seen.values()].sort((a, b) => weeks(a.term) - weeks(b.term));
}

// CPI-U year over year from the BLS v2 series (newest month vs 12 months before).
export function parseCpi(body) {
  const rows = body?.Results?.series?.[0]?.data || [];
  const by = new Map(rows.filter((r) => /^M(0[1-9]|1[0-2])$/.test(r.period) && Number.isFinite(Number(r.value)) && Number(r.value) > 0).map((r) => [`${r.year}-${r.period.slice(1)}`, Number(r.value)]));
  const keys = [...by.keys()].sort();
  // BLS marks a missing month with "-" (October 2025 was never published), so
  // use the newest month that has a year-ago value.
  const yearAgo = (k) => { const [yy, mm] = k.split('-'); return `${Number(yy) - 1}-${mm}`; };
  const last = [...keys].reverse().find((k) => by.has(yearAgo(k)));
  if (!last) return null;
  const [y, m] = last.split('-');
  const prev = yearAgo(last);
  const name = rows.find((r) => `${r.year}-${r.period.slice(1)}` === last)?.periodName || m;
  return { yoy: (by.get(last) / by.get(prev) - 1) * 100, month: last, label: `${name} ${y}`, index: by.get(last) };
}

// ---- DefiLlama trim (runner) ----------------------------------------------------
// The pools endpoint is ~11 MB; the runner keeps the named staking pools the
// study cites plus the biggest single-asset stablecoin pools.
export const LLAMA_FEATURED = Object.freeze([
  { pool: '747c1d2a-c668-4682-b9f9-296708a3dd90', label: 'ETH staking (Lido stETH)', kind: 'staking' },
  { pool: '0e7d0722-9054-4907-8593-567b353c0900', label: 'SOL liquid staking (JitoSOL)', kind: 'staking' },
  { pool: '52bd72a7-9e81-4112-abb4-71673e8de9bf', label: 'SOL liquid staking (JupSOL)', kind: 'staking' },
  { pool: 'aa70268e-4b52-42bf-a116-608b370f9501', label: 'USDC lending (Aave v3, Ethereum)', kind: 'stable' },
]);
export function trimYields(pools, { now = new Date().toISOString(), topStable = 8, minTvl = 250e6 } = {}) {
  const list = Array.isArray(pools?.data) ? pools.data : Array.isArray(pools) ? pools : [];
  const pick = (p, extra) => ({ pool: p.pool, project: p.project, chain: p.chain, symbol: p.symbol, apy: Number(p.apy), apyBase: p.apyBase == null ? null : Number(p.apyBase), apyReward: p.apyReward == null ? null : Number(p.apyReward), tvlUsd: Math.round(p.tvlUsd || 0), ...extra });
  const byId = new Map(list.map((p) => [p.pool, p]));
  const featured = LLAMA_FEATURED.map((f) => byId.get(f.pool) && pick(byId.get(f.pool), { label: f.label, kind: f.kind })).filter(Boolean);
  const ids = new Set(featured.map((f) => f.pool));
  const stables = list.filter((p) => p.stablecoin && p.exposure === 'single' && (p.tvlUsd || 0) >= minTvl && Number.isFinite(Number(p.apy)) && !p.outlier && !ids.has(p.pool))
    .sort((a, b) => b.tvlUsd - a.tvlUsd).slice(0, topStable).map((p) => pick(p, { label: `${p.symbol} (${p.project}, ${p.chain})`, kind: 'stable' }));
  return { schema: 'grokdesk.yields.v1', fetchedAt: now, source: SOURCES.llama.name, url: 'https://yields.llama.fi/pools', note: 'Trimmed by the runner: the staking pools the study cites and the largest single-asset stablecoin pools (TVL $250M+). APY changes daily. Smart-contract and depeg risk; no FDIC.', featured, stables };
}

// ---- the board ---------------------------------------------------------------------
// Rows for "where cash sits", newest live data first, each with its source.
export function boardRows({ curve = null, ibond = null, curated = null, yields = null } = {}) {
  const rows = [];
  const t3 = curveRate(curve, '3M');
  if (t3 != null) rows.push({ id: 't3m', name: '3-month T-bill', rate: t3, kind: 'cash', risk: 'U.S. government; state-tax-free', asOf: curve.date, source: SOURCES.curve.name, url: SOURCES.curve.url, live: true });
  const t1 = curveRate(curve, '1Y');
  if (t1 != null) rows.push({ id: 't1y', name: '1-year T-bill', rate: t1, kind: 'cash', risk: 'U.S. government; state-tax-free', asOf: curve.date, source: SOURCES.curve.name, url: SOURCES.curve.url, live: true });
  if (ibond) rows.push({ id: 'ibond', name: `I bond (fixed ${ibond.fixed.toFixed(2)}%)`, rate: ibond.composite, kind: 'cash', risk: 'Inflation-protected; locked 1 year', asOf: ibond.from, source: SOURCES.ibond.name, url: SOURCES.ibond.url, live: true });
  for (const r of curated?.rows || []) if (r.kind === 'cash') rows.push({ ...r, live: false });
  for (const y of yields?.featured || []) rows.push({ id: y.pool, name: y.label, rate: y.apy, kind: y.kind === 'staking' ? 'crypto' : 'stable', risk: y.kind === 'staking' ? 'Crypto price risk dominates the yield' : 'Smart-contract and depeg risk; no FDIC', asOf: String(yields.fetchedAt).slice(0, 10), source: SOURCES.llama.name, url: `https://defillama.com/yields/pool/${y.pool}`, live: true });
  return rows;
}
// Real (after-inflation) rate, for the "vs inflation" chip.
export const realRate = (nominal, cpiYoy) => (Number.isFinite(nominal) && Number.isFinite(cpiYoy) ? ((1 + nominal / 100) / (1 + cpiYoy / 100) - 1) * 100 : null);
