// Content pipeline: walk content/, classify each file by its path, validate
// frontmatter against lib/schema.ts, render Markdown, drop drafts. Problems are
// collected (not thrown one-at-a-time) so an author can fix everything in one pass.
//
//   <world>/index.md                    world hub
//   <world>/values.md                   the world's values page
//   <world>/<section>/index.md          optional section intro
//   <world>/<section>/<slug>.md         entry
//   <world>/<section>/<slug>/index.md   entry with its own files (images etc.)
//   <world>/<section>/<slug>/<file>     a file served next to that entry

import { Glob } from "bun";
import matter from "gray-matter";
import { Marked, type Tokens } from "marked";
import {
  COLLECTIONS,
  HUB_FIELDS,
  SECTION_FIELDS,
  SLUG_RE,
  VALUES_FIELDS,
  WORLDS,
  WORLD_KEYS,
  validate,
  type Field,
  type LinkKind,
  type ProjectStatus,
  type Section,
  type Value,
  type World,
} from "./schema.ts";
import { esc } from "./site.ts";

export const CONTENT_DIR = "content";

export interface Hub {
  world: World;
  title: string;
  summary: string;
  creed: string;
  feed: string;
  html: string;
  route: string;
}

export interface Values {
  title: string;
  summary: string;
  eggTitle?: string;
  eggText?: string;
  values: Value[];
}

export interface SectionIntro {
  title: string;
  summary: string;
  html: string;
}

export interface Entry {
  world: World;
  section: Section;
  slug: string;
  route: string; // e.g. /work/writing/foo
  title: string;
  summary: string;
  html: string;
  featured: boolean;
  image?: string; // absolute path of the entry's own social image
  layout?: "custom"; // the body brings its own title block (see lib/schema.ts)
  styles: string[]; // absolute paths of the entry's own stylesheets
  scripts: string[]; // absolute paths of the entry's own scripts
  files: string[]; // source paths copied next to the page
  // writing
  date?: string; // YYYY-MM-DD
  updated?: string;
  readingTime?: number; // minutes, computed at build time from the body
  tags: string[];
  soon: boolean; // announced, not written yet: listed without a link or page
  valueIcons: boolean; // the ten value icons in a row above the text
  // projects
  status?: ProjectStatus;
  launch?: string; // YYYY or YYYY-MM, status "launching" only
  logo?: string; // absolute path of the product's logo
  logoRatio: number; // width / height, from an SVG logo's viewBox (1 otherwise)
  client: boolean; // built for someone else
  year?: number;
  stack: string[];
  links: Partial<Record<LinkKind, string>>;
  // projects + pursuits
  since?: number;
  order?: number;
}

export interface Content {
  hubs: Partial<Record<World, Hub>>;
  values: Partial<Record<World, Values>>;
  intros: Map<string, SectionIntro>; // keyed "<world>/<section>"
  entries: Entry[]; // sorted: by world, section, then the collection's own order
  draftsSkipped: number;
  errors: string[];
}

