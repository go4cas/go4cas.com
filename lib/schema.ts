// The content model, declared once. Each collection (a section like "writing")
// lists its frontmatter fields, how its entries sort, and how it's labelled.
// Each world lists the collections it uses, in display order. Adding a section
// is one entry here plus a folder under content/<world>/.

import { ICONS } from "./icons.ts";
import { VALUE_IDS, type ValueId } from "./values.ts";

/** Returns an error message, or undefined when the value is valid. */
export type Check = (value: unknown) => string | undefined;
export interface Field {
  check: Check;
  required?: boolean;
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isUrl = (v: unknown) => typeof v === "string" && /^(https?:\/\/|mailto:)/.test(v);

const text: Check = (v) => (typeof v === "string" && v.trim() ? undefined : "must be non-empty text");
const bool: Check = (v) => (typeof v === "boolean" ? undefined : "must be true or false");
const date: Check = (v) =>
  typeof v === "string" && DATE_RE.test(v) && !Number.isNaN(Date.parse(v)) ? undefined : "must be a date (YYYY-MM-DD)";
const year: Check = (v) => (Number.isInteger(v) && (v as number) >= 1900 && (v as number) <= 2100 ? undefined : "must be a year, e.g. 2024");
const whole: Check = (v) => (Number.isInteger(v) ? undefined : "must be a whole number");
const oneOf =
  (...options: string[]): Check =>
  (v) =>
    options.includes(v as string) ? undefined : `must be one of: ${options.join(", ")}`;
const textList: Check = (v) =>
  Array.isArray(v) && v.length && v.every((s) => typeof s === "string" && s.trim()) ? undefined : "must be a list of text";
const tagList: Check = (v) =>
  Array.isArray(v) && v.length && v.every((s) => typeof s === "string" && SLUG_RE.test(s))
    ? undefined
    : "must be a list of kebab-case tags";
// A file next to the entry (folder entries only); the loader checks it exists.
const localFile: Check = (v) =>
  typeof v === "string" && /^[\w.-]+$/.test(v) && !v.startsWith(".") ? undefined : "must be a file name in the entry's folder";
const localFiles =
  (ext: string): Check =>
  (v) =>
    Array.isArray(v) && v.length && v.every((f) => !localFile(f) && (f as string).endsWith(ext))
      ? undefined
      : `must be a list of ${ext} file names in the entry's folder`;

/** Outbound links a project can carry, in display order. `label` is the entry
   page's facts-panel button ("View source"); `button` is the card's shorter one
   ("Source"). `icon` leads both: the GitHub mark for a GitHub repo, otherwise a
   plain glyph (code, globe, book). */
export const LINK_KINDS = {
  repo: { label: "View source", button: "Source", icon: (url: string) => (new URL(url).hostname === "github.com" ? ICONS.github : ICONS.code) },
  site: { label: "Visit site", button: "Live", icon: () => ICONS.globe },
  docs: { label: "Read the docs", button: "Docs", icon: () => ICONS.book },
};
export type LinkKind = keyof typeof LINK_KINDS;
const links: Check = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return `must be a map of ${Object.keys(LINK_KINDS).join("/")} → URL`;
  for (const [kind, url] of Object.entries(v)) {
    if (!(kind in LINK_KINDS)) return `unknown link "${kind}" (expected ${Object.keys(LINK_KINDS).join(", ")})`;
    if (!isUrl(url)) return `link "${kind}" must be an http(s) URL`;
  }
};

/** Where a project stands. The card and facts panel show the state's own
   label; its colour comes from its group: in progress (blue), live (green),
   inactive (grey). A launching project can name when, in `launch`. */
export const PROJECT_STATUSES = {
  exploring: "progress",
  building: "progress",
  beta: "progress",
  launching: "progress",
  live: "live",
  paused: "inactive",
  archived: "inactive",
} as const;
export type ProjectStatus = keyof typeof PROJECT_STATUSES;
const LAUNCH_RE = /^\d{4}(-(0[1-9]|1[0-2]))?$/;
const launch: Check = (v) =>
  (typeof v === "string" || Number.isInteger(v)) && LAUNCH_RE.test(String(v)) ? undefined : "must be a year or a month, e.g. 2027 or 2027-03";
// A logo file in the entry's folder: SVG, or a small AVIF/WebP/PNG.
const logo: Check = (v) =>
  localFile(v) ?? (/\.(svg|avif|webp|png)$/.test(v as string) ? undefined : "must be an .svg, .avif, .webp or .png file");

/** Fields every entry accepts, whatever its collection. */
const ENTRY_FIELDS: Record<string, Field> = {
  title: { check: text, required: true },
  summary: { check: text, required: true },
  featured: { check: bool },
  draft: { check: bool },
  image: { check: localFile },
  // A folder entry that is its own interactive piece: "custom" renders the
  // body as-is (it brings its own <h1>) with just the breadcrumb above it, and
  // styles/scripts link the entry's own CSS and JS files on its page only.
  layout: { check: oneOf("custom") },
  styles: { check: localFiles(".css") },
  scripts: { check: localFiles(".js") },
};

export interface Collection {
  label: string; // section heading, e.g. "Writing"
  kind: string; // badge on a single entry, e.g. "Project"
  icon: string;
  sort: "date" | "order"; // newest first, or by `order` then title
  fields: Record<string, Field>;
}

