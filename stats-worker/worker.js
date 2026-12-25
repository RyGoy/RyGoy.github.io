// The site's visitor statistics for /stats/ (README.md).
//
// GET /me answers the visitor with what their own request told Cloudflare: their IP address and what Cloudflare
// reads from it (country, region, city, time zone, network), and what their browser sends (its name, languages). It
// is written back to them alone, never kept or logged here, and only the site's pages may read it (CORS).
//
// POST /count, with "save", "saved" or "load" as its body, adds one to the presses of "Save a copy" on /bookmarks/, the files the browser
// confirmed it wrote (only some can), or the copies loaded;
// GET /counts?range= answers with the counts, for the period and in all. The number per hour is all that is kept (CopyCounter).
//
// GET /?range=1d|7d|30d answers with the Web Analytics
// totals for that period as JSON: visits and page views, over time, and the top pages, referrers, countries,
// browsers, operating systems and device types. Totals only: Web Analytics keeps nothing about single visitors.
// Each answer is kept for five minutes (in memory, since the Cache API does nothing on workers.dev), so a busy page
// asks Cloudflare's API at most once per period every five minutes per Worker instance.

export const RANGES = { '1d': 1, '7d': 7, '30d': 30 };
const FRESH = 5 * 60 * 1000;
const TOP = 12;
const LISTS = {
  paths: 'requestPath',
  referrers: 'refererHost',
  countries: 'countryName',
  browsers: 'userAgentBrowser',
  systems: 'userAgentOS',
  devices: 'deviceType',
};
const kept = new Map();

const json = (body, status = 200, maxAge = 300) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': `public, max-age=${status === 200 ? maxAge : 0}`,
  },
});

// The GraphQL query for one period. The values are written into it (no variables): times are ISO strings made here
// and the site tag is checked to be hex, so nothing from the request reaches it.
export function query(account, site, from, to, days) {
  const filter = `{ AND: [{ datetime_geq: "${from}", datetime_leq: "${to}" }, { siteTag: "${site}" }, { bot: 0 }] }`;
  const step = days === 1 ? 'datetimeHour' : 'date';
  const group = (alias, extra) => `${alias}: rumPageloadEventsAdaptiveGroups(filter: ${filter}, ${extra}) { count sum { visits } }`;
  const lists = Object.entries(LISTS).map(([alias, dim]) =>
    `${alias}: rumPageloadEventsAdaptiveGroups(filter: ${filter}, limit: ${TOP}, orderBy: [sum_visits_DESC]) { count sum { visits } dimensions { name: ${dim} } }`);
  return `{ viewer { accounts(filter: { accountTag: "${account}" }) {
    ${group('totals', 'limit: 1')}
    series: rumPageloadEventsAdaptiveGroups(filter: ${filter}, limit: 1000, orderBy: [${step}_ASC]) { count sum { visits } dimensions { t: ${step} } }
    ${lists.join('\n    ')}
  } } }`;
}

// Cloudflare's answer, as the page wants it.
export function shape(data, range, from, to) {
  const a = data?.viewer?.accounts?.[0] ?? {};
  const row = (g) => ({ visits: g.sum?.visits ?? 0, views: g.count ?? 0 });
  const out = {
    range, from, to, updated: new Date().toISOString(),
    totals: a.totals?.[0] ? row(a.totals[0]) : { visits: 0, views: 0 },
    series: (a.series ?? []).map((g) => ({ t: g.dimensions.t, ...row(g) })),
  };
  for (const key of Object.keys(LISTS)) out[key] = (a[key] ?? []).map((g) => ({ name: g.dimensions.name || '', ...row(g) }));
  return out;
}

// Pages allowed to read /me: the site, and a local preview.
export const ownSite = (origin) => /^https:\/\/thetenderforlaw\.com$|^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin || '');

