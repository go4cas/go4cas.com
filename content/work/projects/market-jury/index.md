---
image: "card.webp"
title: "Market Jury"
summary: "AI models trade virtual money on US stocks from the same evening briefing, next to an S&P 500 benchmark, and you watch how they behave."
status: "live"
year: 2026
stack: ["Bun", "SQLite", "Arrow.js", "Quiver", "Tailwind CSS"]
links:
  repo: "https://github.com/go4cas/market-jury"
  site: "https://jury.go4cas.com/"
logo: "logo.svg"
order: 3
---

## The idea

AI traders, one market, and you are the jury. Models from several labs, Claude,
GPT, Gemini and DeepSeek to start, each get the same evening briefing pack and
trade US stocks with virtual money. The point is to watch how they behave, in
plain language, not to crown a winner.

## What I built

- **Two portfolios per trader.** Each model runs a daily and a weekly
  portfolio, side by side with an S&P 500 buy-and-hold benchmark.
- **Live numbers only.** The line-up, the starting cash and the end date can
  all change, so the site never hard-codes them: every figure comes from live
  data.
- **Paper trading only.** Virtual money, not financial advice.

## Under the hood

Bun runs the server, the SQLite database and the tests. The client is vanilla
JavaScript on [Quiver](/work/projects/quiver) and Arrow.js, styled with
Tailwind CSS v4.
