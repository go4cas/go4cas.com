// Page templates: landing, world hub, section list, entry page, 404, and the
// shared entry card. Entries arrive pre-sorted from loadContent().

import { layout, socialLinks } from "./layout.ts";
import { COLLECTIONS, LINK_KINDS, PROJECT_STATUSES, WORLDS, WORLD_KEYS, type LinkKind, type ProjectStatus, type Section, type Value, type World } from "../lib/schema.ts";
import { BIO, EMAIL, IRON_STACK, esc, formatDate } from "../lib/site.ts";
import type { Entry, Hub, SectionIntro, Values } from "../lib/content.ts";
import { ICONS } from "../lib/icons.ts";
import { EGG_ICON, VALUE_IDS, valueIcon } from "../lib/values.ts";
import { PIXELATE_JS } from "../lib/pixelate.ts";

const RECENT_WRITING_COUNT = 5;

const time = (cls: string, date: string, prefix = "") =>
  `<time class="${cls}" datetime="${esc(date)}">${prefix}${esc(formatDate(date))}</time>`;
const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1);

const linkEntries = (entry: Entry) =>
  (Object.keys(LINK_KINDS) as LinkKind[]).filter((k) => entry.links[k]).map((k) => [k, entry.links[k]!] as const);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Launching Mar 2027" ("Launching soon" without a date), "Live" … and the colour group it takes (see lib/schema.ts). */
const statusLabel = (entry: Entry) => {
  const [y, m] = (entry.launch ?? "").split("-");
  const when = y ? ` ${m ? `${MONTHS[Number(m) - 1]} ` : ""}${y}` : entry.status === "launching" ? " soon" : "";
  return capitalise(entry.status!) + when;
};
const statusGroup = (entry: Entry) => PROJECT_STATUSES[entry.status!];

/** A product logo: decorative, since the product's name sits beside it.
   Square marks sit in a size×size tile; a wide wordmark (go4cas) keeps its
   shape at a lower height instead, so it isn't shrunk to fit a square. */
const logoImg = (entry: Entry, cls: string, size: number, eager = false) => {
  if (!entry.logo) return "";
  const wide = entry.logoRatio > 1.5;
  const h = wide ? Math.round(size / 2) : size;
  const w = Math.round(h * entry.logoRatio);
  return `<img class="${cls}${wide ? ` ${cls}--wide` : ""}" src="${esc(entry.logo)}" alt="" width="${w}" height="${h}"${eager ? "" : ' loading="lazy"'} decoding="async" />`;
};

const readTime = (entry: Entry) => (entry.readingTime ? `${entry.readingTime} min read` : "");
const dot = '<span aria-hidden="true">·</span>';

/** How a card list renders: its card titles' heading level (h2 under a page's
   h1, h3 under a hub section's h2) and whether to badge each card's type
   (mixed lists only, i.e. Featured). */
interface CardOpts {
  level: 2 | 3;
  badge?: boolean;
  lead?: boolean; // the first card on a list page: its image is above the fold
}

const badge = (entry: Entry, opts: CardOpts) => {
  if (!opts.badge) return "";
  const { icon, kind } = COLLECTIONS[entry.section];
  return `\n            <span class="card__kind">${icon}${kind}</span>`;
};

/** The title is a stretched link: its ::after overlay covers the whole card,
   and anything clickable inside the card sits above it. */
const cardTitle = (entry: Entry, opts: CardOpts, cls: string, after = "") =>
  entry.soon
    ? `<h${opts.level} class="${cls}">${esc(entry.title)}</h${opts.level}>`
    : `<h${opts.level} class="${cls}"><a class="card__link" href="${entry.route}">${esc(entry.title)}${after}</a></h${opts.level}>`;

/** The label a "soon" piece wears where its date would be. */
const soonLabel = (cls: string) => `<span class="${cls} soon">Coming soon …</span>`;

/** Card image: the entry's own `image`, lazy-loaded (cards sit below the fold),
   except the lead card on a list page, which is often the largest paint. */
const cardImage = (entry: Entry, cls: string, opts?: CardOpts) =>
  entry.image
    ? `\n            <div class="${cls}"><img src="${esc(entry.image)}" alt="" width="1200" height="630" ${opts?.lead ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" /></div>`
    : "";

