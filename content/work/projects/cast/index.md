---
image: "card.webp"
title: "Cast"
summary: "A tiny, dependency-free JavaScript library for deterministic SVG avatars: the same seed always renders the same face, with no network."
image: "screenshot.jpg"
status: "live"
year: 2026
stack: ["JavaScript", "SVG", "Web Components"]
links:
  repo: "https://github.com/go4cas/cast"
  site: "https://go4cas.github.io/cast/"
logo: "logo.svg"
order: 6
---

## The idea

Apps need a picture for every user before anyone uploads one. Cast turns a
stable seed, like an email address, into a repeatable face, initials or
geometric shape, in the spirit of [DiceBear](https://www.dicebear.com/), but
offline-first and with no dependencies.

## What I built

- **Deterministic.** The same seed and options always generate the same SVG.
- **Persistable.** `avatarHash()` gives a compact lookup key, and
  `encodeAvatar()` stores the exact resolved avatar.
- **Inclusive traits.** Skin tone, face shape, hair, eyes, facial hair,
  headwear, accessories and more, chosen or generated.
- **Framework-free.** Plain HTML, CSS and JavaScript, plus a `<cast-avatar>`
  custom element.

## Use it

Install it with `npm install cast-avatar`, or import it straight from a CDN.
It ships as ES module source with no build step and TypeScript declarations
for every option. The [live demo](https://go4cas.github.io/cast/) tries every
style and trait in the browser.