export async function loadContent(): Promise<Content> {
  const content: Content = { hubs: {}, values: {}, intros: new Map(), entries: [], draftsSkipped: 0, errors: [] };
  const paths = (await Array.fromAsync(new Glob("**/*").scan({ cwd: CONTENT_DIR })))
    .map((p) => p.replaceAll("\\", "/"))
    .sort();

  // Files inside entry folders, keyed by the folder ("<world>/<section>/<slug>").
  const folderFiles = new Map<string, string[]>();
  for (const rel of paths) {
    const parts = rel.split("/");
    if (parts.length === 4 && parts[3] !== "index.md" && !rel.endsWith(".md")) {
      const folder = parts.slice(0, 3).join("/");
      folderFiles.set(folder, [...(folderFiles.get(folder) ?? []), parts[3]]);
    }
  }
  const usedFolders = new Set<string>();

  for (const rel of paths) {
    const fail = (msg: string) => content.errors.push(`✗ ${CONTENT_DIR}/${rel}: ${msg}`);
    const parts = rel.split("/");
    const [world, section, name, file] = parts as [World, Section, string?, string?];

    if (!(world in WORLDS)) {
      fail(`unknown world "${world}" (expected ${WORLD_KEYS.join(" or ")})`);
      continue;
    }
    if (parts.length === 2) {
      if (section === ("values.md" as string) && "values" in WORLDS[world]) {
        const doc = await read(rel, VALUES_FIELDS, fail);
        if (doc) content.values[world] = doc.fm as unknown as Values;
      } else if (section !== ("index.md" as string)) fail("unexpected file (a world folder holds index.md, values.md and section folders)");
      else {
        const doc = await read(rel, HUB_FIELDS, fail);
        if (doc) content.hubs[world] = { world, ...(doc.fm as Omit<Hub, "world">), html: doc.html, route: `/${world}` };
      }
      continue;
    }
    if (!(WORLDS[world].sections as Section[]).includes(section)) {
      fail(`section "${section}" is not valid for world "${world}" (expected ${WORLDS[world].sections.join(" or ")})`);
      continue;
    }
    if (parts.length === 3 && name === "index.md") {
      const doc = await read(rel, SECTION_FIELDS, fail);
      if (doc) content.intros.set(`${world}/${section}`, { ...(doc.fm as Omit<SectionIntro, "html">), html: doc.html });
      continue;
    }

    const isFolder = parts.length === 4;
    if (isFolder && file !== "index.md") {
      if (file!.endsWith(".md")) fail('an entry folder holds one Markdown file, named "index.md"');
      continue; // other files are attached to their entry below
    }
    if (parts.length > 4 || (!isFolder && !name!.endsWith(".md"))) {
      fail(`unexpected path (see the layout at the top of lib/content.ts)`);
      continue;
    }
    const slug = isFolder ? name! : name!.replace(/\.md$/, "");
    if (!SLUG_RE.test(slug)) {
      fail(`invalid slug "${slug}" (use kebab-case)`);
      continue;
    }

    const folder = `${world}/${section}/${slug}`;
    if (isFolder) usedFolders.add(folder);
    const route = `/${folder}`;
    const files = isFolder ? (folderFiles.get(folder) ?? []) : [];
    const doc = await read(rel, COLLECTIONS[section].fields, fail, { route, files });
    if (!doc) continue;
    const fm = doc.fm;
    if (section === "writing" && fm.date == null && fm.soon !== true) {
      fail("missing required field: date (only a `soon: true` piece can leave it out)");
      continue;
    }
    if (fm.launch != null && fm.status !== "launching") {
      fail('launch is only for status "launching"');
      continue;
    }
    const own = [fm.image, fm.logo, ...((fm.styles as string[]) ?? []), ...((fm.scripts as string[]) ?? [])].filter(Boolean) as string[];
    const missing = own.filter((f) => !files.includes(f));
    if (missing.length) {
      missing.forEach((f) =>
        fail(`file "${f}" not found${isFolder ? " in the entry's folder" : " (move the entry into a folder to add files)"}`),
      );
      continue;
    }
    // Drafts are dropped only after validation, so malformed drafts still fail.
    if (fm.draft) {
      content.draftsSkipped++;
      continue;
    }

    content.entries.push({
      world,
      section,
      slug,
      route,
      title: fm.title as string,
      summary: fm.summary as string,
      html: doc.html,
      featured: fm.featured === true,
      image: fm.image ? `${route}/${fm.image}` : undefined,
      layout: fm.layout as Entry["layout"],
      styles: ((fm.styles as string[]) ?? []).map((f) => `${route}/${f}`),
      scripts: ((fm.scripts as string[]) ?? []).map((f) => `${route}/${f}`),
      files: files.map((f) => `${CONTENT_DIR}/${folder}/${f}`),
      date: fm.date as string | undefined,
      updated: fm.updated as string | undefined,
      readingTime: section === "writing" ? readingTime(doc.words) : undefined,
      tags: (fm.tags as string[]) ?? [],
      soon: fm.soon === true,
      valueIcons: fm.valueIcons === true,
      status: fm.status as ProjectStatus | undefined,
      launch: fm.launch == null ? undefined : String(fm.launch),
      logo: fm.logo ? `${route}/${fm.logo}` : undefined,
      logoRatio: await svgRatio(fm.logo ? `${CONTENT_DIR}/${folder}/${fm.logo}` : undefined),
      client: fm.client === true,
      year: fm.year as number | undefined,
      stack: (fm.stack as string[]) ?? [],
      links: (fm.links as Entry["links"]) ?? {},
      since: fm.since as number | undefined,
      order: fm.order as number | undefined,
    });
  }

  for (const folder of folderFiles.keys()) {
    if (!usedFolders.has(folder)) content.errors.push(`✗ ${CONTENT_DIR}/${folder}/: files without an index.md`);
  }

  // An example's project must be a page the card can link to.
  for (const [world, { values }] of Object.entries(content.values)) {
    for (const { id, project } of values) {
      if (project && !content.entries.some((e) => e.world === world && e.section === "projects" && e.slug === project)) {
        content.errors.push(`✗ ${CONTENT_DIR}/${world}/values.md: ${id}: no published project "${project}"`);
      }
    }
  }

  content.entries.sort(compareEntries);
  return content;
}