/** Project card (no screenshot: that leads the project page and its share
   card instead): logo beside the status pill + year, title, summary, stack, and
   labelled link buttons led by their icon (GitHub mark + "Source", "Live", "Docs"). */
function projectCard(entry: Entry, opts: CardOpts): string {
  const facts = [
    entry.status ? `<span class="pill pill--${statusGroup(entry)}">${esc(statusLabel(entry))}</span>` : "",
    entry.year ? `<span class="card__year">${entry.year}</span>` : "",
    entry.client ? `<span class="card__client">Client work</span>` : "",
  ].join("");
  const stack = entry.stack.length ? `\n            <p class="card__stack">${entry.stack.map(esc).join(" · ")}</p>` : "";
  const buttons = linkEntries(entry)
    .map(
      ([kind, url]) =>
        `<a class="btn${kind === "site" ? " btn--accent" : ""}" href="${esc(url)}" target="_blank" rel="noopener">${LINK_KINDS[kind].icon(url)}${LINK_KINDS[kind].button}<span class="visually-hidden">: ${esc(entry.title)} (opens in a new tab)</span></a>`,
    )
    .join("");
  return `        <li class="card card--project">
          <div class="card__body">${badge(entry, opts)}
            ${facts || entry.logo ? `<div class="card__top">${logoImg(entry, "card__logo", 48)}${facts ? `<p class="card__facts">${facts}</p>` : ""}</div>\n            ` : ""}${cardTitle(entry, opts, "card__title")}
            <p class="card__summary">${esc(entry.summary)}</p>${stack}${buttons ? `\n            <p class="card__actions">${buttons}</p>` : ""}
          </div>
        </li>`;
}

/** Pursuit card: image-led, with the title, summary and "Since" over a bottom
   gradient. Without an image, a warm-tinted panel stands in. */
function pursuitCard(entry: Entry, opts: CardOpts): string {
  return `        <li class="card card--pursuit">${cardImage(entry, "card__media", opts)}
          <div class="card__body">${badge(entry, opts)}
            ${entry.since ? `<p class="card__since">Since ${entry.since}</p>\n            ` : ""}${cardTitle(entry, opts, "card__title")}
            <p class="card__summary">${esc(entry.summary)}</p>
          </div>
        </li>`;
}

/** Writing in a mixed list (Featured): a compact card with its type badge. */
function writingCard(entry: Entry, opts: CardOpts): string {
  const meta = entry.soon
    ? [soonLabel("meta__date")]
    : [entry.date ? time("meta__date", entry.date) : "", readTime(entry) ? `<span>${readTime(entry)}</span>` : ""].filter(Boolean);
  return `        <li class="card card--writing${entry.soon ? " card--soon" : ""}">
          <div class="card__body">${badge(entry, opts)}
            ${cardTitle(entry, opts, "card__title")}
            <p class="card__summary">${esc(entry.summary)}</p>${meta.length ? `\n            <p class="card__meta">${meta.join(dot)}</p>` : ""}
          </div>
        </li>`;
}

/** Writing row: date | title + summary | reading time, like a contents page.
   Hover (or focus) adds a soft fill and "→" after the title. A "soon" piece
   reads "Coming soon …" in place of its date and isn't a link. */
function writingRow(entry: Entry, opts: CardOpts): string {
  return `        <li class="row${entry.soon ? " row--soon" : ""}">
          ${entry.soon ? soonLabel("row__date") : entry.date ? time("row__date", entry.date) : "<span></span>"}
          <div class="row__main">
            ${cardTitle(entry, opts, "row__title", '<span class="row__arrow" aria-hidden="true">&nbsp;→</span>')}
            <p class="row__summary">${esc(entry.summary)}</p>
          </div>
          <span class="row__time">${entry.soon ? "" : readTime(entry)}</span>
        </li>`;
}

const CARDS: Record<Section, (entry: Entry, opts: CardOpts) => string> = {
  projects: projectCard,
  pursuits: pursuitCard,
  writing: writingCard,
};

/** A grid of cards. A lone item spans the full width. */
const cardList = (entries: Entry[], opts: CardOpts) =>
  `<ul class="card-list${entries.length === 1 ? " card-list--single" : ""}">\n${entries.map((e, i) => CARDS[e.section](e, { ...opts, lead: opts.level === 2 && i === 0 })).join("\n")}\n          </ul>`;

