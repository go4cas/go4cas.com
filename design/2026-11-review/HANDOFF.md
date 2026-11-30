# go4cas.com design refresh: handoff brief

Source: design review canvas "go4cas.com design review" (Nov 2026).
Baseline: `main` @ 823c5ae.

## How to use this folder

- `mockups/*.html` are the approved mockups, exported from the design canvas. They are
  design-tool markup (`<x-dc>`, inline styles, a `support.js` runtime that is not
  included), so they won't render on their own. Use them as the **visual and structural
  reference**: spacing, sizes, colours, copy and hierarchy are all in the inline styles.
  Do not ship them or copy their markup wholesale. Rebuild in the existing templates and
  `site.css`.
- Image paths in the mockups have been pointed at existing repo assets. `og-home.jpg`
  stands in for a real project screenshot.
- Anything in `[BRACKETS]` is a placeholder Cas fills in. Never invent that content.

| Mockup | What it shows |
| --- | --- |
| `landing-mobile.html` | Landing at 390px wide |
| `work-hub.html` | /work hub |
| `life-hub.html` | /life hub (mirror of Work) |
| `cards.html` | The three card types: project, writing row, pursuit |
| `article-writing.html` | A writing entry page |
| `project-page.html` | A project entry page |

## Constraints (unchanged)

- Zero runtime dependencies, no framework. Static output from the Bun build.
- Keep `lib/schema.ts` as the single source of truth. A new frontmatter field means a
  schema change, and the build must still fail loudly on bad content.
- Keep `prefers-reduced-motion` handling, focus styles and no-JS behaviour on the landing.
- Space Grotesk / Space Mono / Audiowide stay. Work accent = `--eyebrow-cool`, Life accent
  = `--eyebrow-warm`, brand red = `--brand-red`.

## Work units, in order

### 1. Tokens and type (`assets/css/tokens.css`, `site.css`)
- Collapse near-duplicate tokens: `--text-hi/-2/-3` into one or two;
  `--text-low/-2/-3/-4` into two.
- Contrast floor for small text is `#84848d` (5.4:1 on `--bg-base`). `--text-low-3`
  (#6f6f78, 4.0:1) and `--text-low-4` (#6b6b73, 3.8:1) currently fail where they're used:
  wordmark `.com`, `.foot-note`, landing `.site-label`, lockup `4`.
- Add status tokens: active = `oklch(0.82 0.12 150)`, shipped = `oklch(0.8 0.08 235)`,
  archived = `#84848d`.
- Use mono only for meta (dates, stack, eyebrows) and the Work creed. Buttons, nav and
  links go to Space Grotesk.

### 2. Shell (`templates/layout.ts`, `site.css`)
- Drop the `app-shell` fixed-footer mode: the footer scrolls with the page. The header
  can stay sticky.
- New header: wordmark, the world's section links (current one underlined in the world
  accent), and a **Work | Life segmented switch** (`aria-current` on the active world).
  On the landing and 404 pages, no world is active.
- Footer: copyright on the left, socials as text links on the right, with ≥44px tap
  targets.

### 3. Landing (`templates/landing.html`) (see `landing-mobile.html`)
- Replace the `GO4CAS.COM` site label with a one-line bio:
  "Solo builder of developer tools and AI agent infrastructure. Cape Town." (Cas to
  confirm the wording.)
- **≤700px:** the captions are hidden today, so nothing says Work/Life. Add two labelled
  buttons under the tagline: "WORK → The Machine" (cool accent) and "← LIFE The Man"
  (warm accent), on a dark scrim panel. Keep the portraits as tap targets as well.
- Lighten the lockup `4` to pass contrast.

### 4. Hubs (`templates/pages.ts` → `hub()`) (see `work-hub.html`, `life-hub.html`)
- Hero: the world's portrait in a narrow column (max ~360px) aligned to the content
  edge. Work puts it on the **right**, Life on the **left** (they face each other).
  Framed on the face, with gradient fades into `--bg-base` on all sides: no hard edges,
  no border. Text sits on the opposite side.
- Eyebrow: short red rule plus "THE MACHINE" / "THE MAN" in the world accent.
- Creed: Work = mono with a `>` prompt. Life = italic Space Grotesk with a leading "—".
- Remove the section-link pills from the hero (they move to the header in unit 2).
- Featured: no "Featured" flag on cards. Never repeat a featured entry in Recent writing.
- Recent writing uses list rows (unit 5). Hide the section when it would be empty.
- **Remove the "other world" cross-link** from hubs. The header switch replaces it.
- With fewer than 3 items, render full-width rows rather than a half-empty grid.

### 5. Cards (`card()` in `pages.ts`) (see `cards.html`)
- Split `card()` by section:
  - **Project card:** `image` on top (render the field the schema already has), then the
    status pill with a dot in the status colour, year, title, summary, stack in mono, and
    labelled link buttons ("Source ↗", "Live ↗", "Docs ↗") instead of icon-only links.
  - **Writing row:** a three-column grid of date, then title + summary, then reading
    time. The hover state is a soft fill plus "→" after the title. Stack on mobile.
  - **Pursuit card:** image-led, 360px tall, with the title, summary and "SINCE {since}"
    over a bottom gradient. Life accent border.
- Show the type badge only in mixed lists (Featured). Section list pages omit it.
- Remove tags from cards.
- Add reading time to writing entries, computed at build time (words / 220, rounded up,
  minimum 1).

### 6. Entry pages (`article()` in `pages.ts`) (see `article-writing.html`, `project-page.html`)
- Header: a **breadcrumb** (World / Section) replaces both the back link and the eyebrow.
  Then the title (56px), the summary (22px, muted), and one meta line
  (`date · N min read`, plus "Updated" if set).
- Optional hero image when `image` is set.
- Prose: 18px / 1.75, max ~680px. Style blockquote as a pull quote (Work = mono in the
  cool accent, Life = italic Grotesk in the warm accent), `figure`/`figcaption`, and
  inline code.
- Ending, in order:
  - tags as plain text ("Filed under a, b")
  - an author line: the world's portrait as a 64px circle, "Cas", the bio line and a
    "Reply by email" button
  - "Keep reading": the older entry in the same world/section, plus the latest entry
    from the other world.
- Remove the creed sign-off and the duplicate bottom back link from entries. The creed
  stays on the landing page and the hubs only.
- **Project pages:**
  - Screenshot hero.
  - A two-column layout: prose plus a sticky **facts panel** (`dl` of Status, Year,
    Stack, Role) with "View source ↗" and "Visit site ↗" buttons. It stacks above the
    prose on mobile.
  - Number the H2s with a CSS counter (`01`, `02` … in mono, cool accent).
  - End with "More projects".
  - Suggested content structure: Problem → What I built → Outcome → What's next. This
    is a content convention, not enforced by the schema.
- Schema additions: `role` (optional, projects), and a `docs` link kind in `LINK_KINDS` (only `repo` and `site` exist today).

### 7. Content (Cas, not the agent)
- Add projects (e.g. Quiver, openGym) with status, year, stack, links and a screenshot.
- Add photos for pursuits.
- Fill in the [BRACKETS] in the mockups' copy.

## Done when
- `bun run build` passes with no schema errors. No new runtime dependencies.
- Checked at 390px, 768px and 1440px: nothing clipped, nav wraps, tap targets ≥44px.
- All text ≥4.5:1 contrast (3:1 for 24px and up).
- The landing still animates as before on desktop, respects reduced motion, and works
  without JS.
- The Work and Life hubs mirror each other, and no entry appears twice on a hub.
