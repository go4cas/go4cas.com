---
image: "card.webp"
title: "Lock-In"
summary: "An open-source pub quiz app: teams answer on their phones, the quiz plays on the pub's screen, and the host runs the night from one console."
image: "screenshot.jpg"
status: "launching"
year: 2026
stack: ["Bun", "TypeScript", "Arrow.js"]
links:
  repo: "https://github.com/go4cas/lockin"
  site: "https://go4cas.github.io/lockin/"
logo: "logo.svg"
order: 2
featured: true
---

## The problem

A pub quiz night juggles answer sheets, a microphone, a laptop and a lot of
arithmetic. Lock-In moves it onto the phones teams already carry, without an
app store in the way.

## What I built

- **Teams play on their phones.** Scan the QR code, join with the room code,
  and play in the browser (it installs as a PWA).
- **The quiz runs on the big screen.** Questions, timers, reveals and the
  leaderboard play on the pub's display.
- **The host stays in control.** One console to build quizzes, run the night,
  mark answers, settle disputes and run tie breakers.
- **Answers lock for real.** The server enforces the lock, so there are no
  take-backs.
- **Venue branding.** Each pub sets its own name, logo, colour, countdown style
  and TV picture from a settings screen.

## Under the hood

Bun and TypeScript on the server, vendored [ArrowJS](https://www.arrow-js.com/)
and plain CSS in the browser, no runtime dependencies, shipped as a single
binary. It is free software under the AGPL-3.0, so any pub can run it.