/** Width / height of an SVG from its viewBox, so a wordmark logo keeps its
   shape; square (1) for anything else. */
async function svgRatio(path?: string): Promise<number> {
  if (!path?.endsWith(".svg")) return 1;
  const box = (await Bun.file(path).text()).match(/viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
  return box ? Number(box[1]) / Number(box[2]) : 1;
}

/** By world and section (schema order), then newest first or by `order`, then
   title; "soon" pieces go last, after everything already written. */
function compareEntries(a: Entry, b: Entry): number {
  const worldOrder = WORLD_KEYS.indexOf(a.world) - WORLD_KEYS.indexOf(b.world);
  const sections = WORLDS[a.world].sections as Section[];
  const sectionOrder = sections.indexOf(a.section) - sections.indexOf(b.section);
  if (worldOrder || sectionOrder) return worldOrder || sectionOrder;
  if (a.soon !== b.soon) return a.soon ? 1 : -1;
  const own =
    COLLECTIONS[a.section].sort === "date"
      ? (b.date ?? "").localeCompare(a.date ?? "")
      : (a.order ?? Infinity) - (b.order ?? Infinity) || 0;
  return own || a.title.localeCompare(b.title);
}

/** Parse, normalise and validate one Markdown file; undefined if it has problems. */
async function read(
  rel: string,
  fields: Record<string, Field>,
  fail: (msg: string) => void,
  entry?: { route: string; files: string[] },
) {
  let parsed: matter.GrayMatterFile<string>;
  try {
    parsed = matter(await Bun.file(`${CONTENT_DIR}/${rel}`).text());
  } catch (e) {
    fail(`failed to parse frontmatter: ${(e as Error).message}`);
    return;
  }
  // gray-matter parses an unquoted YYYY-MM-DD into a Date; normalise it back.
  const fm = Object.fromEntries(
    Object.entries(parsed.data).map(([k, v]) => [k, v instanceof Date ? v.toISOString().slice(0, 10) : v]),
  );
  const problems = validate(fm, fields);
  const html = render(parsed.content, entry, problems);
  if (problems.length) {
    problems.forEach(fail);
    return;
  }
  return { fm, html, words: countWords(parsed.content) };
}

export const WORDS_PER_MINUTE = 220;

/** Minutes to read: words / 220, rounded up, never less than 1. */
export const readingTime = (words: number) => Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

/** Words in a Markdown body: drops HTML tags, link/image URLs and Markdown
   punctuation, then counts the runs of letters or digits left. */
export function countWords(markdown: string): number {
  const text = markdown
    .replace(/<[^>]+>/g, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)?.length ?? 0;
}

/** Markdown → HTML. Relative links and images that name one of the entry's own
   files are rewritten to absolute paths (pages are served without a trailing
   slash, so a bare "photo.jpg" would otherwise resolve one level up).
   Images load lazily, and an image on a line of its own with a title,
   `![alt](photo.jpg "Caption")`, becomes a <figure> with that <figcaption>. */
function render(markdown: string, entry: { route: string; files: string[] } | undefined, problems: string[]): string {
  const marked = new Marked({
    gfm: true,
    renderer: {
      image(href, title, text) {
        const t = title ? ` title="${esc(title)}"` : "";
        return `<img src="${esc(href)}" alt="${esc(text)}"${t} loading="lazy" decoding="async" />`;
      },
      paragraph(text) {
        // A lone image with a title: the title becomes its caption.
        const fig = text.match(/^<img ([^>]*?) title="([^"]*)"([^>]*)>$/);
        if (!fig) return false; // default rendering
        return `<figure>\n<img ${fig[1]}${fig[3]}>\n<figcaption>${fig[2]}</figcaption>\n</figure>\n`;
      },
    },
    walkTokens(token) {
      if (token.type !== "link" && token.type !== "image") return;
      const t = token as Tokens.Link | Tokens.Image;
      if (/^([a-z][a-z0-9+.-]*:|\/|#|\?)/i.test(t.href)) return; // absolute, root-relative or fragment
      const file = decodeURIComponent(t.href.split(/[?#]/)[0]);
      if (entry?.files.includes(file)) t.href = `${entry.route}/${t.href}`;
      else if (t.type === "image") problems.push(`image "${t.href}" not found${entry ? " in the entry's folder" : ""}`);
    },
  });
  return marked.parse(markdown) as string;
}