/** Writing as list rows (section page and the hubs' Recent writing). */
const rowList = (entries: Entry[], opts: CardOpts) =>
  `<ul class="row-list">\n${entries.map((e) => writingRow(e, opts)).join("\n")}\n          </ul>`;

/** Landing page: the hand-crafted templates/landing.html, with its few pieces of
   shared copy ({{bio}}, {{work.summary}}, {{life.creed}}, {{socials}} …) and the
   pixelate transition's script ({{pixelate}}) filled in. */
export function landing(template: string, hubs: Partial<Record<World, Hub>>): string {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    if (key === "socials") return socialLinks("          ").trimStart();
    if (key === "bio") return esc(BIO);
    if (key === "pixelate") return PIXELATE_JS;
    const [world, field] = key.split(".") as [World, "summary" | "creed"];
    const value = hubs[world]?.[field];
    if (value === undefined) throw new Error(`templates/landing.html: unknown placeholder {{${key}}}`);
    return esc(value);
  });
}

/** Work hub: the ways on from the hero, to the projects and the values. */
const hubCta = () => `        <p class="hub-cta">
          <a class="btn btn--accent" href="/work/projects">${ICONS.grid}See what I'm building<span aria-hidden="true">&nbsp;→</span></a>
          <a class="btn btn--outline" href="/work/values">${ICONS.compass}See what I stand for<span aria-hidden="true">&nbsp;→</span></a>
        </p>
`;

/** Iron Stack teaser (Work hub only): the transparent logo beside a short
   "Launching in 2027" note. Lazy-loaded; it sits below the fold on phones. */
function ironStackTeaser(): string {
  if (!IRON_STACK) return "";
  const { name, label, text } = IRON_STACK;
  const srcset = [360, 560, 880].map((w) => `/assets/img/ironstack-${w}.avif ${w}w`).join(", ");
  return `        <aside class="teaser" aria-labelledby="teaser-title">
          <picture class="teaser__logo">
            <source type="image/avif" srcset="${srcset}" sizes="(min-width: 701px) min(420px, 55vw), calc(100vw - 98px)" />
            <img src="/assets/img/ironstack-560.webp" width="560" height="339" alt="${esc(name)} logo: a skull on an anvil between code brackets, with the tagline Forged in code" loading="lazy" decoding="async" />
          </picture>
          <div class="teaser__text">
            <p class="teaser__label"><span class="teaser__pulse" aria-hidden="true"></span>${esc(label)}</p>
            <h2 class="teaser__title" id="teaser-title">${esc(name)}</h2>
            <p class="teaser__body">${esc(text)}</p>
          </div>
        </aside>
`;
}

/** The road poster: a still of the 3D scene (scripts/make-road-poster.ts),
   landscape on wider screens, portrait on phones. */
const ROAD_POSTER_W = [1100, 1600, 2200];
const roadPoster = (cls: string, sizes: string, eager: boolean, portrait: boolean) => {
  const set = (ext: string) => ROAD_POSTER_W.map((w) => `/assets/img/road-${w}.${ext} ${w}w`).join(", ");
  const tall = portrait
    ? `\n            <source media="(max-width: 700px)" type="image/avif" srcset="/assets/img/road-portrait-780.avif" width="780" height="1346" />
            <source media="(max-width: 700px)" type="image/webp" srcset="/assets/img/road-portrait-780.webp" width="780" height="1346" />`
    : "";
  return `<picture class="${cls}">${tall}
            <source type="image/avif" srcset="${set("avif")}" sizes="${sizes}" />
            <img src="/assets/img/road-1100.webp" srcset="${set("webp")}" sizes="${sizes}" width="2200" height="1200" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />
          </picture>`;
};

/** Road to Live teaser (Work hub only): a still of the road, linking to it. */
const roadTeaser = () => `        <a class="road-teaser" href="/work/road" data-px>
          ${roadPoster("road-teaser__img", "(min-width: 701px) min(560px, 50vw), calc(100vw - 40px)", false, false)}
          <span class="road-teaser__text">
            <span class="teaser__label">Play with it</span>
            <span class="road-teaser__title">The road to Live</span>
            <span class="road-teaser__body">Every project as a pawn on a board game road, from first pegs in the ground to open for business. Spin it round in 3D.</span>
            <span class="road-teaser__go">See the road<span aria-hidden="true">&nbsp;→</span></span>
          </span>
        </a>
`;