export const COLLECTIONS = {
  writing: {
    label: "Writing",
    kind: "Writing",
    icon: ICONS.pen,
    sort: "date",
    fields: {
      ...ENTRY_FIELDS,
      date: { check: date }, // required, unless the piece is `soon`
      updated: { check: date },
      tags: { check: tagList },
      // Announced but not written yet: listed as "Coming soon …" with no link,
      // no page and no feed item. `date` is optional while it's soon.
      soon: { check: bool },
      // A quiet row of the ten value icons between the title block and the text.
      valueIcons: { check: bool },
    },
  },
  projects: {
    label: "Projects",
    kind: "Project",
    icon: ICONS.grid,
    sort: "order",
    fields: {
      ...ENTRY_FIELDS,
      status: { check: oneOf(...Object.keys(PROJECT_STATUSES)), required: true },
      launch: { check: launch }, // status "launching" only: when, e.g. "2027-03"
      logo: { check: logo }, // the product's mark, shown on its card and page
      client: { check: bool }, // built for someone else: labelled "Client work"
      year: { check: year },
      stack: { check: textList },
      links: { check: links },
      order: { check: whole },
    },
  },
  pursuits: {
    label: "Pursuits",
    kind: "Pursuit",
    icon: ICONS.compass,
    sort: "order",
    fields: {
      ...ENTRY_FIELDS,
      since: { check: year },
      order: { check: whole },
    },
  },
} satisfies Record<string, Collection>;
export type Section = keyof typeof COLLECTIONS;

/** Worlds and their sections, in display order. Each world's persona (the hub
   eyebrow and the landing caption), its hub portrait (a face crop of the
   landing half-portrait, pre-cut so the hub never downloads the full-height
   image), its avatar (a 128px square of that crop, for the entry-page
   author line), and `values`: the header link to its values page, for a world
   that has one (content/<world>/values.md). */
export const WORLDS = {
  work: {
    label: "Work",
    persona: "The Machine",
    portrait: "/assets/img/me-professional-hub.avif",
    avatar: "/assets/img/me-professional-avatar.avif",
    sections: ["projects", "writing"],
    values: "Values",
  },
  life: {
    label: "Life",
    persona: "The Man",
    portrait: "/assets/img/me-personal-hub.avif",
    avatar: "/assets/img/me-personal-avatar.avif",
    sections: ["pursuits", "writing"],
  },
} satisfies Record<string, { label: string; persona: string; portrait: string; avatar: string; sections: Section[]; values?: string }>;
export type World = keyof typeof WORLDS;
export const WORLD_KEYS = Object.keys(WORLDS) as World[];

/** content/<world>/index.md — the hub page, plus copy reused across the site. */
export const HUB_FIELDS: Record<string, Field> = {
  title: { check: text, required: true },
  summary: { check: text, required: true }, // hub meta + the landing page descriptor
  creed: { check: text, required: true }, // the hub and the landing (not entry pages)
  feed: { check: text, required: true }, // RSS channel description
};

/** content/<world>/<section>/index.md — optional intro for a section page. */
export const SECTION_FIELDS: Record<string, Field> = {
  title: { check: text, required: true },
  summary: { check: text, required: true },
};

/** One value on a world's values page. `example` (and the `project` it comes from)
   is optional: without it the card shows nothing in its place. */
export interface Value {
  id: ValueId; // picks the icon and the opening animation
  title: string;
  description: string;
  caps?: string; // the word of the title set in capitals on the open card
  taglines: string[];
  egg?: string; // how its card opens, told by the easter egg's "Show more"
  example?: string;
  project?: string; // slug of a published project in the same world
}
const VALUE_FIELDS: Record<keyof Value, Field> = {
  id: { check: oneOf(...VALUE_IDS), required: true },
  title: { check: text, required: true },
  description: { check: text, required: true },
  caps: { check: text },
  taglines: { check: (v) => textList(v) ?? ((v as string[]).length === 3 ? undefined : "must have three lines"), required: true },
  egg: { check: text },
  example: { check: text },
  project: { check: text },
};
const valueList: Check = (v) => {
  if (!Array.isArray(v) || !v.length) return "must be a list of values";
  const problems = v.flatMap((item, i) => {
    if (!item || typeof item !== "object") return [`${i + 1}: must be a map`];
    const own = validate(item, VALUE_FIELDS);
    if (v.findIndex((other) => other?.id === item.id) !== i) own.push("id is used twice");
    if (item.caps != null && !String(item.title).split(" ").includes(item.caps)) own.push("caps must be a word of the title");
    if (item.project != null && item.example == null) own.push("project needs an example");
    return own.map((p) => `${item.id ?? i + 1}: ${p}`);
  });
  return problems.length ? `has problems (${problems.join("; ")})` : undefined;
};

/** content/<world>/values.md: the world's values page (/<world>/values). */
export const VALUES_FIELDS: Record<string, Field> = {
  title: { check: text, required: true },
  summary: { check: text, required: true }, // the page's intro line and meta description
  eggTitle: { check: text }, // the easter egg's popover: shown when both are set
  eggText: { check: text },
  values: { check: valueList, required: true },
};

/** Every problem with a frontmatter block: unknown keys, missing or invalid fields. */
export function validate(fm: Record<string, unknown>, fields: Record<string, Field>): string[] {
  const errors: string[] = [];
  for (const key of Object.keys(fm)) {
    if (!(key in fields)) errors.push(`unknown frontmatter key: ${key}`);
  }
  for (const [key, field] of Object.entries(fields)) {
    // A bare `key:` parses to null; treat it like a missing value.
    const value = fm[key];
    if (value == null) {
      if (field.required) errors.push(`missing required field: ${key}`);
      continue;
    }
    const problem = field.check(value);
    if (problem) errors.push(`${key} ${problem}`);
  }
  return errors;
}
