# ttfl-stats: the site's visitor statistics

A Cloudflare Worker for `/stats/` (`content/stats.md`, `layouts/_default/stats.html`, `static/js/stats.js`; the
footer's shield links there). The page reads it at `[params.stats] worker` in `config.toml`:
https://ttfl-stats.commentaryttfl.workers.dev

- `GET /?range=1d|7d|30d`: the Web Analytics totals for the last day, week or month, from Cloudflare's GraphQL
  Analytics API (`rumPageloadEventsAdaptiveGroups`): visits and page views, over time (by hour or day), and the top
  pages, referrers, countries, browsers, operating systems and device types. Known bots are left out. Each answer is
  kept for five minutes in the Worker's memory. Anyone may read it (CORS `*`): it holds only totals.
- `GET /me`: the visitor's own request as Cloudflare saw it: IP address, country, region, city, postal code,
  position, time zone, network, data centre, browser and languages. Sent back to that visitor only, never stored or
  logged, and readable only by the site's pages (and a local preview on 127.0.0.1 or localhost).
- `POST /count` with the body `save`, `saved` or `load`: adds one when a reader presses "Save a copy" on `/bookmarks/`,
  when their browser confirms the file was written (Chrome and Edge on a computer only), or when a copy is loaded (`static/js/book.js`). Only pages of `COUNT_ORIGIN` count, so a local preview
  does not, and at most 60 a minute of each kind.
- `GET /counts?range=1d|7d|30d`: the counts, for the period and in all, shown on `/stats/`. They are presses, not people.
  Kept: a number per hour, in a Durable Object (`CopyCounter`). No address, name, bookmark or note is sent or kept.

## Setup

`wrangler.toml` holds the account ID and the Web Analytics site's tag (`SITE_TAG`: in the dashboard's address when the
site is open, `siteTag~in=<tag>`). Neither is secret. The one secret is a Cloudflare API token that can only read
analytics:

1. Cloudflare dashboard, My Profile, API Tokens, Create Token, Create Custom Token. Permissions: Account, Account
   Analytics, Read. Account Resources: Include, the account. Create it and copy it (it is shown once).
2. In this folder: `npx wrangler secret put CF_API_TOKEN` and paste it.
3. `npx wrangler deploy` after any change here. `node test.mjs` runs the tests (a stand-in for Cloudflare's API).

Until the token and site tag are set, the totals answer "The statistics are not set up yet." and `/me` still works.
The first deploy with `CopyCounter` creates its storage (SQLite, on the free plan: 100,000 rows written a day, two per count);
removing the class later, or deleting the Worker, deletes the counts.

`npx wrangler delete` removes the Worker; empty `[params.stats] worker` and the page says it is not set up.
