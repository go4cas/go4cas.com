// Page templates: landing, world hub, section list, entry page, 404, and the
// shared entry card. Entries arrive pre-sorted from loadContent().

import { layout, socialLinks } from "./layout.ts";
import { COLLECTIONS, LINK_KINDS, WORLDS, WORLD_KEYS, type LinkKind, type Section, type World } from "../lib/schema.ts";
import { BIO, esc, formatDate } from "../lib/site.ts";
import type { Entry, Hub, SectionIntro } from "../lib/content.ts";

const RECENT_WRITING_COUNT = 5;

const time = (cls: string, date: string, prefix = "") =>
  `<time class="${cls}" datetime="${esc(date)}">${prefix}${esc(formatDate(date))}</time>`;
const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1);
const signOff = (hub: Hub) => `<p class="sign-off">${esc(hub.creed)}</p>`;

/** Short facts for a card or entry header: date, status, year, since. */
function facts(entry: Entry): string[] {
  const out: string[] = [];
  if (entry.date) out.push(time("meta__date", entry.date));
  if (entry.status) out.push(`<span class="status status--${entry.status}">${capitalise(entry.status)}</span>`);
  if (entry.year) out.push(`<span>${entry.year}</span>`);
  if (entry.since) out.push(`<span>Since ${entry.since}</span>`);
  return out;
}

const tagList = (entry: Entry, cls: string) =>
  entry.tags.length
    ? `<ul class="tags ${cls}" aria-label="Tags">${entry.tags.map((t) => `<li class="tag">#${esc(t)}</li>`).join("")}</ul>`
    : "";

const linkEntries = (entry: Entry) =>
  (Object.keys(LINK_KINDS) as LinkKind[]).filter((k) => entry.links[k]).map((k) => [k, entry.links[k]!] as const);

const readTime = (entry: Entry) => (entry.readingTime ? `${entry.readingTime} min read` : "");
const dot = '<span aria-hidden="true">·</span>';

/** How a card list renders: its card titles' heading level (h2 under a page's
   h1, h3 under a hub section's h2) and whether to badge each card's type
   (mixed lists only, i.e. Featured). */
interface CardOpts {
  level: 2 | 3;
  badge?: boolean;
}

const badge = (entry: Entry, opts: CardOpts) => {
  if (!opts.badge) return "";
  const { icon, kind } = COLLECTIONS[entry.section];
  return `\n            <span class="card__kind">${icon}${kind}</span>`;
};

/** The title is a stretched link: its ::after overlay covers the whole card,
   and anything clickable inside the card sits above it. */
const cardTitle = (entry: Entry, opts: CardOpts, cls: string, after = "") =>
  `<h${opts.level} class="${cls}"><a class="card__link" href="${entry.route}">${esc(entry.title)}${after}</a></h${opts.level}>`;

/** Card image: the entry's own `image`, lazy-loaded (cards sit below the fold). */
const cardImage = (entry: Entry, cls: string) =>
  entry.image
    ? `\n            <div class="${cls}"><img src="${esc(entry.image)}" alt="" width="1200" height="630" loading="lazy" decoding="async" /></div>`
    : "";

/** Project card: screenshot, status pill + year, title, summary, stack, and
   labelled link buttons ("Source ↗", "Live ↗", "Docs ↗"). */
function projectCard(entry: Entry, opts: CardOpts): string {
  const facts = [
    entry.status ? `<span class="pill pill--${entry.status}">${capitalise(entry.status)}</span>` : "",
    entry.year ? `<span class="card__year">${entry.year}</span>` : "",
  ].join("");
  const stack = entry.stack.length ? `\n            <p class="card__stack">${entry.stack.map(esc).join(" · ")}</p>` : "";
  const buttons = linkEntries(entry)
    .map(
      ([kind, url]) =>
        `<a class="btn${kind === "site" ? " btn--accent" : ""}" href="${esc(url)}" target="_blank" rel="noopener">${LINK_KINDS[kind].button}<span class="visually-hidden">: ${esc(entry.title)} (opens in a new tab)</span> <span aria-hidden="true">↗</span></a>`,
    )
    .join("");
  return `        <li class="card card--project${entry.image ? " card--has-image" : ""}">${cardImage(entry, "card__media")}
          <div class="card__body">${badge(entry, opts)}
            ${facts ? `<p class="card__facts">${facts}</p>\n            ` : ""}${cardTitle(entry, opts, "card__title")}
            <p class="card__summary">${esc(entry.summary)}</p>${stack}${buttons ? `\n            <p class="card__actions">${buttons}</p>` : ""}
          </div>
        </li>`;
}

/** Pursuit card: image-led, with the title, summary and "Since" over a bottom
   gradient. Without an image, a warm-tinted panel stands in. */
function pursuitCard(entry: Entry, opts: CardOpts): string {
  return `        <li class="card card--pursuit">${cardImage(entry, "card__media")}
          <div class="card__body">${badge(entry, opts)}
            ${entry.since ? `<p class="card__since">Since ${entry.since}</p>\n            ` : ""}${cardTitle(entry, opts, "card__title")}
            <p class="card__summary">${esc(entry.summary)}</p>
          </div>
        </li>`;
}

