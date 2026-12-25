// Volume pages (layouts/partials/volume-list.html): "Most discussed" puts the posts in one list, most comments first;
// "By date" puts them back under their months. Kept in the address (?sort=discussed), so going back from a post keeps it.
(() => {
  const list = document.querySelector('.volume-posts');
  const control = list && list.querySelector('.volume-sort');
  const rows = list ? [...list.querySelectorAll('.volume-row')] : [];
  if (!control || rows.length < 2) return;
  const homes = rows.map((row) => row.parentElement);
  const ranked = document.createElement('ol');
  ranked.className = 'volume-rows is-ranked';
  list.append(ranked);
  const buttons = [...control.querySelectorAll('button')];

  const show = (sort) => {
    const discussed = sort === 'discussed';
    if (discussed) ranked.append(...rows.toSorted((a, b) => b.dataset.comments - a.dataset.comments));
    else rows.forEach((row, i) => homes[i].append(row));
    list.classList.toggle('is-ranked', discussed);
    for (const button of buttons) button.setAttribute('aria-pressed', String((button.dataset.sort === 'discussed') === discussed));
    const params = new URLSearchParams(location.search);
    if (discussed) params.set('sort', 'discussed'); else params.delete('sort');
    const query = params.toString();
    history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
    document.dispatchEvent(new Event('entries-moved'));
  };

  for (const button of buttons) button.addEventListener('click', () => show(button.dataset.sort));
  control.hidden = false;
  if (new URLSearchParams(location.search).get('sort') === 'discussed') show('discussed');
})();
