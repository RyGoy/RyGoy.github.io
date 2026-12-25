# Star Wars fan fiction design: "Alternate Ending"

What if Vader was misunderstood and could bring balance to the Force? He has the full support of every stormtrooper,
and they are ready to take back the Empire. A design of the site's own, laid over the site at build time: the Gitea
deploy (`.gitea/workflows/deploy.yml`, the self-hosted site) and GitHub Pages (`.github/workflows/hugo.yml`) both build with it,
so it is the design visitors see.

- Build and preview: `rm -rf public && hugo --minify --quiet --config config.toml,themes/starwars/overlay.toml`
  (`overlay.toml` lays this folder over the site). Build without the second file to see the original design, which no deploy publishes now.
- `layouts/`: any template here replaces the site's template at the same path (`layouts/...`); everything else stays
  the site's own. Copy a template here only to change it, since a copy no longer follows the original:
  - `partials/design-head.html` adds `css/starwars.css` after `archive.css` (the site's own copy is empty).
  - `partials/navbar.html`: the site's sidebar with the theme switch renamed Allegiance: Hunter (Sepia), Trooper
    (Light), Force (Dark). The values and the script are the site's, so a visitor's choice carries between designs.
- `static/`: a file here replaces the site's file at the same path; the rest are added.
  - `css/starwars.css`: the design. Its colour roles for each theme, then the mixes (copied from `archive.css` by
    `sync_mixes.py`: run it after `archive.css` gains or changes a mix), then the restyled parts (page, sidebar,
    header, poster).
  - `fonts/Orbitron.ttf` (OFL, licence beside it): headings and labels. Body text is the system's sans-serif.
  - `images/seal.svg`: the Imperial crest in place of the six-pointed star (sidebar, its ornament, hero, footer),
    drawn by `crest.py` (redrawn after a reference picture; run it to change the shape).
  - The tab and phone icon stay the site's own (the Canadian shield).
- Words on accent-coloured buttons, counts and tags: the darkest shade in Hunter and Force, white in Trooper (its accent
  is black), set just after the mixes in `starwars.css`. Keep them at 4.5 to 1 or better.
- The stars and specks show on the home page only, so they never lie behind text. The breadcrumbs have their own line
  under the header (`layouts/_default/baseof.html`), off its picture.
- The home page opens on what the site is and three ways in (Learn it, Look it up, Read the archive): `partials/home-front.html`
  fills the empty hook of the same name in `layouts/partials/body.html`, and `partials/doors.html` is also on `404.html`.
  All three are to be seen without scrolling at 1440 by 900 and 390 by 844. Below them: one idea from the dictionary, the
  carousel, and the volumes as a timeline, each bar the volume's number of posts (`index.html`, `partials/archive-counts.html`).
- `partials/navbar.html`: Start, Ideas, Archive, Articles, Library, each with its list only on its own pages; the search box is
  outside the folding menu, so phones show it. A new part of the site that needs its own marking needs its own cache key
  in `layouts/_default/baseof.html`.
- No esoteric emblems or masonry: `starwars.css` leaves out archive.css's faint emblems (eye, compass, rose window,
  templar cross, Horus, ankh, crucifix) and replaces its stonework, arcade frieze and tartan with stars and a ruler. The sidebar's ornament (❦, ⚖, ✠) is the crest.
  - `images/starwars/`: one picture per theme in each of four places, cut from the pictures in the brief. Hunter's
    files are named `*-balance.jpg` and Force's `*-sith.jpg`, after the themes' first names.
    - `band-*.jpg` (the header): Boba Fett in the firefight; the stormtroopers' ranks; Anakin and Vader back to back.
    - `side-*.jpg` (the sidebar): Boba Fett in a sandstorm, with sand added above him so he stands mid-sidebar; a stormtrooper dissolving, likewise with haze added above; Vader on the red nebula.
    - `hero-*.jpg` (the home page's top, behind the title: no poster in this design): Boba Fett's helmet before the
      desert; the stormtrooper; Vader with a purple blade over his kneeling apprentice.
    - `foot-*.jpg` (the footer): Boba Fett on the battlefield, with sky added above him so he stands low; Vader leading his stormtroopers; Vader with the purple blade among the stars.
  - `images/starwars/stars.svg` (Hunter's and Force's pages) and `specks.svg` (the grains on Trooper's white).
  - `share-hero-balance.jpg` and `share-foot-balance.jpg`: the link previews (1200 by 630, cut from Hunter's main and
    footer pictures, Hunter being the theme a first visit opens in): the home page shows its main picture, every other
    page the footer's. Set in `overlay.toml` (`params.link_preview`, `params.link_preview_home`), in place of the site's
    Grand Fluff Auto card. The archive's posts and comments show neither: each shows one of six cards (`share-*-balance.jpg`
    and the four `share-hero-sith.jpg`, `share-hero-trooper.jpg`, `share-foot-sith.jpg`, `share-foot-trooper.jpg`, cropped
    to 1200 by 630 round the focal points `starwars.css` gives those pictures), chosen by the post's address
    (`params.link_preview_random`).
