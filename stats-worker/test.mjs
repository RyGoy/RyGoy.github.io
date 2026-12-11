// node test.mjs: the Worker against a stand-in for Cloudflare's GraphQL API.
import assert from 'node:assert/strict';
import worker, { query } from './worker.js';

const env = { CF_API_TOKEN: 'secret', ACCOUNT_ID: 'a'.repeat(32), SITE_TAG: 'b'.repeat(32) };
let asked = 0;
let sent;
globalThis.fetch = async (url, init) => {
  asked++;
  sent = { url, init };
  const g = (name, visits, count) => ({ count, sum: { visits }, dimensions: { name } });
  return new Response(JSON.stringify({ data: { viewer: { accounts: [{
    totals: [{ count: 30, sum: { visits: 12 } }],
    series: [{ count: 10, sum: { visits: 4 }, dimensions: { t: '2026-12-10' } }, { count: 20, sum: { visits: 8 }, dimensions: { t: '2026-12-11' } }],
    paths: [g('/', 9, 20), g('/library/', 3, 10)],
    referrers: [g('', 7, 15), g('www.facebook.com', 5, 15)],
    countries: [g('Canada', 10, 25)], browsers: [g('Chrome', 12, 30)], systems: [g('Windows', 12, 30)], devices: [g('desktop', 12, 30)],
  }] } } }), { headers: { 'Content-Type': 'application/json' } });
};

// Not set up: no call to Cloudflare.
let r = await worker.fetch(new Request('https://w/?range=7d'), {});
assert.equal(r.status, 503);
assert.equal(asked, 0);

r = await worker.fetch(new Request('https://w/?range=30d'), env);
assert.equal(r.status, 200);
assert.equal(r.headers.get('Access-Control-Allow-Origin'), '*');
const body = await r.json();
assert.equal(body.range, '30d');
assert.deepEqual(body.totals, { visits: 12, views: 30 });
assert.equal(body.series.length, 2);
assert.deepEqual(body.paths[0], { name: '/', visits: 9, views: 20 });
assert.equal(body.referrers[0].name, '');
assert.equal(sent.init.headers.Authorization, 'Bearer secret');
assert.match(JSON.parse(sent.init.body).query, /siteTag: "b{32}"/);
assert.match(JSON.parse(sent.init.body).query, /orderBy: \[date_ASC\]/);
assert.ok(!JSON.stringify(body).includes('secret'));

// Kept for five minutes: the same period again asks nothing.
await worker.fetch(new Request('https://w/?range=30d'), env);
assert.equal(asked, 1);
// An unknown period falls back to seven days; one day goes by the hour.
r = await worker.fetch(new Request('https://w/?range=nope'), env);
assert.equal((await r.json()).range, '7d');
assert.match(query('a', 'b', 'x', 'y', 1), /datetimeHour_ASC/);
assert.equal((await worker.fetch(new Request('https://w/', { method: 'POST' }), env)).status, 405);

// Cloudflare's error is passed on, without the token.
globalThis.fetch = async () => new Response(JSON.stringify({ errors: [{ message: 'unknown field' }] }), { status: 200 });
r = await worker.fetch(new Request('https://w/?range=1d'), env);
assert.equal(r.status, 502);
assert.deepEqual((await r.json()).detail, ['unknown field']);
// /me: the visitor's own request, readable only by the site's pages, never cached.
const req = new Request('https://w/me', { headers: { 'CF-Connecting-IP': '203.0.113.7', 'User-Agent': 'Test', Origin: 'https://thetenderforlaw.com' } });
Object.defineProperty(req, 'cf', { value: { country: 'CA', city: 'Toronto', asOrganization: 'Example ISP', timezone: 'America/Toronto' } });
r = await worker.fetch(req, {});
assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://thetenderforlaw.com');
assert.equal(r.headers.get('Cache-Control'), 'no-store');
const mine = await r.json();
assert.equal(mine.ip, '203.0.113.7');
assert.equal(mine.city, 'Toronto');
assert.equal(mine.network, 'Example ISP');
r = await worker.fetch(new Request('https://w/me', { headers: { Origin: 'https://elsewhere.example' } }), {});
assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
console.log('stats worker: all tests passed');
