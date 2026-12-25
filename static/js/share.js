// Share buttons on each article (partials/article.html) and on each post and comment
// (partials/entry.html). They open the browser's share sheet, or copy the link
// where there is none. They stay hidden without JavaScript, or when the browser can do neither (the
// clipboard needs https or localhost).
const canShare = typeof navigator.share === 'function';
const canCopy = Boolean(navigator.clipboard && navigator.clipboard.writeText);

const flash = (button, text) => {
  clearTimeout(button.flashTimer);
  button.dataset.label ??= button.textContent;
  button.textContent = text;
  button.flashTimer = setTimeout(() => { button.textContent = button.dataset.label; }, 2000);
};

// The address on the "Copy link" beside the Share button: the article's, post's or comment's own.
const shareUrl = (button) => (button.closest('.entry-footer') ?? button.parentElement).querySelector('.copy-link')?.href ?? location.href;

// "Copy link" (partials/entry-tools.html, article.html) copies the address it points to. Where the browser can't copy, or the
// click asks for a new tab or window, it stays an ordinary link.
if (canCopy) {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('.copy-link');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigator.clipboard.writeText(link.href).then(
      () => flash(link, 'Link copied'),
      () => flash(link, "Couldn't copy"),
    );
  });
}

if (canShare || canCopy) {
  document.documentElement.classList.add('can-share');

  document.addEventListener('click', (event) => {
    const button = event.target.closest('.share-button');
    if (!button) return;

    const url = shareUrl(button);
    if (canShare) {
      // Rejects when the visitor closes the share sheet; nothing to report then.
      navigator.share({ title: document.title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url).then(
        () => flash(button, 'Link copied'),
        () => flash(button, "Couldn't copy"),
      );
    }
  });
}
