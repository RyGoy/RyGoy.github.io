// Where the reader stopped, kept only in this browser (localStorage "ttfl-reading"): the last post, article or book, and
// the last lesson. The home page offers them (partials/resume.html, which also clears them); its links end in #resume,
// which brings the page back to the same paragraph or comment. A page read to its end is forgotten; a lesson read to its
// end becomes the next lesson, and in the reading view (.book-bar, js/book.js) a post read to its end becomes the next post.
// There the place is also kept under the volume's name, for its "Continue reading"; a comment in a part of the thread not
// shown is asked for with "reading-reveal", and "reading-end" says the post was read.
(() => {
  const KEY = 'ttfl-reading';
  const lesson = document.querySelector('.lesson');
  const thread = document.querySelector('.comment-thread');
  const book = document.querySelector('.book-bar');
  if (!lesson && !thread && !book && !document.querySelector('.longform[data-pagefind-body]')) return;
  const blocks = [...document.querySelectorAll(book ? '.book-page .archive-entry' : thread ? '.comment-thread > .archive-entry' : '.lesson > *, .longform > .prose > *')];
  if (blocks.length < (book ? 1 : 4)) return;

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const write = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage is off */ } };
  const slot = lesson ? 'lesson' : 'page';
  const url = location.pathname;

  if (location.hash === '#resume') {
    history.replaceState(history.state, '', url + location.search);
    const all = read();
    const saved = [all[slot], book && all[book.dataset.volume]].find((place) => place && place.url === url);
    const block = saved && blocks[saved.block];
    if (block) {
      const go = () => { block.dispatchEvent(new Event('reading-reveal', { bubbles: true })); block.scrollIntoView(); requestAnimationFrame(() => block.scrollIntoView()); };
      if (document.readyState === 'complete') go(); else addEventListener('load', go);
    }
  }

  let moved = false;
  const save = () => {
    if (!moved) return;
    const all = read();
    const shown = blocks.filter((block) => block.getClientRects().length);
    if (!shown.length) return;
    const keep = (place) => { all[slot] = place; if (book) all[book.dataset.volume] = place; };
    const more = document.querySelector('.thread-parts a[rel="next"]');
    if (!more && shown.at(-1).getBoundingClientRect().bottom <= innerHeight) {
      const after = book && document.querySelector('.volume-pagination a[rel="next"]');
      if (book) document.dispatchEvent(new Event('reading-end'));
      const next = document.querySelector('.lesson-pager-bottom .lesson-next');
      if (lesson && next && next.rel === 'next') all.lesson = { url: next.pathname, title: next.lastChild.textContent.trim(), block: 0, part: 'next lesson', time: Date.now() };
      else if (after) keep({ url: after.pathname, title: after.dataset.title, block: 0, part: 'next post', time: Date.now() });
      else if (book) { if (all[slot]?.url === url) delete all[slot]; delete all[book.dataset.volume]; }
      else if (all[slot] && all[slot].url === url) delete all[slot];
      else return;
    } else {
      const here = shown.find((block) => block.getBoundingClientRect().bottom > innerHeight / 4) ?? shown.at(-1);
      const block = blocks.indexOf(here);
      if (block < 1 && !book) return;
      const title = document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim() || document.title;
      const part = book ? (block ? `comment ${block} of ${blocks.length - 1}` : 'the post') : thread ? `comment ${block + 1} of ${blocks.length}` : `${Math.round((block / blocks.length) * 100)}% read`;
      keep({ url, title, block, part, time: Date.now() });
    }
    write(all);
  };
  let timer;
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(type, () => { moved = true; }, { passive: true });
  addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(save, 400); }, { passive: true });
  addEventListener('pagehide', save);
})();