/** Stages in road order, each with a line of board-game copy. Shared with the
   3D scene through the page's JSON. */
const ROAD_STAGES: Array<[ProjectStatus, string]> = [
  ["exploring", "Pegs in the ground: is it worth building?"],
  ["building", "Scaffold up, getting it to run."],
  ["beta", "It works, mostly. People are trying it."],
  ["launching", "Ribbon on, getting ready to ship."],
  ["live", "Open for business."],
  ["paused", "Pulled into the lay-by, on hold."],
  ["archived", "Retired to the scrapyard."],
];

/** The road to Live (/work/road): every project as a pawn on a board game road
   through its stages. A still poster shows first; the 3D (three.js, self-hosted,
   ~150 KB gzipped) loads only when asked for. The list below is the same
   picture in plain HTML: the keyboard path, and the fallback without WebGL. */
export function road(entries: Entry[]): string {
  const projects = entries.filter((e) => e.world === "work" && e.section === "projects" && !e.soon && e.status);
  const data = {
    stages: Object.fromEntries(ROAD_STAGES.map(([k, text]) => [k, { name: capitalise(k), text }])),
    iron: IRON_STACK ? { title: IRON_STACK.name, summary: IRON_STACK.text, label: IRON_STACK.label, logo: "/assets/img/ironstack-560.webp" } : null,
    projects: projects.map((e) => ({ slug: e.slug, title: e.title, summary: e.summary, status: e.status, label: statusLabel(e), logo: e.logo ?? null, url: e.route })),
  };
  // JSON in a script element: only "</" could end it early.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const stage = ([k, text]: [ProjectStatus, string]) => {
    const here = projects.filter((e) => e.status === k);
    const items = here.length
      ? `\n              <ul class="road-list__projects">${here
          .map((e) => `\n                <li><a href="${e.route}" data-px>${logoImg(e, "road-list__logo", 28)}${esc(e.title)}</a></li>`)
          .join("")}\n              </ul>`
      : `\n              <p class="road-list__none">Nobody here right now.</p>`;
    return `\n            <li class="road-list__stage">
              <h3 class="road-list__name"><span class="road-list__dot status--${PROJECT_STATUSES[k]}" aria-hidden="true"></span>${capitalise(k)}</h3>
              <p class="road-list__text">${esc(text)}</p>${items}
            </li>`;
  };
  const main = `      <article class="road">
        <header class="road__head">
          <nav class="crumbs" aria-label="Breadcrumb">
            <ol>
              <li><a href="/work">Work</a></li>
              <li><a href="/work/projects">Projects</a></li>
            </ol>
          </nav>
          <h1 class="list-title">The road to Live</h1>
          <p class="list-intro">A board game for how my projects travel. Each one is a pawn standing at its stage, a red pawn walks the whole road on a loop, and the road ends at the next stop${IRON_STACK ? `: ${esc(IRON_STACK.name)}` : ""}.</p>
        </header>
        <div class="road-stage" id="road-stage">
          ${roadPoster("road-stage__poster", "(min-width: 1140px) 1100px, calc(100vw - 40px)", true, true)}
          <div class="road-stage__start">
            <button class="btn btn--accent road-stage__go" id="road-go" type="button">${ICONS.road}Explore it in 3D</button>
            <p class="road-stage__nogl" id="road-nogl" hidden>This browser can't draw the 3D road, so the stages are listed below.</p>
          </div>
        </div>
        <section class="road-list" aria-labelledby="road-list-title">
          <h2 class="section-eyebrow" id="road-list-title">Projects by stage</h2>
          <ol class="road-list__stages">${ROAD_STAGES.map(stage).join("")}
          </ol>
        </section>
        <script type="application/json" id="road-data">${json}</script>
      </article>`;
  return layout({
    world: "work",
    title: "The road to Live — Work",
    description: "Every go4cas project as a pawn on a board game road through its stages, from Exploring to Live. Interactive 3D.",
    route: "/work/road",
    image: "/assets/img/og-road.jpg",
    wide: true,
    styles: ["/assets/css/road.css"],
    scripts: ["/assets/js/road.js"],
    fuseTarget: true,
    pixelOut: true,
    main,
  });
}

