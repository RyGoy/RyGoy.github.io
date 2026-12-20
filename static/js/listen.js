// Listen (partials/listen.html, on articles and Library pages): reads the page aloud with the browser's own speech
// (the Web Speech API), so there are no recordings and no outside service; the voice is the visitor's device's. It
// reads the title, the author, a Library page's summary, then the text (.longform > .prose) block by block, marking
// the block being read (.is-speaking) and keeping it in view while the reader follows along. Long blocks are spoken
// a few sentences at a time: some browsers cut a long utterance off. Pausing cancels the speech and Resume starts the
// block's current part again, which works the same in every browser (speechSynthesis.pause doesn't on Android).
// Starting it pauses the Musical Recap, which pauses for any "play" on the page; media starting pauses the reading.
(() => {
  const synth = window.speechSynthesis;
  const button = document.querySelector('.listen-button');
  const stopButton = document.querySelector('.listen-stop');
  const article = button && button.closest('.longform');
  if (!synth || !window.SpeechSynthesisUtterance || !article) return;
  document.documentElement.classList.add('can-listen');
  synth.cancel();  // anything left speaking from the last page
  synth.getVoices();  // starts loading the voices in browsers that load them late

  const BLOCKS = 'h2, h3, h4, h5, h6, p, li, pre, blockquote, tr, dt, dd, figcaption';
  const SKIP = '[data-pagefind-ignore], [aria-hidden="true"], script, style, .sr-only';
  const textOf = (el) => {
    if (el.matches('tr')) return [...el.cells].map(textOf).filter(Boolean).join(', ');
    const copy = el.cloneNode(true);
    copy.querySelectorAll(SKIP).forEach((n) => n.remove());
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };
  // A long block in parts of a few sentences, each under about 220 characters where the sentences allow.
  // Sentences end at . ! ? or … followed by a space (not "thetenderforlaw.com"); one too long is cut at , ; or :.
  const parts = (text) => {
    const pieces = text.split(/(?<=[.!?…]["'”’)\]]*)\s+/)
      .flatMap((s) => (s.length > 250 ? s.split(/(?<=[,;:])\s+/) : [s]));
    const out = [];
    for (const s of pieces) {
      if (out.length && out[out.length - 1].length + s.length < 220) out[out.length - 1] += ` ${s}`;
      else out.push(s);
    }
    return out.filter(Boolean);
  };
  const script = () => {
    const heading = article.querySelector('.page-heading');
    const blocks = [heading.querySelector('h1'), heading.querySelector('.article-author'), article.querySelector('.book-summary')];
    const prose = article.querySelector(':scope > .prose');
    if (prose) {
      for (const el of prose.querySelectorAll(BLOCKS)) {
        if (el.parentElement.closest(BLOCKS) || el.closest(SKIP)) continue;  // read with the block around it, or not at all
        blocks.push(el);
      }
    }
    const author = heading.querySelector('.article-author');
    return blocks.filter(Boolean).flatMap((el) => {
      const text = el === author ? `By ${textOf(el)}.` : textOf(el);
      return text ? parts(text).map((t) => ({ el, text: t })) : [];
    });
  };

  // An English voice: the better-sounding ones some browsers offer (Edge's Natural, Chrome's Google), else the default.
  const voice = () => {
    const english = synth.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang));
    return english.find((v) => /natural|neural|google|premium|enhanced/i.test(v.name)) || english.find((v) => v.default) || english[0] || null;
  };

  let queue = [];
  let at = 0;
  let state = 'idle';  // 'playing', 'paused'
  let current = null;
  let marked = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const mark = (el) => {
    if (el === marked) return;
    const following = !marked || inView(marked);
    if (marked) marked.classList.remove('is-speaking');
    marked = el;
    if (!el) return;
    el.classList.add('is-speaking');
    const r = el.getBoundingClientRect();
    if (following && (r.top < 0 || r.bottom > innerHeight)) el.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  const label = () => {
    button.textContent = state === 'playing' ? 'Pause' : state === 'paused' ? 'Resume' : 'Listen';
    button.setAttribute('aria-pressed', String(state === 'playing'));
    stopButton.hidden = state === 'idle';
  };

  const speak = () => {
    if (at >= queue.length) { stop(); return; }
    const { el, text } = queue[at];
    mark(el);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = document.documentElement.lang || 'en';
    const v = voice();
    if (v) u.voice = v;
    const next = () => { if (current === u && state === 'playing') { at += 1; speak(); } };
    u.onend = next;
    u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') next(); };
    current = u;
    synth.speak(u);
  };
  const play = () => {
    if (state === 'idle') { queue = script(); at = 0; }
    state = 'playing';
    label();
    button.dispatchEvent(new Event('play'));  // the Musical Recap pauses for this (musical-recap.js)
    synth.cancel();
    speak();
  };
  const pause = () => { state = 'paused'; current = null; synth.cancel(); label(); };
  function stop() { state = 'idle'; current = null; synth.cancel(); at = 0; mark(null); label(); }

  button.addEventListener('click', () => { if (state === 'playing') pause(); else play(); });
  stopButton.addEventListener('click', stop);
  // A video or recording starting on the page pauses the reading (media events don't bubble: listen as they are captured).
  document.addEventListener('play', (event) => {
    if (event.target instanceof HTMLMediaElement && state === 'playing') pause();
  }, true);
  window.addEventListener('pagehide', () => synth.cancel());
})();
