---
image: "card.webp"
title: "Audition"
summary: "A self-hosted app that puts AI models, agents and apps through the same task, judges them blind, and crowns a champion for each role in a workflow."
image: "screenshot.jpg"
status: "building"
year: 2026
stack: ["Bun", "Vaultbase", "Arrow.js", "Quiver"]
links:
  repo: "https://github.com/go4cas/audition"
  site: "https://go4cas.github.io/audition/"
logo: "logo.svg"
order: 1
---

## The problem

Every step in an AI workflow can be handled by a different contender: a model,
an agent harness or an app, each with its own settings. Picking one on gut
feel, or on someone else's benchmark, says little about how it does on your
own tasks.

## What I built

Audition sets up workspaces of roles and tasks, runs the same task through
several contenders, and judges the outputs blind, with a star rubric or by
comparing two at a time, by hand or with an AI judge. The leaderboard keeps
the full history of each role's champion.

- **Champions go on trial.** A new champion is used for real for a few days,
  then kept, rolled back with a note on why, or run again with new settings.
- **More judges.** A guest link lets anyone rate outputs blind, without an
  account, and you decide whether their votes count.
- **A sharper brief.** An optional Composer rewrites a task into a better
  prompt first, so every contender gets the best version of it.

## Under the hood

It calls Anthropic and OpenAI-compatible models directly, image models
included, plus image models on Replicate; anything else works by copy and
paste. It runs on a pinned, checksum-verified [Vaultbase](https://github.com/vaultbase-sh/vaultbase),
and provider keys are stored encrypted, never read from the environment.
