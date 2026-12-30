# go4cas.com

My personal site — one human, two worlds. A landing page that fuses a **Work** half and a
**Life** half into one face, with a small two-world content site behind it.

Zero-dependency static site: Markdown content + TypeScript templates compiled by a
[Bun](https://bun.sh) build into `dist/`, served by Cloudflare Workers. `main` auto-deploys.

## Writing content

Everything lives under `content/`, and the path decides the URL:

```
content/<world>/index.md                    /work, /life (world hub)
content/<world>/values.md                   the world's values page, /work/values
content/<world>/<section>/index.md          optional intro for /work/projects etc.
content/<world>/<section>/<slug>.md         an entry, e.g. /work/writing/<slug>
content/<world>/<section>/<slug>/index.md   an entry with its own files (images…)
```

Worlds, sections and every frontmatter field are declared once in `lib/schema.ts`.
The build fails with a list of every problem if a file doesn't match it.

| Where | Required | Optional |
| --- | --- | --- |
| World hub | `title`, `summary`, `creed`, `feed` | |
| Section intro | `title`, `summary` | |
| Writing | `title`, `summary`, `date` (unless `soon`) | `updated`, `tags`, `featured`, `image`, `draft`, `soon`, `valueIcons`, `layout`, `styles`, `scripts` |
| Projects | `title`, `summary`, `status` (see below) | `launch`, `logo`, `client`, `year`, `stack`, `links` (`repo`, `site`, `docs`), `order`, `featured`, `image`, `draft`, `layout`, `styles`, `scripts` |
| Pursuits | `title`, `summary` | `since`, `order`, `featured`, `image`, `draft`, `layout`, `styles`, `scripts` |

- `content/work/values.md` is the Values page: `id`, `title`, `description` and three
  `taglines` each. To give one a real example, add `example: "…"` (one or two sentences)
  and optionally `project: <slug>` to link the project it comes from. No example, nothing
  shown. The `id` picks the icon (`lib/values.ts`) and how the card opens
  (`assets/css/values.css`).
  `caps` is the word of the title that turns to capitals when the card opens.
  `eggTitle` and `eggText` are the page's easter egg; remove both to remove it.
  Each value's `egg` is its line under the egg's "Show more".
- Writing sorts newest first; projects and pursuits by `order` (lowest first), then title.
- The hub's `summary` and `creed` also fill the landing page (`templates/landing.html`).
  The creed shows on the landing and the hub only, not on entry pages.
- A project's `status` is one of `exploring`, `building`, `beta`, `launching`, `live`,
  `paused` or `archived`. Cards and project pages show that label, coloured by group:
  in progress (exploring to launching) blue, live green, inactive (paused, archived) grey.
  A launching project can say when with `launch: 2027` or `launch: 2027-03`
  ("Launching Mar 2027"); without it, the label reads "Launching soon".
- Every project also stands on the Road to Live (`/work/road`), a 3D board of the
  projects by status (`assets/js/road.js`, three.js self-hosted in `assets/js/vendor/`).
  The list under it updates on its own; the still poster, hub teaser and share card do
  not. After a project changes status or one is added, rebuild, serve `dist/` on :8765
  and run `node scripts/make-road-poster.mjs` to refresh them.
- `client: true` marks work built for someone else: the card shows a "Client work" tag
  and the facts panel a "Type: Client work" row.
- `logo` is the product's mark, a file next to the entry's `index.md` (SVG, or a small
  AVIF/WebP/PNG, square). It leads the project's card and its page title.
- On a project page, `status`, `year` and `stack` fill the facts panel beside the
  prose, and its `##` headings are numbered 01, 02 … Suggested structure: Problem → What
  I built → Outcome → What's next.
- In Markdown, `> quote` renders as a pull quote, and an image on its own line with a
  title, `![alt](photo.jpg "Caption")`, renders as a figure with that caption.
- In a folder entry, `![](photo.jpg)` and `image: photo.jpg` refer to files next to its
  `index.md`. `image` is the entry's social card and the hero on its page. On a pursuit
  it is also the photo behind its card; project cards show no image (the logo leads). Use a 1200×630 JPG or WebP, under
  ~150 KB.
- Any folder entry can be its own interactive piece: `layout: custom` renders the body
  as-is under the breadcrumb (the body brings its own `<h1>`, and no hero image is shown),
  and `styles: ["x.css"]` / `scripts: ["x.js"]` link files from the entry's folder on that
  page only (scripts are deferred). The body is raw HTML, so keep it one block with no blank
  lines. Example: `content/work/writing/how-i-build/`.
- `soon: true` announces a piece before it's written: it's listed after the written pieces, reading
  "Coming soon …" where the date would be, with no link, no page and no feed item.
  To publish it, write the body, add `date` and remove `soon`.
- `valueIcons: true` puts the ten value icons in a small grey row above a piece's text.
- `styles` / `scripts` also work on a normal (Markdown) entry, for a piece that wants a
  few bespoke visuals inside its prose. Example: `content/life/writing/push-pull-legs/`.
- Writing shows a reading time (words / 220, rounded up, at least 1 minute), worked out
  at build time.
