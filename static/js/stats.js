// The visitor statistics page (layouts/_default/stats.html): fills it from the ttfl-stats Worker (stats-worker/).
// The totals for the chosen period (?range=1d|7d|30d, kept in the address), and the visitor's own IP address and
// what Cloudflare reads from it (/me), which is shown to them alone and kept nowhere.
(() => {
  const root = document.querySelector('.stats');
  if (!root) return;
  const worker = (root.dataset.worker || '').replace(/\/$/, '');
  const status = root.querySelector('[data-status]');
  const body = root.querySelector('.stats-body');
  const buttons = [...root.querySelectorAll('[data-range]')];
  const number = (n) => Number(n || 0).toLocaleString('en');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  if (!worker) { status.textContent = 'The statistics are not set up yet.'; root.querySelector('[data-me="ip"]').textContent = 'Not available'; return; }

  // Names as readers say them.
  const names = {
    referrers: (n) => n || 'Direct, or not told',
    devices: (n) => ({ desktop: 'Computer', mobile: 'Phone', tablet: 'Tablet' })[n] || n || 'Unknown',
  };
  const label = (key, n) => (names[key] ? names[key](n) : n || 'Unknown');

  const list = (key, rows) => {
    const ol = root.querySelector(`[data-list="${key}"]`);
    ol.replaceChildren();
    if (!rows.length) { ol.append(el('li', 'stats-empty', 'None yet')); return; }
    const top = Math.max(...rows.map((r) => r.visits), 1);
    for (const r of rows) {
      const li = el('li');
      const name = key === 'paths' && r.name ? el('a', 'stats-name', r.name) : el('span', 'stats-name', label(key, r.name));
      if (name.tagName === 'A') name.href = r.name;
      li.style.setProperty('--share', (r.visits / top).toFixed(3));
      li.title = `${number(r.visits)} visits, ${number(r.views)} page views`;
      li.append(name, el('span', 'stats-count', number(r.visits)));
      ol.append(li);
    }
  };

  const chart = (series, range) => {
    const box = root.querySelector('[data-series]');
    box.replaceChildren();
    const top = Math.max(...series.map((s) => s.views), 1);
    const when = (t) => (range === '1d'
      ? new Date(t).toLocaleTimeString('en', { hour: 'numeric' })
      : new Date(`${t}T12:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric' }));
    for (const s of series) {
      const col = el('div', 'stats-column');
      col.style.setProperty('--views', (s.views / top).toFixed(3));
      col.style.setProperty('--visits', (s.visits / top).toFixed(3));
      col.title = `${when(s.t)}: ${number(s.visits)} visits, ${number(s.views)} page views`;
      box.append(col);
    }
    root.querySelector('[data-axis]').textContent = series.length ? `· ${when(series[0].t)} to ${when(series.at(-1).t)}` : '';
  };

  const load = async (range) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.range === range)));
    status.hidden = false;
    status.textContent = 'Loading…';
    try {
      const res = await fetch(`${worker}/?range=${range}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'The statistics could not be loaded.');
      root.querySelectorAll('[data-total]').forEach((d) => { d.textContent = number(data.totals[d.dataset.total]); });
      chart(data.series, range);
      for (const key of ['paths', 'referrers', 'countries', 'browsers', 'systems', 'devices']) list(key, data[key] || []);
      root.querySelector('[data-updated]').textContent = `Counted by Cloudflare Web Analytics, ${new Date(data.updated).toLocaleString('en')}. Refreshed every five minutes.`;
      status.hidden = true;
      body.hidden = false;
    } catch (e) {
      status.textContent = e.message || 'The statistics could not be loaded.';
      body.hidden = true;
    }
  };

  // Copies of reading progress saved and loaded on /bookmarks/. Left out when they can't be read.
  const copies = async (range) => {
    const box = root.querySelector('.stats-copies');
    try {
      const res = await fetch(`${worker}/counts?range=${range}`);
      const data = await res.json();
      if (!res.ok || !['save', 'saved', 'load'].every((k) => data[k])) throw new Error();
      for (const dd of box.querySelectorAll('[data-copies]')) {
        const { period, all } = data[dd.dataset.copies];
        dd.replaceChildren(number(period), el('small', '', `${number(all)} in all`));
      }
      box.hidden = false;
    } catch { box.hidden = true; }
  };

  const start = new URLSearchParams(location.search).get('range');
  let range = buttons.some((b) => b.dataset.range === start) ? start : '7d';
  buttons.forEach((b) => b.addEventListener('click', () => {
    range = b.dataset.range;
    const url = new URL(location.href);
    url.searchParams.set('range', range);
    history.replaceState(null, '', url);
    load(range);
    copies(range);
  }));
  load(range);
  copies(range);

  // The visitor's own request, as Cloudflare saw it.
  (async () => {
    const field = (k) => root.querySelector(`[data-me="${k}"]`);
    try {
      const res = await fetch(`${worker}/me`, { cache: 'no-store' });
      const me = await res.json();
      field('ip').textContent = me.ip || 'Not available';
      for (const k of ['country', 'region', 'city', 'postalCode', 'timezone', 'datacentre', 'languages', 'browser']) field(k).textContent = me[k] || '—';
      if (me.country) { try { field('country').textContent = `${new Intl.DisplayNames(['en'], { type: 'region' }).of(me.country)} (${me.country})`; } catch {} }
      field('network').textContent = me.network ? `${me.network}${me.asn ? ` (AS${me.asn})` : ''}` : '—';
      field('position').textContent = me.latitude && me.longitude ? `${me.latitude}, ${me.longitude}` : '—';
    } catch {
      field('ip').textContent = 'Not available';
    }
  })();
})();
