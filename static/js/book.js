// The reading view (params.reading_view in config.toml): a volume's contents (partials/volume-list.html), its posts
// (_default/list.html) and /bookmarks/ (_default/bookmarks.html). Posts read, bookmarks and notes are kept only in this browser
// (localStorage "ttfl-book": read, by volume; marks; view). The reader's place is resume.js's ("ttfl-reading").
(() => {
  const PER_PART = 100;
  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  const book = () => { const all = load('ttfl-book'); return { ...all, read: all.read || {}, marks: Array.isArray(all.marks) ? all.marks : [] }; };
  const element = (tag, props, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
  const flash = (button, text) => {
    clearTimeout(button.flashTimer);
    button.dataset.label ??= button.textContent;
    button.textContent = text;
    button.flashTimer = setTimeout(() => { button.textContent = button.dataset.label; }, 2000);
  };
  const local = (url) => typeof url === 'string' && /^\/(?![/\\])/.test(url);

  // A post's page.
  const bar = document.querySelector('.book-bar');
  if (bar) {
    const { volume, id, reference } = bar.dataset;
    const thread = document.querySelector('.comment-thread');
    const comments = thread ? [...thread.children] : [];
    const text = (entry, selector) => entry.querySelector(selector)?.textContent.trim() || '';

    const about = (entry) => {
      const link = entry.querySelector('.copy-link');
      const printed = text(entry, '.anthology-copy summary, .anthology-copy figcaption').match(/Volume (\d+).*?page (\d+)/s);
      const place = text(entry, '.entry-place');
      return {
        url: link.pathname + link.hash,
        href: link.href,
        name: text(entry, '.entry-header [data-pagefind-filter]') || 'Name not recorded',
        date: text(entry, '.entry-header time'),
        place: `${reference}${place.charAt(0).toLowerCase()}${place.slice(1)}`,
        printed: printed ? `printed in the Anthology, Volume ${printed[1]}, page ${printed[2]}` : '',
        words: text(entry, '.post-message').replace(/\s+/g, ' ').slice(0, 160),
      };
    };

    // Bookmarks, each with a note.
    const showMark = (entry, focus) => {
      const button = entry.querySelector('.bookmark-button');
      const url = about(entry).url;
      const mark = book().marks.find((m) => m.url === url);
      button.hidden = false;
      button.textContent = mark ? 'Bookmarked' : 'Bookmark';
      button.setAttribute('aria-pressed', String(Boolean(mark)));
      entry.querySelector('.bookmark-note')?.remove();
      if (!mark) return;
      const input = element('input', { type: 'text', value: mark.note || '', placeholder: 'Add a note (optional)', maxLength: 500 });
      input.addEventListener('input', () => {
        const all = book();
        const saved = all.marks.find((m) => m.url === url);
        if (saved) { saved.note = input.value; store('ttfl-book', all); }
      });
      entry.querySelector('.entry-footer').append(element('label', { className: 'bookmark-note' }, 'Note ', input));
      if (focus) input.focus({ preventScroll: true });
    };
    const removed = new Map(); // taken off on this page: marking it again brings its note back
    const marked = new Set(book().marks.map((m) => m.url));
    for (const entry of document.querySelectorAll('.book-page .archive-entry')) {
      const button = entry.querySelector('.bookmark-button');
      if (!button) continue;
      button.hidden = false;
      const cite = entry.querySelector('.cite-button');
      cite.hidden = !navigator.clipboard?.writeText;
      const link = entry.querySelector('.copy-link');
      if (marked.has(link.pathname + link.hash)) showMark(entry);
    }
    document.addEventListener('click', (event) => {
      const button = event.target.closest('.bookmark-button, .cite-button');
      if (!button) return;
      const entry = button.closest('.archive-entry');
      const it = about(entry);
      if (button.matches('.cite-button')) {
        const words = `${it.name}, ${it.date ? `${it.date}, ` : ''}The Tender For Law, ${it.place}${it.printed ? ` (${it.printed})` : ''}. ${it.href}`;
        navigator.clipboard.writeText(words).then(() => flash(button, 'Citation copied'), () => flash(button, "Couldn't copy"));
        return;
      }
      const all = book();
      const at = all.marks.findIndex((m) => m.url === it.url);
      if (at >= 0) removed.set(it.url, ...all.marks.splice(at, 1));
      else all.marks.push(removed.get(it.url) || { url: it.url, name: it.name, date: it.date, place: it.place, words: it.words, note: '', time: Date.now() });
      if (!store('ttfl-book', all)) { flash(button, "Couldn't save"); return; }
      showMark(entry, at < 0);
    });

    document.addEventListener('reading-end', () => {
      const all = book();
      const read = new Set(all.read[volume]);
      if (read.has(id)) return;
      all.read[volume] = [...read.add(id)];
      store('ttfl-book', all);
    });

    // A long thread in parts. All of it is in the page: a link to a comment opens its part, and a filter searches them all.
    let reveal = () => {};
    if (comments.length > PER_PART * 1.5) {
      const count = Math.ceil(comments.length / PER_PART);
      const span = (part) => `${part * PER_PART + 1}–${Math.min((part + 1) * PER_PART, comments.length)}`;
      const navs = ['Parts of the thread', 'Parts of the thread, at its foot'].map((label) => {
        const nav = element('nav', { className: 'thread-parts' });
        nav.setAttribute('aria-label', label);
        return nav;
      });
      const step = (part, label, rel) => element('a', { href: `#${comments[part * PER_PART].id}`, rel }, label);
      let now = -1;
      const show = (part) => {
        if (part === now) return;
        now = part;
        comments.forEach((comment, i) => { comment.toggleAttribute('data-off', Math.floor(i / PER_PART) !== part); });
        for (const nav of navs) {
          const select = element('select', {}, ...Array.from({ length: count }, (_, i) => element('option', { value: i, selected: i === part }, `Part ${i + 1} of ${count}: comments ${span(i)}`)));
          select.setAttribute('aria-label', 'Go to a part');
          select.addEventListener('change', () => turn(Number(select.value)));
          nav.replaceChildren(...(part ? [step(part - 1, '← Previous part', 'prev')] : []), select, ...(part < count - 1 ? [step(part + 1, 'Next part →', 'next')] : []));
        }
      };
      const turn = (part) => { show(part); navs[0].scrollIntoView(); where(); };
      thread.before(navs[0]);
      thread.after(navs[1]);
      for (const nav of navs) nav.addEventListener('click', (event) => {
        const link = event.target.closest('a');
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        turn(now + (link.rel === 'next' ? 1 : -1));
        navs[0].querySelector('select').focus({ preventScroll: true });
      });
      reveal = (entry) => { const i = comments.indexOf(entry); if (i >= 0) show(Math.floor(i / PER_PART)); };
      const linked = () => reveal(document.getElementById(location.hash.slice(1)));
      addEventListener('hashchange', linked);
      show(0);
      linked();
    }
    document.addEventListener('reading-reveal', (event) => reveal(event.target));

    // Where the reader is, in the bar.
    const label = bar.querySelector('.book-where');
    const start = label.textContent;
    let waiting = false;
    const where = () => {
      waiting = false;
      let here = -1;
      const top = bar.getBoundingClientRect().bottom + 64;
      if (thread && thread.getBoundingClientRect().top < top) here = comments.findIndex((c) => !c.hidden && c.getClientRects().length && c.getBoundingClientRect().bottom > top);
      label.textContent = here < 0 ? start : `${text(document.querySelector('.book-page'), '.entry-place')} · comment ${here + 1} of ${comments.length}`;
    };
    addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(where); } }, { passive: true });
  }

  // A volume's contents.
  const front = document.querySelector('.book-start');
  if (front) {
    const { volume, total } = front.dataset;
    const list = document.querySelector('.volume-posts');
    const go = front.querySelector('.book-continue');
    const first = go.getAttribute('href');
    const progress = front.querySelector('.book-progress');
    const plain = progress.textContent;
    const fill = () => {
      const read = new Set(book().read[volume]);
      let done = 0;
      for (const row of list.querySelectorAll('.volume-row')) {
        const seen = read.has(row.id.slice(6));
        if (seen) done += 1;
        const number = row.querySelector('.row-number');
        number.querySelector('.row-read')?.remove();
        if (seen) number.append(element('span', { className: 'row-read' }, ' · read'));
      }
      const place = load('ttfl-reading')[volume];
      const saved = place && local(place.url);
      go.href = saved ? `${place.url}#resume` : first;
      go.textContent = saved ? 'Continue reading' : 'Start reading';
      progress.replaceChildren(...(saved ? [element('strong', {}, `${place.title} · ${place.part}`), element('br')] : []), done ? `${done} of ${total} posts read` : plain);
      if (done) { const meter = element('progress', { max: Number(total), value: done }); meter.setAttribute('aria-label', 'Posts read'); progress.append(meter); }
    };
    fill();
    addEventListener('pageshow', (event) => { if (event.persisted) fill(); });

    const control = list.querySelector('.volume-view');
    if (control) {
      const buttons = [...control.querySelectorAll('button')];
      const view = (name) => {
        list.classList.toggle('is-contents', name !== 'cards');
        for (const button of buttons) button.setAttribute('aria-pressed', String((button.dataset.view === 'cards') === (name === 'cards')));
      };
      control.hidden = false;
      view(book().view);
      for (const button of buttons) button.addEventListener('click', () => { view(button.dataset.view); store('ttfl-book', { ...book(), view: button.dataset.view }); });
    }
  }

  // /bookmarks/
  const page = document.querySelector('.bookmarks');
  if (page) {
    const list = page.querySelector('.bookmark-list');
    const status = page.querySelector('.bookmarks-status');
    const fill = () => {
      const marks = book().marks.filter((m) => m && local(m.url)).sort((a, b) => b.time - a.time);
      page.querySelector('.bookmarks-none').hidden = marks.length > 0;
      list.replaceChildren(...marks.map((mark) => {
        const note = element('input', { type: 'text', value: mark.note || '', placeholder: 'Add a note (optional)', maxLength: 500 });
        note.addEventListener('input', () => {
          const all = book();
          const saved = all.marks.find((m) => m.url === mark.url);
          if (saved) { saved.note = note.value; store('ttfl-book', all); }
        });
        const button = element('button', { type: 'button' }, 'Remove');
        button.setAttribute('aria-label', `Remove ${mark.name}, ${mark.place}`);
        button.addEventListener('click', () => {
          const all = book();
          const [gone] = all.marks.splice(all.marks.findIndex((m) => m.url === mark.url), 1);
          store('ttfl-book', all);
          fill();
          const undo = element('button', { type: 'button' }, 'Undo');
          undo.addEventListener('click', () => { const now = book(); now.marks.push(gone); store('ttfl-book', now); fill(); status.textContent = 'Bookmark put back.'; });
          status.replaceChildren('Bookmark removed. ', undo);
          undo.focus();
        });
        return element('li', {}, element('a', { href: mark.url }, `${mark.name || ''} · ${mark.date || ''}`), element('span', { className: 'bookmark-place' }, mark.place || ''),
          element('p', {}, mark.words || ''), element('label', { className: 'bookmark-note' }, 'Note ', note), button);
      }));
    };
    page.querySelector('.bookmarks-copy').hidden = false;
    fill();

    // Counts copies saved and loaded, for /stats/ (stats-worker/): the word "save", "saved" or "load" is all that is sent. Once in
    // five seconds of each; a preview on this computer never adds to the live count.
    const counted = {};
    const count = (kind) => {
      const { worker } = page.dataset;
      const here = (host) => /^(localhost|127\.0\.0\.1)$/.test(host);
      if (!worker || Date.now() - (counted[kind] || 0) < 5000 || (here(location.hostname) && !here(new URL(worker).hostname))) return;
      counted[kind] = Date.now();
      fetch(`${worker.replace(/\/$/, '')}/count`, { method: 'POST', body: kind, mode: 'no-cors', credentials: 'omit', keepalive: true }).catch(() => {});
    };

    // Where the browser has its own "Save as" window for pages (Chrome and Edge on a computer), it says whether the file was
    // written: that is counted as "saved". Elsewhere the file goes to the downloads, and no browser tells a page how that ended.
    page.querySelector('.bookmarks-save').addEventListener('click', async () => {
      const name = 'ttfl-bookmarks.json';
      const text = JSON.stringify({ site: 'The Tender For Law', book: book(), reading: load('ttfl-reading') }, null, 1);
      count('save');
      if (window.showSaveFilePicker) {
        try {
          const file = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Bookmarks', accept: { 'application/json': ['.json'] } }] });
          const out = await file.createWritable();
          await out.write(text);
          await out.close();
          count('saved');
          status.textContent = `Saved as ${file.name}.`;
          return;
        } catch (error) {
          if (error.name === 'AbortError') { status.textContent = 'Not saved.'; return; }
        }
      }
      const link = element('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      status.textContent = `Sent to your downloads as ${name}.`;
    });
    page.querySelector('input[type="file"]').addEventListener('change', async (event) => {
      const [file] = event.target.files;
      event.target.value = '';
      if (!file) return;
      try {
        const copy = JSON.parse(await file.text());
        if (!Array.isArray(copy.book.marks)) throw new Error('not a copy');
        const words = (value) => (typeof value === 'string' ? value.slice(0, 500) : '');
        const all = book();
        const have = new Set(all.marks.map((m) => m.url));
        let added = 0;
        for (const m of copy.book.marks) {
          if (!m || !local(m.url) || have.has(m.url)) continue;
          have.add(m.url);
          added += 1;
          all.marks.push({ url: m.url, name: words(m.name), date: words(m.date), place: words(m.place), words: words(m.words), note: words(m.note), time: Number(m.time) || 0 });
        }
        for (const [volume, ids] of Object.entries(copy.book.read || {})) {
          if (/^vol_[ivx]+$/.test(volume) && Array.isArray(ids)) all.read[volume] = [...new Set([...(all.read[volume] || []), ...ids.filter((x) => typeof x === 'string')])];
        }
        const places = load('ttfl-reading');
        for (const [slot, p] of Object.entries(copy.reading || {})) {
          if (/^(page|lesson|vol_[ivx]+)$/.test(slot) && p && local(p.url) && Number(p.time) > (places[slot]?.time || 0)) {
            places[slot] = { url: p.url, title: words(p.title), block: Number(p.block) || 0, part: words(p.part), time: Number(p.time) };
          }
        }
        const kept = store('ttfl-book', all) && store('ttfl-reading', places);
        fill();
        if (kept) count('load');
        status.textContent = kept ? `Loaded: ${added} new ${added === 1 ? 'bookmark' : 'bookmarks'}, and your places.` : "This browser wouldn't save it.";
      } catch { status.textContent = "That file isn't a copy saved from this page. Nothing was changed."; }
    });
  }
})();
