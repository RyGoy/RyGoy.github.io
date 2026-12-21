# Search and SEO

How visitors find things on the site, and how search engines find the site.

## Site search

- **`/search/` runs Pagefind**, a search index made at deploy time (`npx pagefind@1.5.2 --site public`). It runs in the visitor's browser, with no search server. A plain local `hugo` build has no index.
- **What's indexed:** only elements marked `data-pagefind-body`, which are post pages (the post with its comments) and articles. Single-comment pages and volume lists are left out because they repeat the same text.
- **Filters:** Section, Author, Commenter, Year and Volume, set by `data-pagefind-filter` attributes in the templates (`partials/search-filters.html` and others).
- **The filter boxes** are searchable dropdowns (`static/js/search-filters.js`) in place of Pagefind's checkboxes.
- **The sidebar's search box** sends `?q=` to `/search/`.

## Search engines

- **Titles and descriptions** (`partials/seo-meta.html`): a post or comment is titled by its author and the opening of its message.
- **Canonical addresses and noindex.** Every page names its own address. The 126,000 single-comment pages are marked `noindex` and left out of the sitemap, because each repeats its post's page.
- **Structured data** (`partials/structured-data.html`): the home page is a WebSite, posts are forum posts with their comments, and articles are Articles, with breadcrumbs.
- **`robots.txt` and the sitemap** come from `layouts/robots.txt` and `layouts/_default/sitemap.xml`.
- **IndexNow:** after each deploy, the changed pages are sent to search engines (`scripts/indexnow.py`). See [Build and deploy](build-and-deploy.md).
- **Link previews** (Open Graph and Twitter tags in `partials/head.html`) use each page's own title and description (the same as for search engines) and the page's own picture when it has one (`partials/share-image.html`): a Library book's cover, `image` in the front matter, or the first Markdown picture in the page's text (jpg, png, gif or webp, at most 4096 pixels either way). The archive's posts and comments never show a picture of their own: each shows one of six random Star Wars cards (`[[params.link_preview_random]]` in the overlay, picked by a hash of the post's address so a post and its comments match), with a sample of its text as the description; a comment's own page, which only redirects to its post, carries a few preview tags of its own (`partials/share-tags.html`) so a link to a comment shows its text too. A page with none gets the design's card, `[params.link_preview]` (the Star Wars design's `themes/starwars/overlay.toml` sets it to its footer picture), and the home page `[params.link_preview_home]` (Hunter's main picture). `config.toml` sets no card, so without a design such a page has no preview picture; the Grand Fluff Auto cover is not used as one.

## Connected

- [Dictionary and concordance](dictionary-and-concordance.md): another way in, by term.
- [Templates](templates.md): where the index and filter attributes are written.
- [Hosting and outside services](../hosting.md): IndexNow and the npm registry.

Details: `CLAUDE.md`, "Search" and "Search engines".
