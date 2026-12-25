// Post pages (layouts/_default/list.html): a comment opened by its own link (#entry-<id>) is marked by archive.css
// (:target). This adds a line saying so, with a link to the post it answers, and clears a poster filter that hides it.
(() => {
  const post = document.querySelector('.archive-entry:not(.comment-entry)');
  const note = document.createElement('p');
  note.className = 'linked-note';
  note.append('Linked comment · ');
  const up = document.createElement('a');
  if (post) up.href = `#${post.id}`;
  up.textContent = 'See the post it answers';
  note.append(up);

  const mark = () => {
    const entry = document.getElementById(location.hash.slice(1));
    if (!post || !entry || !entry.matches('.comment-entry')) { note.remove(); return; }
    if (entry.hidden) document.dispatchEvent(new Event('poster-filter:clear'));
    entry.prepend(note);
    // Comments out of view have guessed heights until they are drawn (content-visibility), so go to it again.
    requestAnimationFrame(() => entry.scrollIntoView({ block: 'start' }));
  };
  addEventListener('hashchange', mark);
  if (document.readyState === 'complete') mark(); else addEventListener('load', mark);
})();
