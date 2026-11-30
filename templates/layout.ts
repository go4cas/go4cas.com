// Shared document shell: <head> (meta/OG/fonts/tokens), site header and footer.

import { ICONS } from "../lib/icons.ts";
import { COLLECTIONS, WORLDS, WORLD_KEYS, type Section, type World } from "../lib/schema.ts";
import { esc, SITE_NAME, SITE_URL, SOCIALS } from "../lib/site.ts";

/** Opens off-site links in a new tab. */
const external = (href: string) => (href.startsWith("http") ? ' target="_blank" rel="noopener"' : "");

/** The landing page's social icon links, indented for the surrounding markup. */
export function socialLinks(indent: string): string {
  return SOCIALS.map(
    ({ icon, href, name }) => `${indent}<a class="social" href="${href}"${external(href)} aria-label="${name}">${ICONS[icon]}</a>`,
  ).join("\n");
}

/** aria-current for a link: "page" when it is this page, "true" when this page sits under it. */
const current = (href: string, route: string) =>
  route === href ? ' aria-current="page"' : route.startsWith(`${href}/`) ? ' aria-current="true"' : "";

/** Site header: wordmark, the world's section links, and the Work | Life switch.
   Outside a world (landing, 404) there are no section links and no world is active. */
function siteHeader(world: World | undefined, route: string): string {
  const sections = world
    ? (WORLDS[world].sections as Section[])
        .map((s) => {
          const href = `/${world}/${s}`;
          return `\n          <a class="nav-link" href="${href}"${current(href, route)}>${COLLECTIONS[s].label}</a>`;
        })
        .join("")
    : "";
  const worlds = WORLD_KEYS.map(
    (w) => `\n            <a class="switch__opt switch__opt--${w}" href="/${w}"${current(`/${w}`, route)}>${WORLDS[w].label}</a>`,
  ).join("");
  return `    <header class="site-head">
      <div class="bar">
        <a class="wordmark" href="/" aria-label="go4cas, home"><span class="wordmark__go">go</span><span class="wordmark__4">4</span><span class="wordmark__cas">cas</span></a>
        <nav class="site-nav" aria-label="Site">${sections}
          <div class="switch" role="group" aria-label="World">${worlds}
          </div>
        </nav>
      </div>
    </header>`;
}

/** Site footer: copyright on the left, socials (brand icon + label) on the right. */
function siteFooter(): string {
  const links = SOCIALS.map(({ icon, href, label }) => `\n          <a class="foot-link" href="${href}"${external(href)}>${ICONS[icon]}${label}</a>`).join("");
  return `    <footer class="site-foot">
      <div class="bar">
        <p class="foot-note">© go4cas — one human, two worlds.</p>
        <nav class="foot-links" aria-label="Social links">${links}
        </nav>
      </div>
    </footer>`;
}

const FAVICON_SIZES = [16, 32, 48, 192, 512];

export interface PageParams {
  world?: World; // sets --accent (via body class), og:image, header section links + active world
  title: string; // rendered as "<title> — go4cas"
  description: string;
  route: string; // leading slash, no trailing slash
  main: string; // inner HTML for <main>
  article?: boolean; // og:type article instead of website
  image?: string; // root-relative social image of the page's own (default: its world's card)
  wide?: boolean; // content spans the full 1100px rail, like the header and footer
  styles?: string[]; // extra stylesheets for this page only (after site.css)
  scripts?: string[]; // extra scripts for this page only (deferred)
  fuseTarget?: boolean; // opts in to the landing's cross-document fade (the hubs)
}

/** Cross-document view transition the landing's fuse gesture crossfades into.
   Both pages must opt in, so it is inlined on the landing and the hubs only. */
const FUSE_TRANSITION = `
    <style>
      @media (prefers-reduced-motion: no-preference) {
        @view-transition { navigation: auto; }
        ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 0.6s; }
      }
    </style>`;

export function layout(p: PageParams): string {
  const title = esc(`${p.title} — ${SITE_NAME}`);
  const description = esc(p.description);
  const url = esc(SITE_URL + p.route);
  // Pre-generated 1200×630 JPG cards (scripts/make-og-cards.sh): JPG so
  // scrapers that don't decode AVIF still show a preview.
  const image = SITE_URL + (p.image ?? `/assets/img/og-${p.world ?? "home"}.jpg`);
  const imageSize = p.image ? "" : `
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />`;
  const favicons = FAVICON_SIZES.map(
    (s) => `    <link rel="icon" type="image/png" sizes="${s}x${s}" href="/assets/favicon/favicon-${s}.png" />`,
  ).join("\n");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="theme-color" content="#08080a" />
    <link rel="canonical" href="${url}" />

    <meta property="og:type" content="${p.article ? "article" : "website"}" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${esc(image)}" />${imageSize}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${esc(image)}" />

    <link rel="icon" href="/assets/favicon/favicon.ico" sizes="32x32" />
${favicons}
    <link rel="apple-touch-icon" sizes="180x180" href="/assets/favicon/favicon-180.png" />
    <link rel="manifest" href="/site.webmanifest" />

    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Audiowide&family=Space+Grotesk:wght@300;400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />

    <link rel="stylesheet" href="/assets/css/tokens.css" />
    <link rel="stylesheet" href="/assets/css/site.css" />${(p.styles ?? []).map((href) => `
    <link rel="stylesheet" href="${esc(href)}" />`).join("")}${(p.scripts ?? []).map((src) => `
    <script src="${esc(src)}" defer></script>`).join("")}${p.fuseTarget ? FUSE_TRANSITION : ""}
  </head>
  <body${p.world ? ` class="world-${p.world}"` : ""}>
${siteHeader(p.world, p.route)}
    <main class="page${p.wide ? " page--wide" : ""}">
${p.main}
    </main>
${siteFooter()}
  </body>
</html>
`;
}