export function me(request) {
  const cf = request.cf ?? {};
  const h = request.headers;
  const body = {
    ip: h.get('CF-Connecting-IP') || '',
    country: cf.country || '', region: cf.region || '', city: cf.city || '', postalCode: cf.postalCode || '',
    latitude: cf.latitude || '', longitude: cf.longitude || '', timezone: cf.timezone || '',
    network: cf.asOrganization || '', asn: cf.asn || '', datacentre: cf.colo || '',
    browser: h.get('User-Agent') || '', languages: h.get('Accept-Language') || '',
    protocol: cf.httpProtocol || '', tls: cf.tlsVersion || '',
  };
  const origin = h.get('Origin');
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (ownSite(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return new Response(JSON.stringify(body), { headers });
}

const KINDS = ['save', 'saved', 'load'];

// The counts, in a Durable Object (one, so no two presses are lost to each other): a row per hour and kind, and one for all time.
export class CopyCounter {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS copies (hour TEXT, kind TEXT, n INTEGER NOT NULL, PRIMARY KEY (hour, kind)) WITHOUT ROWID');
  }

  async fetch(request) {
    const { kind, hour, from } = await request.json();
    if (kind) {
      for (const h of [hour, 'all']) this.sql.exec('INSERT INTO copies VALUES (?, ?, 1) ON CONFLICT (hour, kind) DO UPDATE SET n = n + 1', h, kind);
      return new Response(null, { status: 204 });
    }
    const out = Object.fromEntries(KINDS.map((k) => [k, { period: 0, all: 0 }]));
    // 'all' sorts after every hour, so it is asked for by itself.
    for (const row of this.sql.exec("SELECT kind, SUM(n) AS n FROM copies WHERE hour >= ? AND hour < 'a' GROUP BY kind", from)) out[row.kind].period = row.n;
    for (const row of this.sql.exec("SELECT kind, n FROM copies WHERE hour = 'all'")) out[row.kind].all = row.n;
    return Response.json(out);
  }
}

const counter = (env, body) => env.COPIES.get(env.COPIES.idFromName('copies')).fetch('https://copies/', { method: 'POST', body: JSON.stringify(body) });

// Only a page of the site counts (COUNT_ORIGIN in wrangler.toml): a local preview does not. The limit is on all presses
// together, so no visitor's address is used or kept.
async function count(request, env) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!env.COPIES || request.headers.get('Origin') !== env.COUNT_ORIGIN) return new Response(null, { status: 403, headers });
  const kind = Number(request.headers.get('Content-Length') || 0) > 8 ? '' : await request.text();
  if (!KINDS.includes(kind)) return new Response(null, { status: 400, headers });
  if (env.COUNT_LIMIT && !(await env.COUNT_LIMIT.limit({ key: kind })).success) return new Response(null, { status: 429, headers });
  try { await counter(env, { kind, hour: new Date().toISOString().slice(0, 13) }); } catch { return new Response(null, { status: 503, headers }); }
  return new Response(null, { status: 204, headers });
}

async function counts(url, env) {
  if (!env.COPIES) return json({ error: 'The copies are not counted yet.' }, 503);
  const range = RANGES[url.searchParams.get('range')] ? url.searchParams.get('range') : '7d';
  try {
    const res = await counter(env, { from: new Date(Date.now() - RANGES[range] * 86400000).toISOString().slice(0, 13) });
    return json({ range, ...(await res.json()) }, 200, 60);
  } catch {
    return json({ error: 'The counts could not be read.' }, 503);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/me') return me(request);
    if (request.method === 'POST' && url.pathname === '/count') return count(request, env);
    if (request.method === 'GET' && url.pathname === '/counts') return counts(url, env);
    if (request.method === 'OPTIONS') return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET' } });
    if (request.method !== 'GET') return json({ error: 'GET only' }, 405);
    if (!env.CF_API_TOKEN || !/^[0-9a-f]{32}$/.test(env.ACCOUNT_ID || '') || !/^[0-9a-f]{32}$/.test(env.SITE_TAG || '')) {
      return json({ error: 'The statistics are not set up yet.' }, 503);
    }
    const range = RANGES[url.searchParams.get('range')] ? url.searchParams.get('range') : '7d';
    const hit = kept.get(range);
    if (hit && Date.now() - hit.at < FRESH) return json(hit.body, 200, Math.ceil((FRESH - (Date.now() - hit.at)) / 1000));

    const days = RANGES[range];
    const now = new Date();
    const to = now.toISOString();
    const from = new Date(now.getTime() - days * 86400000).toISOString();
    let res;
    try {
      res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query(env.ACCOUNT_ID, env.SITE_TAG, from, to, days) }),
      });
    } catch {
      return json({ error: 'Cloudflare could not be reached.' }, 502);
    }
    const answer = await res.json().catch(() => null);
    if (!res.ok || !answer || answer.errors?.length) {
      // Cloudflare's own message (never the token), so a fault can be found from the page or with curl.
      return json({ error: 'Cloudflare refused the query.', detail: (answer?.errors ?? []).map((e) => e.message).slice(0, 3) }, 502);
    }
    const body = shape(answer.data, range, from, to);
    kept.set(range, { at: Date.now(), body });
    return json(body);
  },
};
