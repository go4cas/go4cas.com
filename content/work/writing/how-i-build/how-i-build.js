// How I build: draws the git graph beside the steps and inks it in as the page
// scrolls. Play scrolls the page at a steady pace, so scrolling and autoplay
// share one timeline. No dependencies. Markup: index.md; styles: how-i-build.css.
(function () {
  var root = document.getElementById('hib'), stage = document.getElementById('stage'), svg = document.getElementById('graph');
  if (!root || !stage || !svg) return;
  var siteHead = document.querySelector('.site-head');
  var steps = Array.prototype.slice.call(stage.querySelectorAll('.step'));
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var segs = [], nodes = [], ys = [], T = 0, Tmax = 0, head = null, lastW = -1;
  var hudNum = document.getElementById('hudNum'), hudTitle = document.getElementById('hudTitle');
  var hudHand = document.getElementById('hudHand'), hudAuto = document.getElementById('hudAuto');
  var barFill = document.getElementById('barFill'), playBtn = document.getElementById('play');

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  }

  function build() {
    var narrow = stage.clientWidth < 620;
    var L = narrow ? { rail: 10, main: 32, A: 58, B: 82, C: 106, G: 124, r: 7, o: 38 }
                   : { rail: 24, main: 84, A: 148, B: 204, C: 260, G: 300, r: 10, o: 44 };
    stage.style.setProperty('--g', L.G + 'px');
    ys = steps.map(function (li) { return li.offsetTop + 26; });
    var H = stage.offsetHeight;
    svg.setAttribute('width', L.G); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + L.G + ' ' + H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var gGhost = el('g', {}, svg), gInk = el('g', {}, svg), gNode = el('g', {}, svg);
    segs = []; nodes = [];
    var r = L.r, o = L.o, RL = L.rail, M = L.main, A = L.A, B = L.B, C = L.C, y = ys;

    function tri(x, yy, dx, dy, cls, parent) {
      var px = -dy, py = dx, b = 8, w = 4;
      var pts = [x, yy, x - dx * b + px * w, yy - dy * b + py * w, x - dx * b - px * w, yy - dy * b - py * w].join(' ');
      return el('polygon', { points: pts, 'class': cls }, parent);
    }
    // a straight segment drawn from (x1,y1) to (x2,y2) while T runs from t0 to t1
    function seg(s, cls, x1, y1, x2, y2, t0, t1, hasHead) {
      var len = Math.hypot(x2 - x1, y2 - y1) || 1, dx = (x2 - x1) / len, dy = (y2 - y1) / len;
      var ex = hasHead ? x2 - dx * 6 : x2, ey = hasHead ? y2 - dy * 6 : y2;
      var dash = cls.indexOf('dash') >= 0 ? ' dash' : '';
      el('line', { x1: x1, y1: y1, x2: ex, y2: ey, 'class': 'g' + dash }, gGhost);
      var ink = el('line', { x1: x1, y1: y1, x2: x1, y2: y1, 'class': 'ink gfx ' + cls, 'data-s': s }, gInk);
      ink.style.visibility = 'hidden';
      var h = null;
      if (hasHead) {
        tri(x2, y2, dx, dy, 'ga', gGhost);
        h = tri(x2, y2, dx, dy, 'arrow gfx ' + cls.replace('dash', ''), gInk);
        h.setAttribute('data-s', s);
      }
      segs.push({ ink: ink, head: h, x1: x1, y1: y1, x2: ex, y2: ey, t0: t0, t1: Math.max(t1, t0 + 1), f: -1 });
    }
    function node(s, x, yy, cls, square) {
      var a = square ? { x: x - r, y: yy - r, width: 2 * r, height: 2 * r, rx: 4 } : { cx: x, cy: yy, r: r };
      var tag = square ? 'rect' : 'circle';
      var g = {}; for (var k in a) g[k] = a[k]; g['class'] = 'gn';
      el(tag, g, gGhost);
      a['class'] = 'node gfx ' + cls; a['data-s'] = s;
      nodes.push({ el: el(tag, a, gNode), t: yy - r });
    }
    var ME = 'a-me h-hand dash', CL = 'a-claude', BR = 'a-claude h-brief', CX = 'a-codex';
    function brief(s, yy, toMainLine) { seg(s, BR, RL, yy, toMainLine ? M - 2 : M - r - 2, yy, yy, yy + 8, true); }
    function out(s, yy, lanes, cls) {       // from main out to one or more lanes, then down into each node
      var far = lanes[lanes.length - 1];
      seg(s, cls, M, yy - o, far, yy - o, yy - o + 8, yy - o + 16, false);
      lanes.forEach(function (x) { seg(s, cls.indexOf('a-me') >= 0 ? CX : cls, x, yy - o, x, yy - r, yy - o + 16, yy - r, false); });
    }
    function back(s, yy, lanes, cls) {      // down out of each node, then back into main (always merged by hand)
      var far = lanes[lanes.length - 1];
      lanes.forEach(function (x) { seg(s, cls, x, yy + r, x, yy + o, yy + r, yy + o, false); });
      seg(s, ME, far, yy + o, M, yy + o, yy + o, yy + o + 10, false);
    }

    seg('', 'a-spine', M, y[0], M, y[14], y[0], y[14], false);
    // coordinator rail
    seg(2, BR, M - r, y[2], RL, y[2], y[2], y[2] + 10, false);
    seg(2, BR, RL, y[2], RL, y[13] - o, y[2] + 10, y[13] - o, false);
    // starting kit
    seg(2, ME, A, y[2], M + r + 2, y[2], y[2] - 16, y[2] - 2, true);
    [3, 4, 7].forEach(function (i) { brief(i, y[i], false); });
    // design breakout, carried by hand both ways
    seg(5, ME, M, y[5] - o, A, y[5] - o, y[5] - o, y[5] - o + 10, false);
    seg(5, ME, A, y[5] - o, A, y[5] - r, y[5] - o + 10, y[5] - r, false);
    seg(5, ME, A, y[5] + r, A, y[5] + o, y[5] + r, y[5] + o, false);
    seg(5, ME, A, y[5] + o, M, y[5] + o, y[5] + o, y[5] + o + 10, false);
    // deployment overview feeds architecture
    seg(6, ME, A, y[6] + r, A, y[7], y[6] + r, y[7] - 10, false);
    seg(6, ME, A, y[7], M + r + 2, y[7], y[7] - 10, y[7], true);
    // implementation, then the merge
    brief(8, y[8] - o, true); out(8, y[8], [A], CL);
    seg(8, CL, A, y[8] + r, A, y[9], y[8] + r, y[9] - 10, false);
    seg(9, ME, A, y[9], M + r + 2, y[9], y[9] - 10, y[9], true);
    // audits, kicked off by hand, reports back to me, then to the coordinator
    seg(10, ME, M, y[10] - o, C, y[10] - o, y[10] - o, y[10] - o + 14, false);
    [A, B, C].forEach(function (x) {
      seg(10, CX, x, y[10] - o, x, y[10] - r, y[10] - o + 14, y[10] - r, false);
      seg(10, CX, x, y[10] + r, x, y[11], y[10] + r, y[11] - 10, false);
    });
    seg(11, CX, C, y[11], M + r + 2, y[11], y[11] - 10, y[11], true);
    seg(11, ME, M - r, y[11], RL + 3, y[11], y[11], y[11] + 12, true);
    // fixes, then docs and landing page
    brief(12, y[12] - o, true); out(12, y[12], [A], CL); back(12, y[12], [A], CL);
    brief(13, y[13] - o, true); out(13, y[13], [A, B], CL); back(13, y[13], [A, B], CL);
    // release, then the overview is updated
    seg(15, ME, M + r, y[14], A, y[14], y[14], y[14] + 10, false);
    seg(15, ME, A, y[14], A, y[15] - r - 2, y[14] + 10, y[15] - r - 2, true);

    [[0, 'a-me'], [1, 'a-me ring'], [2, 'a-me'], [3, 'a-claude'], [4, 'a-claude'], [7, 'a-claude'], [9, 'a-me'], [11, 'a-me'], [14, 'a-me']]
      .forEach(function (n) { node(n[0], M, y[n[0]], n[1], false); });
    node(5, A, y[5], 'a-claude', false); node(6, A, y[6], 'a-claude', true); node(8, A, y[8], 'a-claude', false);
    [A, B, C].forEach(function (x) { node(10, x, y[10], 'a-codex', false); });
    node(12, A, y[12], 'a-claude', false); node(13, A, y[13], 'a-claude', false); node(13, B, y[13], 'a-claude', false);
    node(15, A, y[15], 'a-claude', true);
    if (!narrow) {
      var ly = (y[4] + y[5]) / 2;
      var t = el('text', { x: RL - 10, y: ly, 'class': 'rail-label gfx a-claude h-brief', 'text-anchor': 'middle', transform: 'rotate(-90 ' + (RL - 10) + ' ' + ly + ')' }, gInk);
      t.textContent = 'COORDINATOR';
    }
    head = el('circle', { id: 'head', cx: M, cy: y[0], r: 3.5 }, gNode);
    Tmax = y[15] + 24;
  }

  function render() {
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i], f = (T - s.t0) / (s.t1 - s.t0);
      f = f < 0 ? 0 : f > 1 ? 1 : f;
      if (f === s.f) continue;
      s.f = f;
      if (f === 0) { s.ink.style.visibility = 'hidden'; }
      else {
        s.ink.style.visibility = 'visible';
        s.ink.setAttribute('x2', s.x1 + (s.x2 - s.x1) * f);
        s.ink.setAttribute('y2', s.y1 + (s.y2 - s.y1) * f);
      }
      if (s.head) s.head.classList.toggle('on', f === 1);
    }
    for (var j = 0; j < nodes.length; j++) nodes[j].el.classList.toggle('on', T >= nodes[j].t);
    var cur = 0, hand = 0, auto = 0;
    steps.forEach(function (li, k) {
      var on = T >= ys[k] - 20;
      li.classList.toggle('on', on);
      if (on) { cur = k; if (li.classList.contains('h-hand')) hand++; if (li.classList.contains('h-brief')) auto++; }
    });
    hudNum.textContent = (cur + 1 < 10 ? '0' : '') + (cur + 1);
    hudTitle.textContent = steps[cur].querySelector('h2').textContent;
    hudHand.textContent = hand; hudAuto.textContent = auto;
    root.classList.toggle('ai', T >= ys[2]);
    head.setAttribute('cy', Math.max(ys[0], Math.min(T, ys[14])));
    var p = (T - ys[0]) / (Tmax - ys[0]);
    barFill.style.transform = 'scaleX(' + (p < 0 ? 0 : p > 1 ? 1 : p) + ')';
  }

  function endScroll() { return Math.max(0, document.documentElement.scrollHeight - innerHeight); }
  function measure() {
    if (reduce) { T = Tmax; }
    else {
      var t = innerHeight * 0.6 - stage.getBoundingClientRect().top;
      if (scrollY >= endScroll() - 2) t = Tmax;
      T = Math.max(ys[0] + 1, Math.min(Tmax, t));
    }
    render();
  }
  function rebuild() {
    // the progress strip sticks just under the sticky site header, which wraps on phones
    if (siteHead) root.style.setProperty('--hud-top', siteHead.offsetHeight + 'px');
    if (stage.clientWidth === lastW) { measure(); return; }
    lastW = stage.clientWidth;
    build(); measure();
  }

  // Play scrolls the page at a steady pace, so scrolling and autoplay share one timeline.
  // It stops once the graph is drawn: the site's own page ending follows the piece.
  var playing = false, pos = 0, last = 0;
  function playEnd() {
    return Math.min(endScroll(), Math.max(0, scrollY + stage.getBoundingClientRect().top + Tmax - innerHeight * 0.6));
  }
  function setPlaying(v) {
    playing = v;
    playBtn.textContent = v ? 'Pause' : (scrollY >= playEnd() - 2 ? 'Replay' : 'Play');
  }
  function tick(ts) {
    if (!playing) return;
    var dt = Math.min(64, ts - last); last = ts;
    pos += dt * 0.15;
    var end = playEnd();
    if (pos >= end) { scrollTo(0, end); setPlaying(false); return; }
    scrollTo(0, pos);
    requestAnimationFrame(tick);
  }
  playBtn.addEventListener('click', function () {
    if (playing) { setPlaying(false); return; }
    if (scrollY >= playEnd() - 2) {
      scrollTo(0, Math.max(0, scrollY + stage.getBoundingClientRect().top + ys[0] - innerHeight * 0.6));
    }
    pos = scrollY; last = performance.now();
    setPlaying(true);
    requestAnimationFrame(tick);
  });
  function userTookOver(e) { if (playing && e.target !== playBtn) setPlaying(false); }
  addEventListener('wheel', userTookOver, { passive: true });
  addEventListener('touchstart', userTookOver, { passive: true });
  addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].indexOf(e.key) >= 0) userTookOver(e);
  });

  // explore: trace one step
  steps.forEach(function (li, i) {
    function set(v) {
      stage.classList.toggle('focus', v);
      Array.prototype.forEach.call(svg.querySelectorAll('[data-s="' + i + '"]'), function (e) { e.classList.toggle('hot', v); });
    }
    li.addEventListener('pointerenter', function () { set(true); });
    li.addEventListener('pointerleave', function () { set(false); });
    li.addEventListener('focus', function () { set(true); });
    li.addEventListener('blur', function () { set(false); });
  });
  // explore: filter by actor or handoff
  var fbtns = Array.prototype.slice.call(root.querySelectorAll('.filters button'));
  fbtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      fbtns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      if (on) { b.setAttribute('aria-pressed', 'true'); stage.setAttribute('data-filter', b.getAttribute('data-f')); }
      else stage.removeAttribute('data-filter');
    });
  });

  var raf = 0;
  addEventListener('scroll', function () {
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; measure(); if (!playing) setPlaying(false); });
  }, { passive: true });
  addEventListener('resize', rebuild);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { lastW = -1; rebuild(); });
  rebuild();
})();