/** A value's title, with the word that turns to capitals on the open card marked. */
const valueTitle = (v: Value) =>
  v.title
    .split(" ")
    .map((word) => (word === v.caps ? `<span class="value__caps">${esc(word)}</span>` : esc(word)))
    .join(" ");

/** Values grid (content/<world>/values.md): rows of 4, 2 and 4 icon tiles, the
   middle row between the go4cas and Iron Stack logos. A tile opens on hover, tap or focus (assets/js/values.js) and each opens its own way
   (assets/css/values.css). All the text is in the page and readable by a screen
   reader whether or not the tile is open.
   --col and --row place the cells on phones, where the rows dissolve into pairs
   and the two logos make a pair of their own. */
const VALUES_ROWS = [4, 2, 4];
const LOGO_PAIR = 2; // on phones, the logos follow this many pairs of values
const goLogo = `<span class="values__wordmark">go<span class="wordmark__4">4</span><span class="wordmark__cas">cas</span></span>`;
const ironStackLogo = `<picture><source type="image/avif" srcset="/assets/img/ironstack-360.avif 360w, /assets/img/ironstack-560.avif 560w" sizes="200px" /><img src="/assets/img/ironstack-560.webp" width="560" height="339" alt="" decoding="async" /></picture>`;
function valuesGrid({ values }: Values, entries: Entry[]): string {
  const cell = (pair: number, i: number) => `--col: ${(i % 2) + 1}; --row: ${pair + 1}`;
  // Decoration: both names are written out elsewhere on the site.
  const logo = (html: string, i: number) => `
              <div class="values__logo" role="presentation" aria-hidden="true" style="${cell(LOGO_PAIR, i)}">${html}</div>`;
  const tile = (v: Values["values"][number], i: number) => {
    const project = v.project && entries.find((e) => e.section === "projects" && e.slug === v.project);
    const link = project ? ` <a class="value__link" href="${project.route}">${esc(project.title)}<span aria-hidden="true">&nbsp;→</span></a>` : "";
    return `
              <div class="value value--${v.id}" role="listitem" style="${cell(Math.floor(i / 2) + (i / 2 >= LOGO_PAIR ? 1 : 0), i)}">
                <h2 class="value__head"><button class="value__btn" type="button" aria-describedby="value-${v.id}"><span class="value__title">${valueTitle(v)}</span></button></h2>
                ${valueIcon(v.id)}
                <div class="value__body"><div class="value__text">
                  <p class="value__desc" id="value-${v.id}">${esc(v.description)}</p>
                  <ul class="value__taglines">${v.taglines.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>${v.example ? `
                  <p class="value__example">${esc(v.example)}${link}</p>` : ""}
                </div></div>
              </div>`;
  };
  const rows: string[] = [];
  for (let i = 0; i < values.length; ) {
    const size = VALUES_ROWS[rows.length] ?? 4;
    const tiles = values.slice(i, i + size).map((v, j) => tile(v, i + j)).join("");
    rows.push(`
            <div class="values__row" role="presentation">${size === 2 ? logo(goLogo, 0) + tiles + logo(ironStackLogo, 1) : tiles}
            </div>`);
    i += size;
  }
  return `<div class="values" id="values" role="list">${rows.join("")}
          </div>`;
}

/** The easter egg beside the values title: cracks open to explain the cards
   (assets/js/values.js). Hidden without scripts, when every card is open anyway. */
const easterEgg = ({ eggTitle, eggText, values }: Values) => {
  const told = values.filter((v) => v.egg);
  const more = told.length
    ? `
              <button class="egg__more" type="button" aria-expanded="false" aria-controls="egg-list">Show more</button>
              <dl class="egg__list" id="egg-list" hidden>${told.map((v) => `
                <div><dt>${esc(v.title)}</dt><dd>${esc(v.egg)}</dd></div>`).join("")}
              </dl>`
    : "";
  return eggTitle && eggText
    ? `
          <div class="egg">
            <button class="egg__btn" type="button" aria-expanded="false" aria-controls="egg-note" aria-label="Easter egg">${EGG_ICON}</button>
            <div class="egg__note" id="egg-note" hidden>
              <p class="egg__title">${esc(eggTitle)}</p>
              <p class="egg__text">${esc(eggText)}</p>${more}
            </div>
          </div>`
    : "";
};

