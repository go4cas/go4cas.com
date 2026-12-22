---
image: "card.webp"
title: "Theatre of Deals"
summary: "Every first-team player Manchester United have bought, sold or loaned since Alex Ferguson took charge in 1986, on one interactive page."
status: "live"
year: 2026
stack: ["JavaScript", "SVG", "Python", "Cloudflare Workers"]
links:
  repo: "https://github.com/go4cas/theatreofdeals"
  site: "https://theatreofdeals.com/"
logo: "logo.svg"
order: 4
---

## The idea

Transfer talk runs on half-remembered fees. Theatre of Deals puts more than
800 moves in one place, from November 1986 to now, so you can see who spent
what, what came back in, and which trophies followed.

## What I built

- **Window by window.** Every fee is a block on one chart: money out stacks
  above the line, money in hangs below it, and a strip underneath shows who
  was in charge.
- **Pick a manager.** One tap narrows the totals, the trophy cabinet, the
  chart and the ledger to that manager's years.
- **Fergie vs the rest.** One manager against everyone since, as totals or per
  year in charge.
- **The ledger.** Every move, searchable by player or club, sortable, and
  linked to its source.
- **Honest numbers.** Clubs rarely publish fees, so these are reported figures,
  and each deal is marked confirmed, matched, unconfirmed or disputed.

## Under the hood

The page is a single HTML file in plain JavaScript and SVG, with no framework
and no build step. The moves live in a CSV file, and a small Python script
checks them before writing the data the page reads. Cloudflare Workers serves
it as static files.

It is an independent fan project, not affiliated with Manchester United
Football Club.
