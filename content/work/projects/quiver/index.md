---
image: "card.webp"
title: "Quiver"
summary: "A drop-in router, context and meta layer for Arrow.js, with composables, copy-in UI recipes and a starter app that puts them together."
image: "screenshot.jpg"
status: "live"
year: 2026
stack: ["JavaScript", "Arrow.js", "Vite", "Bun"]
links:
  repo: "https://github.com/go4cas/quiver"
  site: "https://go4cas.github.io/quiver/"
  docs: "https://go4cas.github.io/quiver/guide/getting-started.html"
logo: "logo.svg"
order: 4
---

## The problem

[Arrow.js](https://arrow-js.com) is a tiny reactive UI library, but an app
needs more than reactivity: routes, layouts, guards, shared context and page
metadata. Quiver adds those without turning Arrow into a framework.

## What I built

- **`@go4cas/quiver`.** Routing on the Navigation API with layouts, guards,
  base paths, `provide`/`inject` and `useMeta`. Folder conventions (`pages/`,
  `layouts/`, `middleware/`) are read into one module by a Vite plugin, a
  `Bun.build` plugin or the CLI. One peer dependency, no CSS.
- **`arrow-use`.** `useFetch`, `useStorage`, `useMediaQuery` and
  `useEventListener` for any Arrow app.
- **Recipes.** Theme tokens, toasts, a theme switcher, layouts and forms,
  copied into your app and then yours.
- **The starter.** A full app with five themes, Vitest, Playwright and
  screenshot tests: `bunx degit go4cas/quiver/starter my-app`.

## Built for AI tooling too

The package ships an `AGENTS.md` and `llms.txt`, and a Claude Code plugin adds
`/add-page`, `/add-component` and other commands that install recipes or
scaffold code. Quiver also runs the front ends of
[Market Jury](/work/projects/market-jury) and [Audition](/work/projects/audition).
