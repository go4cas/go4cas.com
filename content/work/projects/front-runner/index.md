---
image: "card.webp"
title: "Front Runner"
summary: "Bar chart races from a CSV or JSON file. One HTML file, zero runtime dependencies, and it runs entirely in your browser."
image: "screenshot.jpg"
status: "live"
year: 2026
stack: ["JavaScript", "SVG", "Bun"]
links:
  repo: "https://github.com/go4cas/frontrunner"
  site: "https://centered-tangle-v266.here.now/"
logo: "logo.svg"
order: 5
---

## The idea

Drop in a dataset, check the column mapping, and watch the race. Nothing you
load ever leaves your machine: there is no server, and the whole product is a
single HTML file that works hosted or straight from disk.

## What I built

- **Any reasonable data.** CSV or JSON, long or wide format. It detects which,
  and guesses the time, entity and value columns.
- **Storytelling.** Timed captions that can pause the race, a follow mode that
  spotlights one entity, a sparkline and a median or mean reference bar.
- **Layouts, themes and templates.** Place the title, clock, legend and
  captions in any corner, restyle everything, and save your own looks.
- **Share as a link.** The project compresses into the URL itself, so a
  typical race travels in a couple of kilobytes.
- **Export.** A standalone `.race.html` that auto-plays anywhere, or a WebM
  video in landscape or 9:16 portrait.

## Under the hood

A pure engine precomputes ranks and interpolates frames, and an SVG painter
recycles nodes so each frame only updates attributes. Bun runs the dev server,
the tests and the build.