/** Writing in a mixed list (Featured): a compact card with its type badge. */
function writingCard(entry: Entry, opts: CardOpts): string {
  const meta = [entry.date ? time("meta__date", entry.date) : "", readTime(entry) ? `<span>${readTime(entry)}</span>` : ""].filter(Boolean);
  return `        <li class="card card--writing">
          <div class="card__body">${badge(entry, opts)}
            ${cardTitle(entry, opts, "card__title")}
            <p class="card__summary">${esc(entry.summary)}</p>${meta.length ? `\n            <p class="card__meta">${meta.join(dot)}</p>` : ""}
          </div>
        </li>`;
}

/** Writing row: date | title + summary | reading time, like a contents page.
   Hover (or focus) adds a soft fill and "→" after the title. */
function writingRow(entry: Entry, opts: CardOpts): string {
  return `        <li class="row">
          ${entry.date ? time("row__date", entry.date) : "<span></span>"}
          <div class="row__main">
            ${cardTitle(entry, opts, "row__title", '<span class="row__arrow" aria-hidden="true">&nbsp;→</span>')}
            <p class="row__summary">${esc(entry.summary)}</p>
          </div>
          <span class="row__time">${readTime(entry)}</span>
        </li>`;
}

const CARDS: Record<Section, (entry: Entry, opts: CardOpts) => string> = {
  projects: projectCard,
  pursuits: pursuitCard,
  writing: writingCard,
};

/** A grid of cards. A lone item spans the full width. */
const cardList = (entries: Entry[], opts: CardOpts) =>
  `<ul class="card-list${entries.length === 1 ? " card-list--single" : ""}">\n${entries.map((e) => CARDS[e.section](e, opts)).join("\n")}\n          </ul>`;

/** Writing as list rows (section page and the hubs' Recent writing). */
const rowList = (entries: Entry[], opts: CardOpts) =>
  `<ul class="row-list">\n${entries.map((e) => writingRow(e, opts)).join("\n")}\n          </ul>`;

/** Landing page: the hand-crafted templates/landing.html, with its few pieces of
   shared copy ({{bio}}, {{work.summary}}, {{life.creed}}, {{socials}} …) filled in. */
export function landing(template: string, hubs: Partial<Record<World, Hub>>): string {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    if (key === "socials") return socialLinks("          ").trimStart();
    if (key === "bio") return esc(BIO);
    const [world, field] = key.split(".") as [World, "summary" | "creed"];
    const value = hubs[world]?.[field];
    if (value === undefined) throw new Error(`templates/landing.html: unknown placeholder {{${key}}}`);
    return esc(value);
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
${featured.length ? block("Featured", cardList(featured, { level: 3, badge: true })) : ""}
${writing.length ? block("Recent writing", rowList(writing, { level: 3 }), `\n            <a class="more-link" href="/${world}/writing">All writing →</a>`) : ""}
      </article>`;

  return layout({ world, title: hubItem.title, description: hubItem.summary, route: hubItem.route, wide: true, main });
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

/** Entry page: rendered Markdown with its facts, tags, links and back-links. */
export function article(entry: Entry, hubItem: Hub): string {
  const { world, section } = entry;
  const collection = COLLECTIONS[section];
  const backLink = `      <a class="backlink" href="/${world}/${section}">← ${collection.label}</a>`;
  const meta = facts(entry);
  if (entry.updated) meta.push(time("meta__date", entry.updated, "Updated "));
  if (entry.stack.length) meta.push(`<span>${entry.stack.map(esc).join(", ")}</span>`);
  const metaHtml = meta.length ? `\n          <p class="article__meta">${meta.join('<span aria-hidden="true">·</span>')}</p>` : "";
  const links = linkEntries(entry);
  const linksHtml = links.length
    ? `\n          <p class="article__links">${links
        .map(([kind, url]) => `<a class="out-link" href="${esc(url)}" target="_blank" rel="noopener">${LINK_KINDS[kind].icon(url)}${LINK_KINDS[kind].label}</a>`)
        .join("")}</p>`
    : "";

  const main = `      <article class="article">
        <header class="article-head">
${backLink}
          <p class="eyebrow">${collection.label}</p>
          <h1 class="article__title">${esc(entry.title)}</h1>
          <p class="article__summary">${esc(entry.summary)}</p>${metaHtml}${linksHtml}
          ${tagList(entry, "article__tags")}
        </header>
        <div class="prose">
${entry.html}
        </div>
        ${signOff(hubItem)}
${backLink}
      </article>`;

  return layout({
    world,
    title: entry.title,
    description: entry.summary,
    route: entry.route,
    article: true,
    image: entry.image,
    main,
  });
}

/** 404: served by the Worker (and the dev server) for any unknown path. */
export function notFound(): string {
  const main = `      <article class="article">
        <header class="article-head">
          <p class="eyebrow">404</p>
          <h1 class="article__title">Nothing here</h1>
          <p class="article__summary">That page doesn't exist, or it moved.</p>
        </header>
        <p class="section-nav">${WORLD_KEYS.map((w) => `<a class="section-link" href="/${w}">${WORLDS[w].label}</a>`).join(" ")}<a class="section-link" href="/">Home</a></p>
      </article>`;
  return layout({ title: "Not found", description: "Page not found.", route: "/404", main });
}
