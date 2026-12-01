// Site-wide constants and tiny helpers shared by templates and feeds.

import { ICONS } from "./icons.ts";

export const SITE_URL = "https://go4cas.com";
export const SITE_NAME = "go4cas";

/** Where "Reply by email" (entry pages) and the Email social link go. */
export const EMAIL = "hello@go4cas.com";

/** One-line bio: the landing's intro line and the entry-page author line.
   Wording from the Nov 2026 design handoff, pending Cas's confirmation. */
export const BIO = "Solo builder of developer tools and AI agent infrastructure. Cape Town.";

/** "Launching in 2027" teaser on the Work hub, under the hero. Set to null to
   remove it. Logo: assets/img/ironstack-*.avif (360/560/880w, transparent) with
   a WebP fallback; regenerate them from the master if the logo changes. */
export const IRON_STACK: { name: string; label: string; text: string } | null = {
  name: "Iron Stack",
  label: "Launching in 2027",
  text: "My own software organization, and the future home of the products I'm building.",
};

/** Social links, used by the landing page and every content page footer.
   `label` is the visible text in the footer; `name` labels the landing's icon links. */
export const SOCIALS: Array<{ icon: keyof typeof ICONS; href: string; label: string; name: string }> = [
  { icon: "github", href: "https://github.com/go4cas", label: "GitHub", name: "GitHub — go4cas" },
  { icon: "x", href: "https://x.com/go4cas", label: "X", name: "X — @go4cas" },
  { icon: "instagram", href: "https://instagram.com/go4cas", label: "Instagram", name: "Instagram — @go4cas" },
  { icon: "email", href: `mailto:${EMAIL}`, label: "Email", name: `Email — ${EMAIL}` },
];

/** Escape text for safe interpolation into HTML/XML text nodes and attributes. */
export function esc(value: unknown): string {
  const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, (c) => map[c]);
}

/** Format YYYY-MM-DD as e.g. "22 Jun 2026" (UTC, locale-stable). */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}
