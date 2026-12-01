---
title: "How I build"
summary: "From idea to release: three actors, one coordinator, and a lot of carrying by hand."
date: 2026-11-30
featured: true
image: card.jpg
layout: custom
styles: ["how-i-build.css"]
scripts: ["how-i-build.js"]
# An interactive infographic: how-i-build.js draws the git graph in #graph
# beside the steps below. The body is one HTML block, so keep it free of blank
# lines (a blank line hands the rest back to Markdown).
---

<div class="hib" id="hib">
<header class="hib-head">
  <h1 class="hib-title" aria-label="How I build">How <span class="t-a" aria-hidden="true">A</span><span class="t-i">I</span> build</h1>
  <p class="intro">From idea to release: three actors, one coordinator, and a lot of carrying by hand. This is the process as it runs today.</p>
  <ul class="filters" aria-label="Highlight part of the process">
    <li><button type="button" data-f="me" aria-pressed="false"><span class="sw c-me"></span>Me</button></li>
    <li><button type="button" data-f="claude" aria-pressed="false"><span class="sw c-claude"></span>Claude</button></li>
    <li><button type="button" data-f="codex" aria-pressed="false"><span class="sw c-codex"></span>OpenAI Codex</button></li>
    <li><button type="button" data-f="hand" aria-pressed="false"><span class="sw ln dash c-me"></span>Carried by hand</button></li>
    <li><button type="button" data-f="brief" aria-pressed="false"><span class="sw ln c-claude"></span>Briefed by the coordinator</button></li>
    <li class="legend-note"><span class="sw sq c-claude"></span>Deployment overview</li>
  </ul>
  <p class="hint">Scroll to draw the graph, or press Play. Hover a step to trace it.</p>
</header>
<div class="hud" id="hud">
  <div class="hud-in">
    <span class="hud-title" aria-hidden="true">How <span class="t-a">A</span><span class="t-i">I</span> build</span>
    <span class="hud-step"><b id="hudNum">01</b> / 16<span id="hudTitle">Idea</span></span>
    <span>By hand <b id="hudHand">0</b> / 7</span>
    <span>Briefed <b id="hudAuto">0</b> / 6</span>
    <button type="button" id="play">Play</button>
  </div>
  <div class="hud-bar"><i id="barFill"></i></div>
</div>
<div class="stage" id="stage">
<svg id="graph" aria-hidden="true" focusable="false"></svg>
<ol class="steps">
<li class="step a-me" data-s="0" tabindex="0"><div class="step-head"><span class="num">01</span><h2>Idea</h2><span class="chips"><span class="chip p-me">Me</span></span></div><p>Every product starts with one.</p></li>
<li class="step a-me a-claude" data-s="1" tabindex="0"><div class="step-head"><span class="num">02</span><h2>Pitch</h2><span class="chips"><span class="chip p-me">Me</span><span class="chip p-claude">Claude</span></span></div><p>I pitch the idea to Claude. Research, questions and pushback until it holds up.</p></li>
<li class="step a-me h-hand" data-s="2" tabindex="0"><div class="step-head"><span class="num">03</span><h2>Project</h2><span class="chips"><span class="chip p-me">Me</span><span class="chip p-hand">By hand</span></span></div><p>A Claude Code Project is created: one coordinator, one thread per stage.</p><ul class="kit" aria-label="On hand when the project is created"><li class="kit-label">On hand</li><li>GitHub repo link</li><li>Pitch briefing doc and/or prompt</li><li>Creative assets (optional)</li></ul></li>
<li class="step a-claude h-brief" data-s="3" tabindex="0"><div class="step-head"><span class="num">04</span><h2>Interview</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-auto">Briefed</span></span></div><p>The idea is interrogated in its own thread.</p></li>
<li class="step a-claude h-brief" data-s="4" tabindex="0"><div class="step-head"><span class="num">05</span><h2>Requirements</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-auto">Briefed</span></span></div><p>The feature list and the roadmap.</p></li>
<li class="step a-claude h-hand" data-s="5" tabindex="0"><div class="step-head"><span class="num">06</span><h2>Design</h2><span class="chips"><span class="chip p-claude">Claude Design</span><span class="chip p-hand">By hand</span></span></div><p>I break out to Claude Design for a design system and style guide, then carry both back in.</p></li>
<li class="step a-claude h-hand" data-s="6" tabindex="0"><div class="step-head"><span class="num">07</span><h2>Deployment overview</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-hand">By hand</span></span></div><p>A separate Claude session, outside every project, maintains the Production Deployment Architecture Overview.</p></li>
<li class="step a-claude h-brief" data-s="7" tabindex="0"><div class="step-head"><span class="num">08</span><h2>Architecture</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-auto">Briefed</span></span></div><p>Stack, structure and hosting (Cloudflare, local or VPS), discussed against the overview.</p></li>
<li class="step a-claude h-brief" data-s="8" tabindex="0"><div class="step-head"><span class="num">09</span><h2>Implementation</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-auto">Briefed</span></span></div><p>The coordinator briefs the threads. Work lands as pull requests.</p></li>
<li class="step a-me h-hand" data-s="9" tabindex="0"><div class="step-head"><span class="num">10</span><h2>Merge</h2><span class="chips"><span class="chip p-me">Me</span><span class="chip p-hand">By hand</span></span></div><p>I merge every pull request myself. Almost always blind.</p></li>
<li class="step a-codex h-hand" data-s="10" tabindex="0"><div class="step-head"><span class="num">11</span><h2>Audit</h2><span class="chips"><span class="chip p-codex">Codex</span><span class="chip p-hand">By hand</span></span></div><p>Outsourced to OpenAI Codex: detailed code review, security audit, data privacy audit.</p></li>
<li class="step a-me h-hand" data-s="11" tabindex="0"><div class="step-head"><span class="num">12</span><h2>Reports</h2><span class="chips"><span class="chip p-me">Me</span><span class="chip p-hand">By hand</span></span></div><p>Each audit returns a detailed report (MD, HTML or PDF). I hand them to the coordinator.</p></li>
<li class="step a-claude h-brief" data-s="12" tabindex="0"><div class="step-head"><span class="num">13</span><h2>Fixes</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-auto">Briefed</span></span></div><p>The coordinator turns the findings into briefs for the threads.</p></li>
<li class="step a-claude h-brief" data-s="13" tabindex="0"><div class="step-head"><span class="num">14</span><h2>Docs and landing page</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-auto">Briefed</span></span></div><p>Two more threads: product docs for users and builders, and the landing page, most often on GitHub Pages.</p></li>
<li class="step a-me" data-s="14" tabindex="0"><div class="step-head"><span class="num">15</span><h2>Release</h2><span class="chips"><span class="chip p-me">Me</span></span></div><p>The product ships.</p></li>
<li class="step a-claude h-hand" data-s="15" tabindex="0"><div class="step-head"><span class="num">16</span><h2>Document</h2><span class="chips"><span class="chip p-claude">Claude</span><span class="chip p-hand">By hand</span></span></div><p>After every release the overview is updated: the new product, then each later release’s architecture and hosting.</p></li>
</ol>
</div>
<div class="close"><p>Every dashed line is a handoff I still carry by hand. Those are the first candidates for automation.</p><p class="version">v1 · November 2026</p></div>
</div>