/** Values page (/<world>/values): the grid under a title and one line. */
export function valuesPage(world: World, values: Values, entries: Entry[]): string {
  const main = `      <div class="list list--values">
        <header class="list-head">
          <h1 class="list-title">${esc(values.title)}</h1>
          <p class="list-intro">${esc(values.summary)}</p>${easterEgg(values)}
        </header>
        ${valuesGrid(values, entries)}
      </div>`;
  return layout({
    world,
    title: `${values.title} — ${WORLDS[world].label}`,
    description: values.summary,
    route: `/${world}/values`,
    wide: true,
    styles: ["/assets/css/values.css"],
    scripts: ["/assets/js/values.js"],
    main,
  });
}

/** World hub: hero (portrait facing the text) → featured → recent writing.
   Work puts its portrait on the right, Life on the left, so the two face each
   other. Featured entries never repeat in Recent writing; empty sections are
   left out, and a lone item renders as a full-width row instead of a grid. */
export function hub(hubItem: Hub, entries: Entry[]): string {
  const { world } = hubItem;
  const { persona, portrait } = WORLDS[world];
  const featured = entries.filter((e) => e.featured);
  const writing = entries.filter((e) => e.section === "writing" && !e.featured).slice(0, RECENT_WRITING_COUNT);
  const block = (heading: string, body: string, more = "") =>
    `        <section class="hub-section">
          <div class="hub-section__head">
            <h2 class="section-eyebrow">${heading}</h2>${more}
          </div>
          ${body}
        </section>`;

  const main = `      <article class="hub">
        <header class="hub-hero">
          <div class="hub-hero__portrait">
            <img src="${portrait}" width="426" height="600" alt="" fetchpriority="high" decoding="async" />
          </div>
          <div class="hub-hero__text">
            <p class="hub-eyebrow">${esc(persona)}</p>
            <h1 class="hub-title">${esc(hubItem.title)}</h1>
            <div class="hub-intro">
${hubItem.html}
            </div>
            <p class="creed">${esc(hubItem.creed)}</p>
          </div>
        </header>
${world === "work" ? `${hubCta()}${ironStackTeaser()}${roadTeaser()}` : ""}${featured.length ? block("Featured", cardList(featured, { level: 3, badge: true })) : ""}
${writing.length ? block("Recent writing", rowList(writing, { level: 3 }), `\n            <a class="more-link" href="/${world}/writing">All writing →</a>`) : ""}
      </article>`;

  return layout({
    world,
    title: hubItem.title,
    description: hubItem.summary,
    route: hubItem.route,
    wide: true,
    fuseTarget: true,
    pixelOut: world === "work",
    main,
  });
}

/** Section list: optional intro, then every published entry in the section. */
export function list(world: World, section: Section, entries: Entry[], intro?: SectionIntro): string {
  const heading = intro?.title ?? COLLECTIONS[section].label;
  const introHtml = intro ? `\n          <div class="prose list-intro">\n${intro.html}\n          </div>` : "";
  const road = world === "work" && section === "projects";
  const roadLink = road ? `\n          <p class="list-road"><a class="btn btn--outline" href="/work/road" data-px>${ICONS.road}See the road<span aria-hidden="true">&nbsp;→</span></a></p>` : "";
  const main = `      <div class="list">
        <header class="list-head">
          <h1 class="list-title">${esc(heading)}</h1>${introHtml}${roadLink}
        </header>
        ${section === "writing" ? rowList(entries, { level: 2 }) : cardList(entries, { level: 2 })}
      </div>`;

  return layout({
    world,
    title: `${heading} — ${WORLDS[world].label}`,
    description: intro?.summary ?? `${COLLECTIONS[section].label} from the ${world} world of go4cas.`,
    route: `/${world}/${section}`,
    wide: true,
    pixelOut: road,
    main,
  });
}

/** Entry page. Header: breadcrumb (World / Section), title, summary, one meta
   line; then the optional hero image and the prose. Writing and pursuits end
   with tags ("Filed under …"), the author line and "Keep reading"; projects put
   a sticky facts panel beside the prose and end with "More projects".
   `entries` is every published entry, in loadContent() order. */
