// Page templates: landing, world hub, section list, entry page, 404, and the
// shared entry card. Entries arrive pre-sorted from loadContent().

import { layout, socialLinks } from "./layout.ts";
import { COLLECTIONS, LINK_KINDS, PROJECT_STATUSES, WORLDS, WORLD_KEYS, type LinkKind, type Section, type World } from "../lib/schema.ts";
import { BIO, EMAIL, IRON_STACK, esc, formatDate } from "../lib/site.ts";
import type { Entry, Hub, SectionIntro } from "../lib/content.ts";
import { ICONS } from "../lib/icons.ts";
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

/** Work hub: the way from the hero into the full projects list. */
const projectsCta = () => `        <p class="hub-cta">
          <a class="btn btn--accent" href="/work/projects">${ICONS.grid}See what I'm building<span aria-hidden="true">&nbsp;→</span></a>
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
${world === "work" ? `${projectsCta()}${ironStackTeaser()}` : ""}${featured.length ? block("Featured", cardList(featured, { level: 3, badge: true })) : ""}
${writing.length ? block("Recent writing", rowList(writing, { level: 3 }), `\n            <a class="more-link" href="/${world}/writing">All writing →</a>`) : ""}
      </article>`;

  return layout({ world, title: hubItem.title, description: hubItem.summary, route: hubItem.route, wide: true, fuseTarget: true, main });
}

/** Section list: optional intro, then every published entry in the section. */
export function list(world: World, section: Section, entries: Entry[], intro?: SectionIntro): string {
  const heading = intro?.title ?? COLLECTIONS[section].label;
  const introHtml = intro ? `\n          <div class="prose list-intro">\n${intro.html}\n          </div>` : "";
  const main = `      <div class="list">
        <header class="list-head">
          <h1 class="list-title">${esc(heading)}</h1>${introHtml}
        </header>
        ${section === "writing" ? rowList(entries, { level: 2 }) : cardList(entries, { level: 2 })}
      </div>`;

  return layout({
    world,
    title: `${heading} — ${WORLDS[world].label}`,
    description: intro?.summary ?? `${COLLECTIONS[section].label} from the ${world} world of go4cas.`,
    route: `/${world}/${section}`,
    wide: true,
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
        </header>${hero}`;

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
