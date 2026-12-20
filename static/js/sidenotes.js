// Sidenotes, on articles, the Library's subject pages and Library books that have footnotes (partials/article.html and
// library/single.html add .has-sidenotes and load this script). Each footnote is copied beside the sentence that cites
// it. Where the page is wide enough, archive.css floats the copy into a margin to the right of the text, cut to its
// first lines (a note cited again, to two) so the notes stay near their references; clicking a number opens its note
// in full there, and clicking again closes it. Where the page is narrow, the copy stays hidden and tapping the number
// opens it under the line. Every note is then beside its reference, so the numbered list at the end is hidden
// (.sidenotes-ready; it is still printed). Without JavaScript the footnotes and the list work as before.
const article = document.querySelector('.longform.has-sidenotes');

if (article) {
  const seen = new Set();
  for (const ref of article.querySelectorAll('.prose sup > a.footnote-ref')) {
    const id = decodeURIComponent(ref.hash.slice(1));
    const source = document.getElementById(id);
    if (!source) continue;
    const note = source.cloneNode(true);
    note.querySelectorAll('.footnote-backref').forEach((a) => a.remove());
    const side = document.createElement('span');
    side.className = seen.has(id) ? 'sidenote is-repeat' : 'sidenote';
    seen.add(id);
    side.setAttribute('role', 'note');
    side.dataset.n = ref.textContent;
    side.innerHTML = (note.querySelector('p') || note).innerHTML.replace(/(&nbsp;|\s)+$/, '');
    ref.parentElement.after(side);
    ref.setAttribute('aria-expanded', 'false');
    ref.addEventListener('click', (event) => {
      event.preventDefault();
      ref.setAttribute('aria-expanded', String(side.classList.toggle('is-open')));
    });
  }
  article.classList.add('sidenotes-ready');
}