export function article(entry: Entry, entries: Entry[]): string {
  const { world, section } = entry;
  const isProject = section === "projects";
  if (entry.layout === "custom") return customArticle(entry, entries);
  const sectionEntries = entries.filter((e) => e.world === world && e.section === section);

  const meta: string[] = [];
  if (entry.date) meta.push(time("entry__date", entry.date));
  if (entry.readingTime) meta.push(`<span>${readTime(entry)}</span>`);
  if (entry.updated) meta.push(time("entry__date", entry.updated, "Updated "));
  if (entry.since) meta.push(`<span>Since ${entry.since}</span>`);
  const metaHtml = meta.length ? `\n          <p class="entry__meta">${meta.join(dot)}</p>` : "";

  // The hero is the page's largest paint, so it loads eagerly at high priority.
  const hero = entry.image
    ? `\n        <div class="entry__hero"><img src="${esc(entry.image)}" alt="" width="1200" height="630" fetchpriority="high" decoding="async" /></div>`
    : "";

  const head = `        <header class="entry__head">
          ${crumbs(entry)}
          ${entry.logo ? `<div class="entry__brand">${logoImg(entry, "entry__logo", 64, true)}<h1 class="entry__title">${esc(entry.title)}</h1></div>` : `<h1 class="entry__title">${esc(entry.title)}</h1>`}
          <p class="entry__summary">${esc(entry.summary)}</p>${metaHtml}
        </header>${hero}${entry.valueIcons ? valueStrip : ""}`;

  const main = isProject
    ? projectBody(entry, head, sectionEntries.filter((e) => e !== entry))
    : `      <article class="entry entry--${section}">
${head}
        <div class="prose${section === "writing" ? " prose--lead" : ""}">
${entry.html}
        </div>${filedUnder(entry)}
${authorLine(entry)}
      </article>
${keepReading(entry, sectionEntries, entries)}`;

  return layout({
    world,
    title: entry.title,
    description: entry.summary,
    route: entry.route,
    article: true,
    image: entry.image,
    wide: true,
    styles: entry.styles,
    scripts: entry.scripts,
    fuseTarget: isProject, // the road pixelates into project pages
    main,
  });
}

/** Custom-layout entry: an interactive piece that brings its own title block,
   CSS and JS. The page keeps the breadcrumb above it and the usual ending
   (tags, author line, Keep reading); it spans the full rail. */
function customArticle(entry: Entry, entries: Entry[]): string {
  const { world, section } = entry;
  const sectionEntries = entries.filter((e) => e.world === world && e.section === section);
  const main = `      <article class="entry entry--custom">
        ${crumbs(entry)}
${entry.html}
        <div class="entry__end">${filedUnder(entry)}
${authorLine(entry)}
        </div>
      </article>
${keepReading(entry, sectionEntries, entries)}`;
  return layout({
    world,
    title: entry.title,
    description: entry.summary,
    route: entry.route,
    article: true,
    image: entry.image,
    wide: true,
    styles: entry.styles,
    scripts: entry.scripts,
    main,
  });
}

/** Breadcrumb: World / Section. */
const crumbs = (entry: Entry) => `<nav class="crumbs" aria-label="Breadcrumb">
          <ol>
            <li><a href="/${entry.world}">${WORLDS[entry.world].label}</a></li>
            <li><a href="/${entry.world}/${entry.section}">${COLLECTIONS[entry.section].label}</a></li>
          </ol>
        </nav>`;

/** Project page: prose beside a sticky facts panel (stacked above it on
   phones), its H2s numbered 01, 02 …, then "More projects". */
function projectBody(entry: Entry, head: string, others: Entry[]): string {
  const rows: Array<[string, string]> = [
    ["Status", `<span class="status status--${statusGroup(entry)}">${esc(statusLabel(entry))}</span>`],
  ];
  if (entry.client) rows.push(["Type", "Client work"]);
  if (entry.year) rows.push(["Year", String(entry.year)]);
  if (entry.stack.length) rows.push(["Stack", entry.stack.map(esc).join("<br />")]);
  const links = linkEntries(entry);
  const buttons = links.length
    ? `\n            <p class="facts__actions">${links
        .map(
          ([kind, url]) =>
            `<a class="btn${kind === "site" ? " btn--accent" : ""}" href="${esc(url)}" target="_blank" rel="noopener">${LINK_KINDS[kind].icon(url)}${LINK_KINDS[kind].label}<span class="visually-hidden"> (opens in a new tab)</span></a>`,
        )
        .join("")}</p>`
    : "";
  const more = others.length
    ? `
      <section class="entry-more" aria-labelledby="more-projects">
        <h2 class="section-eyebrow" id="more-projects">More projects</h2>
        <ul class="next-list">
${others.map((e) => nextCard(e, "", `<span class="next__summary">${esc(e.summary)}</span>`)).join("\n")}
        </ul>
      </section>`
    : "";

  return `      <article class="entry entry--project">
${head}
        <div class="project">
          <aside class="facts" aria-label="Project facts">
            <dl class="facts__list">
${rows.map(([k, v]) => `              <dt>${k}</dt>\n              <dd>${v}</dd>`).join("\n")}
            </dl>${buttons}
          </aside>
          <div class="prose prose--numbered">
${entry.html}
          </div>
        </div>
      </article>${more}`;
}

