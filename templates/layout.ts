// Shared document shell: <head> (meta/OG/fonts/tokens), site header and footer.

import { ICONS } from "../lib/icons.ts";
import { COLLECTIONS, WORLDS, WORLD_KEYS, type Section, type World } from "../lib/schema.ts";
import { esc, SITE_NAME, SITE_URL, SOCIALS } from "../lib/site.ts";
import { PIXELATE_JS } from "../lib/pixelate.ts";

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

/** The link to a world's values page, after its sections. */
const valuesLink = (world: World, route: string) => {
  const w = WORLDS[world];
  const href = `/${world}/values`;
  return "values" in w ? `\n          <a class="nav-link" href="${href}"${current(href, route)}>${w.values}</a>` : "";
};

/** Site header: wordmark, the world's section links, and the Work | Life switch.
   Outside a world (landing, 404) there are no section links and no world is active. */
function siteHeader(world: World | undefined, route: string): string {
  const sections = world
    ? (WORLDS[world].sections as Section[])
        .map((s) => {
          const href = `/${world}/${s}`;
          return `\n          <a class="nav-link" href="${href}"${current(href, route)}>${COLLECTIONS[s].label}</a>`;
        })
        .join("") + valuesLink(world, route)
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

const FAVICON_SIZES = [16, 32, 48, 192];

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
  fuseTarget?: boolean; // pixelates in after a pixelate-out (the hubs, the road, project pages)
  pixelOut?: boolean; // links marked data-px pixelate the page out before they go
}

/** The landing's fuse pixelates the home page out and sets a sessionStorage flag;
   a hub that finds the flag starts hidden and pixelates back in through the same
   mosaics, shrinking (lib/pixelate.ts). Inlined on fuseTarget pages only: the head part
   hides the page before first paint, the body part runs the steps. Reduced motion
   never sets the flag. A CSS safety net shows the page after 2s should the script
   not finish. */
const FUSE_TRANSITION_HEAD = `
    <style>
      html.px-in body { opacity: 0; animation: go4-px-safety 0s 2s forwards; }
      @keyframes go4-px-safety { to { opacity: 1; filter: none; } }
    </style>
    <script>
      try {
        if (sessionStorage.getItem("go4-px") && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("px-in");
        sessionStorage.removeItem("go4-px");
      } catch (e) {}
    </script>`;

/** The body half: pixelate in (fuseTarget), and pixelate out for links marked
   data-px (pixelOut), setting the same flag so the next page pixelates back in.
   Modified clicks, reduced motion and no-JS all just follow the link. */
const transitionBody = (pxIn: boolean, pxOut: boolean) => `
    <script>
      ;(function () {
        var root = document.documentElement
        var body = document.body
        var STEP_MS = 50
      ${PIXELATE_JS}${pxIn ? `
        if (root.classList.contains('px-in')) {
          // Pixelate-in: the landing's steps in reverse, down to near-sharp.
          var pixelsIn = go4Pixelate([48, 32, 24, 16, 12, 8, 6, 4, 2])
          var finishIn = function () {
            body.style.filter = ''
            body.style.opacity = ''
            root.classList.remove('px-in')
            pixelsIn.remove()
          }
          pixelsIn.ready.then(function () {
            pixelsIn.run(body, STEP_MS, function (i) {
              if (i === 0) body.style.opacity = '1'
            }, finishIn)
          })
          // A page restored from the back/forward cache mid-run shows as finished.
          addEventListener('pageshow', function (e) {
            if (e.persisted) finishIn()
          })
        }` : ""}${pxOut ? `
        // Pixelate-out: the landing's steps, blocks growing, then a fade.
        var OUT_STEPS = [4, 6, 8, 12, 16, 24, 32, 48]
        var leaving = false
        document.addEventListener('click', function (e) {
          var a = e.target.closest && e.target.closest('a[data-px]')
          if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
          e.preventDefault()
          if (leaving) return
          leaving = true
          var href = a.href
          var pixelsOut = go4Pixelate(OUT_STEPS)
          pixelsOut.ready.then(function () {
            body.style.transition = 'opacity 0.1s linear'
            pixelsOut.run(body, STEP_MS, function (i) {
              if (i === OUT_STEPS.length - 2) body.style.opacity = '0'
            }, function () {
              try {
                sessionStorage.setItem('go4-px', '1')
              } catch (err) {}
              location.href = href
            })
          })
        })
        // Back to this page: show it whole again.
        addEventListener('pageshow', function () {
          leaving = false
          body.style.filter = ''
          body.style.opacity = ''
          body.style.transition = ''
        })` : ""}
      })()
    </script>`;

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
    <meta name="theme-color" content="#030304" />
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
    <link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />

    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Audiowide&family=Space+Grotesk:wght@300;400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />

    <link rel="stylesheet" href="/assets/css/tokens.css" />
    <link rel="stylesheet" href="/assets/css/site.css" />${(p.styles ?? []).map((href) => `
    <link rel="stylesheet" href="${esc(href)}" />`).join("")}${(p.scripts ?? []).map((src) => `
    <script src="${esc(src)}" defer></script>`).join("")}${p.fuseTarget ? FUSE_TRANSITION_HEAD : ""}
  </head>
  <body${p.world ? ` class="world-${p.world}"` : ""}>
${siteHeader(p.world, p.route)}
    <main class="page${p.wide ? " page--wide" : ""}">
${p.main}
    </main>
${siteFooter()}${p.fuseTarget || p.pixelOut ? transitionBody(!!p.fuseTarget, !!p.pixelOut) : ""}
  </body>
</html>
`;
}