/** `valueIcons: true`: the ten value icons in one quiet row. Decoration only. */
const valueStrip = `
        <div class="value-strip" aria-hidden="true">${VALUE_IDS.map(valueIcon).join("")}</div>`;

/** Tags as plain text: "Filed under a, b". */
const filedUnder = (entry: Entry) =>
  entry.tags.length
    ? `\n        <p class="filed">Filed under ${entry.tags.map((t) => `<span class="filed__tag">${esc(t)}</span>`).join(", ")}</p>`
    : "";

/** Author line: the world's portrait, name, bio and a reply-by-email button. */
function authorLine(entry: Entry): string {
  const subject = encodeURIComponent(`Re: ${entry.title}`);
  return `        <aside class="author" aria-label="About the author">
          <img class="author__img" src="${WORLDS[entry.world].avatar}" alt="" width="64" height="64" loading="lazy" decoding="async" />
          <p class="author__text"><span class="author__name">Cas</span> <span class="author__bio">${esc(BIO)}</span></p>
          <a class="btn btn--outline" href="mailto:${EMAIL}?subject=${subject}">${ICONS.email}Reply by email</a>
        </aside>`;
}

/** A "Keep reading" / "More projects" card: a label, the title, and optional extra. */
const nextCard = (entry: Entry, label: string, extra = "", cls = "") =>
  `          <li><a class="next${cls}" href="${entry.route}">${label}<span class="next__title">${esc(entry.title)}</span>${extra}</a></li>`;

/** Keep reading: the next entry along in this world and section (the older
   post, for writing), then the latest from the other world. */
function keepReading(entry: Entry, sectionEntries: Entry[], entries: Entry[]): string {
  const { world, section } = entry;
  const worldLabel = WORLDS[world].label;
  // "Soon" pieces have no page to send anyone to.
  const readable = sectionEntries.filter((e) => !e.soon);
  const next = readable[readable.indexOf(entry) + 1];
  const other = WORLD_KEYS.find((w) => w !== world)!;
  const otherEntries = entries.filter((e) => e.world === other && !e.soon);
  // Latest = newest writing; a world with no writing offers its first entry.
  const latest = otherEntries.filter((e) => e.date).sort((a, b) => b.date!.localeCompare(a.date!))[0] ?? otherEntries[0];
  const cards = [
    next &&
      nextCard(
        next,
        `<span class="next__label"><span aria-hidden="true">← </span>${section === "writing" ? "Older" : "Next"} in ${worldLabel}</span>`,
      ),
    latest &&
      nextCard(
        latest,
        `<span class="next__label">From the other world<span aria-hidden="true"> →</span></span>`,
        "",
        ` next--other world-${other}`,
      ),
  ].filter(Boolean);
  if (!cards.length) return "";
  return `      <section class="entry-more" aria-labelledby="keep-reading">
        <h2 class="section-eyebrow" id="keep-reading">Keep reading</h2>
        <ul class="next-list">
${cards.join("\n")}
        </ul>
      </section>`;
}

/** 404: served by the Worker (and the dev server) for any unknown path. */
export function notFound(): string {
  const main = `      <article class="entry">
        <header class="entry__head">
          <p class="entry__kicker">404</p>
          <h1 class="entry__title">Nothing here</h1>
          <p class="entry__summary">That page doesn't exist, or it moved.</p>
        </header>
        <p class="section-nav">${WORLD_KEYS.map((w) => `<a class="section-link" href="/${w}">${WORLDS[w].label}</a>`).join(" ")}<a class="section-link" href="/">Home</a></p>
      </article>`;
  return layout({ title: "Not found", description: "Page not found.", route: "/404", wide: true, main });
}
