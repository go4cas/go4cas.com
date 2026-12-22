// The road to Live (/work/road): every project as a pawn on a board game road
// through its stages, drawn with three.js (r128, self-hosted in assets/js/vendor).
//
// The page shows a still poster first. three.js (~150 KB gzipped) loads only when
// the visitor asks for the 3D, or starts loading on hover of that button. Without
// WebGL the button gives way to a note, and the plain list below the stage carries
// the same picture. Reduced motion: the board still opens on request, but nothing
// moves by itself (no auto-rotate, no walking pawn, no camera flights).
//
// The project data comes from the page (<script id="road-data">, built from
// content/ by templates/pages.ts road()). Opening a project from the card is a
// data-px link, so the page pixelates out into it (templates/layout.ts).
//
// ?poster renders the still for scripts/make-road-poster.ts: no controls, no
// motion, the walking pawn parked.
;(() => {
  const $ = (id) => document.getElementById(id)
  const stage = $('road-stage')
  const go = $('road-go')
  if (!stage || !go) return
  const DATA = JSON.parse($('road-data').textContent)
  const POSTER = new URLSearchParams(location.search).has('poster')
  const reduce = POSTER || matchMedia('(prefers-reduced-motion: reduce)').matches

  const hasGL = () => {
    try {
      const c = document.createElement('canvas')
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')))
    } catch (e) {
      return false
    }
  }
  if (!hasGL()) {
    go.hidden = true
    $('road-nogl').hidden = false
    return
  }

  let loading
  const load = () =>
    (loading =
      loading ||
      new Promise((resolve, reject) => {
        const s = document.createElement('script')
        s.src = '/assets/js/vendor/three-r128.min.js'
        s.onload = resolve
        s.onerror = reject
        document.head.appendChild(s)
      }))
  go.addEventListener('pointerenter', load, { once: true })
  go.addEventListener('focus', load, { once: true })
  const label = go.lastChild
  go.addEventListener('click', () => {
    go.disabled = true
    label.textContent = 'Loading the road…'
    load().then(
      () => start(),
      () => {
        loading = null
        go.disabled = false
        label.textContent = 'Couldn’t load it. Try again'
      },
    )
  })
  if (POSTER) go.click()

  // ---------- the 3D board ----------
  function start() {
    const T = window.THREE
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

    const COL = { progress: 0x8fb4ff, live: 0x7fe0a6, inactive: 0x84848d, iron: 0xd0463a }
    const CSSCOL = { progress: 'var(--status-progress)', live: 'var(--status-live)', inactive: 'var(--status-inactive)', iron: 'var(--brand-red-arrow)' }
    const GROUP = { exploring: 'progress', building: 'progress', beta: 'progress', launching: 'progress', live: 'live', paused: 'inactive', archived: 'inactive', iron: 'iron' }
    const ST = DATA.stages
    const IRON = DATA.iron && { slug: 'iron-stack', title: DATA.iron.title, summary: DATA.iron.summary, status: 'iron', label: DATA.iron.label, logo: DATA.iron.logo, url: null }

    // The stage's UI: canvas, labels and notes, controls, the project card and the logic panel.
    stage.insertAdjacentHTML(
      'beforeend',
      `<canvas class="road-3d__canvas" id="road-c" tabindex="0" aria-label="3D board of projects. The same projects are listed by stage below."></canvas>
      <div class="road-3d__labels" aria-hidden="true"><svg class="road-3d__lines" id="road-nl"></svg><div id="road-notes"></div><div id="road-labels"></div></div>
      <p class="road-3d__hint">Drag to turn · scroll to zoom · pick a pawn</p>
      <div class="road-3d__ctl">
        <button class="road-3d__btn" id="road-logic-btn" type="button" aria-pressed="false" aria-controls="road-logic">Show the logic</button>
        <button class="road-3d__btn" id="road-reset" type="button">Reset view</button>
      </div>
      <div class="road-card" id="road-card" role="dialog" aria-labelledby="road-card-title" hidden>
        <button class="road-card__x" id="road-card-x" type="button" aria-label="Close">×</button>
        <div class="road-card__head"><img class="road-card__logo" id="road-card-logo" alt="" width="44" height="44" /><div><h2 class="road-card__title" id="road-card-title"></h2><span class="road-card__pill" id="road-card-pill"><i></i><span></span></span></div></div>
        <p class="road-card__sum" id="road-card-sum"></p>
        <a class="btn btn--accent road-card__go" id="road-card-go" href="/work/projects" data-px>Open project<span aria-hidden="true">&nbsp;→</span></a>
      </div>
      <div class="road-logic" id="road-logic" role="region" aria-label="How a project moves between stages" hidden><p class="road-logic__lead">How a project moves. Pick a stage to find its projects.</p><div id="road-logic-body"></div></div>`,
    )
    if (POSTER) stage.classList.add('is-poster')
    const canvas = $('road-c')

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
    const PR = Math.min(devicePixelRatio || 1, 2)
    renderer.setPixelRatio(PR)
    renderer.setClearColor(0x050507, 1)
    const scene = new T.Scene()
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, -100, 200)
    const HOME = { pos: new T.Vector3(6, 26, 24), target: new T.Vector3(1, 0, 2.5) }
    let FIT = [22, 46]
    const PORTRAIT = stage.clientWidth / stage.clientHeight < 0.9
    if (PORTRAIT) {
      HOME.pos.set(30, 30, 8)
      FIT = [34, 26]
    }
    cam.position.copy(HOME.pos)
    const ctl = new T.OrbitControls(cam, canvas)
    ctl.enableDamping = true
    ctl.dampingFactor = 0.08
    ctl.enablePan = false
    ctl.minZoom = 0.7
    ctl.maxZoom = 3.2
    ctl.minPolarAngle = 0.45
    ctl.maxPolarAngle = 1.18
    ctl.target.copy(HOME.target)
    ctl.autoRotate = !reduce
    ctl.autoRotateSpeed = 0.35
    ctl.addEventListener('start', () => (ctl.autoRotate = false))

    scene.add(new T.HemisphereLight(0x8a9bc8, 0x08080a, 0.55))
    const moon = new T.DirectionalLight(0xb8c6ff, 0.55)
    moon.position.set(-14, 24, 8)
    scene.add(moon)
    const warm = new T.DirectionalLight(0xff9a7a, 0.18)
    warm.position.set(16, 6, -10)
    scene.add(warm)
    scene.add(new T.AmbientLight(0x404858, 0.6))

    // helpers
    const mats = {}
    const M = (c, o = {}) => {
      const k = c + JSON.stringify(o)
      return mats[k] || (mats[k] = new T.MeshLambertMaterial({ color: c, ...o }))
    }
    const B = (w, h, d, m, x = 0, y = 0, z = 0, p) => {
      const g = new T.Mesh(new T.BoxGeometry(w, h, d), m)
      g.position.set(x, y, z)
      ;(p || scene).add(g)
      return g
    }
    const glowTex = (() => {
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const g = c.getContext('2d')
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      r.addColorStop(0, 'rgba(255,255,255,1)')
      r.addColorStop(0.25, 'rgba(255,255,255,.5)')
      r.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = r
      g.fillRect(0, 0, 64, 64)
      return new T.CanvasTexture(c)
    })()
    const glow = (col, s, x, y, z, p, op = 0.9) => {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending }))
      sp.scale.set(s, s, 1)
      sp.position.set(x, y, z)
      ;(p || scene).add(sp)
      return sp
    }
    const rnd = (seed) => {
      let s = 0
      for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0
      return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
    }
    const ink = new T.LineBasicMaterial({ color: 0x07070a, transparent: true, opacity: 0.55 })
    const outline = (m) => {
      m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry, 25), ink))
      return m
    }
    const OB = (w, h, d, mat, x, y, z, p) => outline(B(w, h, d, mat, x, y, z, p))
    let need = true
    const anim = []

    // logos, drawn on a dark rounded tile so every mark reads on the board
    const logoTex = {}
    const getLogo = (p) => {
      if (!p.logo) return null
      if (logoTex[p.slug]) return logoTex[p.slug]
      const c = document.createElement('canvas')
      c.width = c.height = 128
      const g = c.getContext('2d')
      const t = new T.CanvasTexture(c)
      logoTex[p.slug] = t
      const draw = (img) => {
        g.clearRect(0, 0, 128, 128)
        g.fillStyle = '#0b0b0f'
        g.beginPath()
        g.roundRect ? g.roundRect(4, 4, 120, 120, 22) : g.rect(4, 4, 120, 120)
        g.fill()
        g.strokeStyle = 'rgba(255,255,255,.35)'
        g.lineWidth = 4
        g.stroke()
        if (img) {
          // keep a wide wordmark's shape inside the 80px box
          const r = (img.naturalWidth || 1) / (img.naturalHeight || 1)
          const w = r > 1 ? 80 : 80 * r
          const h = r > 1 ? 80 / r : 80
          g.drawImage(img, 64 - w / 2, 64 - h / 2, w, h)
        }
        t.needsUpdate = true
        need = true
      }
      draw()
      const img = new Image()
      img.onload = () => draw(img)
      img.src = p.logo
      return t
    }

    // Iron Stack billboard: the real logo on a lit panel, readable from both sides
    const billboard = (w, legs) => {
      const h = w * 0.62
      const grp = new T.Group()
      const c = document.createElement('canvas')
      c.width = 1024
      c.height = 636
      const x = c.getContext('2d')
      const tex = new T.CanvasTexture(c)
      const draw = (img) => {
        x.fillStyle = '#0a0a0d'
        x.fillRect(0, 0, 1024, 636)
        const gr = x.createRadialGradient(512, 250, 40, 512, 250, 560)
        gr.addColorStop(0, 'rgba(208,70,58,.22)')
        gr.addColorStop(1, 'rgba(208,70,58,0)')
        x.fillStyle = gr
        x.fillRect(0, 0, 1024, 636)
        if (img) x.drawImage(img, 152, 28, 720, 441)
        x.fillStyle = '#e8e8ec'
        x.font = 'bold 46px "Space Mono", monospace'
        x.textAlign = 'center'
        x.fillText(IRON.label.toUpperCase(), 512, 560)
        x.strokeStyle = '#d0463a'
        x.lineWidth = 10
        x.strokeRect(5, 5, 1014, 626)
        tex.needsUpdate = true
        need = true
      }
      const img = new Image()
      img.onload = () => {
        draw(img)
        document.fonts && document.fonts.ready.then(() => draw(img))
      }
      img.src = IRON.logo
      draw()
      const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }))
      face.position.set(0, legs + h / 2, 0.1)
      grp.add(face)
      const back = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }))
      back.rotation.y = Math.PI
      back.position.set(0, legs + h / 2, -0.1)
      grp.add(back)
      const steel = M(0x2a2a30)
      B(w + 0.2, h + 0.2, 0.12, steel, 0, legs + h / 2, 0, grp)
      B(0.22, legs, 0.22, steel, -w * 0.3, legs / 2, -0.2, grp)
      B(0.22, legs, 0.22, steel, w * 0.3, legs / 2, -0.2, grp)
      B(w, 0.06, 0.5, steel, 0, legs - 0.05, 0.3, grp)
      for (const k of [-0.33, 0, 0.33]) {
        B(0.05, 0.05, 0.6, steel, k * w, legs + h + 0.15, 0.25, grp)
        glow(0xffe8d0, 1, k * w, legs + h + 0.12, 0.55, grp, 0.8)
      }
      glow(0xd0463a, w * 1.1, 0, legs + h / 2, 0.4, grp, 0.18)
      return { grp, top: legs + h }
    }

    // ---- the board ----
    const ST_POS = { exploring: [-14, 2.5], building: [-8, -3], beta: [-2, 2.5], launching: [4, -3], live: [10, 2.5], iron: [16.5, -3], paused: [-5, 9.5], archived: [7, 9.5] }
    const boardTex = (() => {
      const c = document.createElement('canvas')
      c.width = c.height = 128
      const x = c.getContext('2d')
      x.fillStyle = '#121318'
      x.fillRect(0, 0, 128, 128)
      x.strokeStyle = 'rgba(255,255,255,.035)'
      for (let i = 0; i < 128; i += 16) {
        x.beginPath()
        x.moveTo(i, 0)
        x.lineTo(i, 128)
        x.moveTo(0, i)
        x.lineTo(128, i)
        x.stroke()
      }
      const t = new T.CanvasTexture(c)
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.repeat.set(10, 7)
      return t
    })()
    const edgeM = M(0x2a1f18)
    const board = new T.Mesh(new T.BoxGeometry(42, 0.6, 28), [edgeM, edgeM, new T.MeshLambertMaterial({ map: boardTex }), edgeM, edgeM, edgeM])
    board.position.set(1, -0.3, 2.5)
    scene.add(outline(board))

    // the main road through the stations, ending at Iron Stack
    const mainStops = ['exploring', 'building', 'beta', 'launching', 'live', 'iron'].map((k) => new T.Vector3(ST_POS[k][0], 0, ST_POS[k][1]))
    const curve = new T.CatmullRomCurve3([new T.Vector3(-19, 0, 0), ...mainStops], false, 'catmullrom', 0.5)
    const NT = Math.round(curve.getLength() / 1.25)
    const tileA = M(0x4a4b55)
    const tileB = M(0x5e5f6a)
    const tileR = M(0xb8372c, { emissive: 0x3a0804 })
    for (let i = 0; i < NT; i++) {
      const u = (i + 0.5) / NT
      const p = curve.getPointAt(u)
      const tg = curve.getTangentAt(u)
      const t = OB(1.05, 0.16, 1.7, i % 6 === 0 ? tileR : i % 2 ? tileA : tileB, p.x, 0.08, p.z)
      t.rotation.y = Math.atan2(tg.x, tg.z)
    }
    // dashed side roads: to the lay-by (paused) and the scrapyard (archived)
    const branch = (a, b) => {
      const n = Math.round(a.distanceTo(b) / 0.8)
      for (let i = 1; i < n; i++) {
        const p = a.clone().lerp(b, i / n)
        const d = B(0.5, 0.06, 0.25, M(0x8a8a94), p.x, 0.03, p.z)
        d.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2
      }
    }
    branch(curve.getPointAt(0.3), new T.Vector3(ST_POS.paused[0], 0, ST_POS.paused[1] - 2))
    branch(curve.getPointAt(0.64), new T.Vector3(ST_POS.archived[0], 0, ST_POS.archived[1] - 2))
    // a start sign, and trees
    OB(0.12, 1.4, 0.12, M(0x55555c), -19, 0.7, -1.2)
    OB(1.6, 0.6, 0.08, M(0xe8e8ec), -19, 1.4, -1.2)
    const treeR = rnd('trees')
    for (const [x, z] of [[-17, 8], [-12, -6], [-1, -7], [13, 10], [15, 6], [-10, 12], [2, 13], [19, 9], [-18, -4]]) {
      B(0.16, 0.6, 0.16, M(0x4a3626), x, 0.3, z)
      const c = new T.Mesh(new T.IcosahedronGeometry(0.55 + treeR() * 0.3, 0), M(0x2f5a34, { flatShading: true }))
      c.position.set(x, 1, z)
      scene.add(outline(c))
    }

    // station platforms and their props
    const wood = M(0x6e5436)
    const dk = M(0x1a1b21)
    const white = M(0xd9d9de)
    const redM = M(0xb8372c, { emissive: 0x2a0604 })
    const lampM = M(0x2a2a30)
    const PROPS = {
      exploring: (g) => {
        OB(1.4, 0.08, 0.9, wood, 0, 0.9, 0, g)
        for (const [a, b] of [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]]) B(0.07, 0.9, 0.07, wood, a, 0.45, b, g)
        const bp = new T.Mesh(new T.PlaneGeometry(1.2, 0.8), M(0x23406e, { emissive: 0x0a1a3a }))
        bp.rotation.x = -Math.PI / 2
        bp.position.y = 0.95
        g.add(bp)
      },
      building: (g) => {
        const m = M(0x6d6d74)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(0.07, 2.2, 0.07, m, sx * 0.7, 1.1, sz * 0.55, g)
        for (let y = 0.7; y < 2.2; y += 0.7) {
          B(1.4, 0.04, 0.04, m, 0, y, 0.55, g)
          B(1.4, 0.04, 0.04, m, 0, y, -0.55, g)
        }
        OB(1.2, 1, 0.9, M(0x2a2b33), 0, 0.5, 0, g)
        const cr = new T.Group()
        cr.position.set(-1, 0, -0.8)
        g.add(cr)
        B(0.15, 3, 0.15, redM, 0, 1.5, 0, cr)
        const j = new T.Group()
        j.position.y = 3
        cr.add(j)
        B(2.4, 0.12, 0.12, redM, 0.8, 0, 0, j)
        anim.push((t) => (j.rotation.y = Math.sin(t * 0.3) * 0.9))
      },
      beta: (g) => {
        OB(1.6, 0.1, 0.8, wood, 0, 0.75, 0, g)
        for (const a of [-0.7, 0.7]) B(0.08, 0.75, 0.7, wood, a, 0.38, 0, g)
        OB(0.6, 0.35, 0.4, dk, -0.2, 0.98, 0, g)
        const lp = glow(0xcfe0ff, 1.2, 0.5, 1.4, 0, g, 0.6)
        anim.push((t) => (lp.material.opacity = Math.sin(t * 5) + Math.sin(t * 1.7) > 0.2 ? 0.6 : 0.05))
      },
      launching: (g) => {
        B(0.06, 0.9, 0.06, lampM, -0.9, 0.45, 1.6, g)
        B(0.06, 0.9, 0.06, lampM, 0.9, 0.45, 1.6, g)
        B(1.8, 0.1, 0.03, redM, 0, 0.8, 1.6, g)
        B(0.24, 0.18, 0.06, redM, 0, 0.8, 1.62, g)
        for (const sx of [-1, 1]) {
          const piv = new T.Group()
          piv.position.set(sx * 1.2, 0, -0.8)
          g.add(piv)
          const c = new T.Mesh(
            new T.ConeGeometry(0.45, 4.5, 12, 1, true),
            new T.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.06, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }),
          )
          c.geometry.translate(0, 2.25, 0)
          piv.add(c)
          piv.rotation.z = sx * 0.3
          anim.push((t) => (piv.rotation.z = sx * 0.3 + Math.sin(t * 0.8 + sx) * 0.25))
        }
      },
      live: (g) => {
        OB(1.8, 1.4, 1.3, M(0x2a2b33), 0, 0.7, -0.3, g)
        const roof = new T.Mesh(new T.ConeGeometry(1.4, 0.8, 4), M(0x7a2a22))
        roof.position.set(0, 1.8, -0.3)
        roof.rotation.y = Math.PI / 4
        g.add(outline(roof))
        for (const x of [-0.45, 0.45]) B(0.3, 0.3, 0.04, M(0xffd8a0, { emissive: 0xffc070 }), x, 0.95, 0.36, g)
        B(0.34, 0.5, 0.04, M(0xffd8a0, { emissive: 0xffa050 }), 0, 0.25, 0.36, g)
        glow(0xffc890, 2.6, 0, 0.9, 0.6, g, 0.25)
      },
      paused: (g) => {
        OB(1.6, 0.12, 0.5, wood, 0, 0.5, 0, g)
        for (const a of [-0.7, 0.7]) B(0.08, 0.5, 0.4, dk, a, 0.25, 0, g)
        OB(1.6, 0.5, 0.08, wood, 0, 0.8, -0.25, g)
        const ck = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 0.08, 18), white)
        ck.rotation.x = Math.PI / 2
        ck.position.set(1.2, 1.4, -0.4)
        g.add(outline(ck))
        B(0.04, 0.6, 0.04, lampM, 1.2, 0.9, -0.4, g)
      },
      archived: (g) => {
        for (const [x, y, z] of [[0, 0, 0], [0.75, 0, 0.2], [0.35, 0.6, 0.1], [-0.75, 0, -0.2]]) OB(0.7, 0.6, 0.6, M(0x6e5436), x, y + 0.3, z, g)
        const pw = pawn(M(0x55555c))
        pw.rotation.z = Math.PI / 2
        pw.position.set(-0.8, 0.25, 0.9)
        g.add(pw)
      },
    }
    function pawn(mat) {
      const p = new T.Group()
      const b = new T.Mesh(new T.CylinderGeometry(0.32, 0.38, 0.14, 16), mat)
      b.position.y = 0.07
      p.add(outline(b))
      const c = new T.Mesh(new T.CylinderGeometry(0.12, 0.28, 0.6, 16), mat)
      c.position.y = 0.44
      p.add(outline(c))
      const h = new T.Mesh(new T.SphereGeometry(0.2, 14, 10), mat)
      h.position.y = 0.86
      p.add(h)
      return p
    }
    for (const k of Object.keys(PROPS)) {
      const [x, z] = ST_POS[k]
      const lc = COL[GROUP[k]]
      const pl = new T.Mesh(new T.CylinderGeometry(2.5, 2.7, 0.5, 32), M(0x1c1d24))
      pl.position.set(x, 0.25, z)
      scene.add(outline(pl))
      const rim = new T.Mesh(new T.TorusGeometry(2.52, 0.05, 6, 48), M(lc, { emissive: lc, emissiveIntensity: 0.5 }))
      rim.rotation.x = Math.PI / 2
      rim.position.set(x, 0.5, z)
      scene.add(rim)
      const g = new T.Group()
      g.position.set(x, 0.5, z)
      g.rotation.y = -0.35
      scene.add(g)
      PROPS[k](g)
    }

    // ---- the pieces: Iron Stack at the end of the road, then a pawn per project ----
    const PAL = [0xd0463a, 0x8fb4ff, 0xe8e8ec, 0xf0c84a, 0x7fe0a6, 0xe58ab0]
    const RING = [[1.6, 2.2], [1.7, 1.3], [1.7, 3.1], [1.75, 0.4], [1.75, 4], [1.8, 5.6], [1.8, -0.5], [1.85, 4.8], [1.85, -1.3]]
    const used = {}
    const groups = []
    const pick = []
    const list = (IRON ? [IRON] : []).concat(DATA.projects)
    list.forEach((p, i) => {
      const g = new T.Group()
      g.userData = { i, p }
      scene.add(g)
      groups.push(g)
      let size = 2.4
      if (p.status === 'iron') {
        g.position.set(ST_POS.iron[0], 0, ST_POS.iron[1])
        const pl = new T.Mesh(new T.CylinderGeometry(2.8, 3, 0.5, 32), M(0x1c1d24))
        pl.position.y = 0.25
        g.add(outline(pl))
        const rim = new T.Mesh(new T.TorusGeometry(2.82, 0.06, 6, 48), M(0xd0463a, { emissive: 0xd0463a, emissiveIntensity: 0.6 }))
        rim.rotation.x = Math.PI / 2
        rim.position.y = 0.5
        g.add(rim)
        const bb = billboard(4.6, 1.4)
        bb.grp.position.set(0, 0.5, -0.4)
        bb.grp.rotation.y = PORTRAIT ? 1.1 : 0.25 // face the camera
        g.add(bb.grp)
        g.userData.top = 0.5 + bb.top + 0.4
        size = 6
      } else {
        const r = rnd(p.slug)
        const k = (used[p.status] = (used[p.status] || 0) + 1)
        const [rr, a] = RING[(k - 1) % RING.length]
        const [x, z] = ST_POS[p.status]
        g.position.set(x + Math.cos(a) * rr, 0.5, z + Math.sin(a) * rr)
        const col = PAL[Math.floor(r() * PAL.length)]
        const off = GROUP[p.status] === 'inactive'
        const pw = pawn(M(col, p.status === 'archived' ? {} : { emissive: col, emissiveIntensity: 0.08 }))
        g.add(pw)
        if (p.status === 'archived') pw.rotation.z = 0.25
        const t = getLogo(p)
        if (t) {
          const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, opacity: off ? 0.55 : 1 }))
          s.scale.set(0.95, 0.95, 1)
          s.position.y = 1.75
          g.add(s)
        }
        if (p.status === 'live') {
          const ph = r() * 6
          anim.push((t) => (pw.position.y = Math.max(0, Math.sin(t * 2.2 + ph)) * 0.18))
        }
        g.userData.top = 2.3
      }
      const edge = new T.LineSegments(
        new T.EdgesGeometry(new T.BoxGeometry(size === 6 ? 6 : 1.1, 0.2, size === 6 ? 6 : 1.1)),
        new T.LineBasicMaterial({ color: 0xd0463a, transparent: true, opacity: 0 }),
      )
      edge.position.y = p.status === 'iron' ? 0.58 : 0.08
      g.add(edge)
      g.userData.edge = edge
      g.traverse((o) => o.isMesh && pick.push(o))
    })

    // a traveller: one red pawn walking the whole road on a loop, stopping at each station
    const trav = pawn(M(0xd0463a, { emissive: 0xd0463a, emissiveIntensity: 0.3 }))
    trav.scale.setScalar(1.2)
    scene.add(trav)
    glow(0xd0463a, 1.4, 0, 0.6, 0, trav, 0.4)
    const STOPS = mainStops.slice(0, 5).map((v) => {
      let best = 0
      let bd = 1e9
      for (let i = 0; i <= 400; i++) {
        const d = curve.getPointAt(i / 400).distanceTo(v)
        if (d < bd) {
          bd = d
          best = i / 400
        }
      }
      return best
    })
    const travAt = (t) => {
      const SL = 0.05
      let x = ((t % 26) / 26) * (1 + STOPS.length * SL)
      let u = x
      for (const s of STOPS) {
        if (x < s) {
          u = x
          break
        }
        if (x < s + SL) {
          u = s
          break
        }
        x -= SL
        u = x
      }
      const p = curve.getPointAt(Math.min(0.999, Math.max(0, u)))
      trav.position.set(p.x, 0.16 + Math.abs(Math.sin(t * 6)) * 0.12, p.z)
    }
    travAt(4)

    // ---- labels (on hover or pick) and annotation notes with leader lines ----
    const labelsEl = $('road-labels')
    labelsEl.innerHTML = list.map((p) => `<span class="road-3d__label">${esc(p.title)}</span>`).join('')
    const labs = [...labelsEl.children]
    const NOTES = [
      ['exploring', 'START: EXPLORING', 'pegs in the ground'],
      ['building', 'BUILDING', 'scaffold up'],
      ['beta', 'BETA', 'it works, mostly'],
      ['launching', 'LAUNCHING', 'ribbon on'],
      ['live', 'LIVE', 'open for business'],
      ['paused', 'PAUSED', 'the lay-by'],
      ['archived', 'ARCHIVED', 'the scrapyard'],
    ]
    if (IRON) NOTES.push(['iron', 'NEXT STOP', `${IRON.title}, ${IRON.label.replace(/^\D+/, '') || 'soon'}`])
    const notesEl = $('road-notes')
    notesEl.innerHTML = NOTES.map(([, t, s]) => `<span class="road-3d__note"><b>${esc(t)}</b>${esc(s)}</span>`).join('')
    const notes = [...notesEl.children]
    const linesEl = $('road-nl')
    const v3 = new T.Vector3()
    let hover = -1
    let sel = -1
    let zoomed = false
    let hlStatus = null
    const proj = (x, y, z, w, h) => {
      v3.set(x, y, z).project(cam)
      return [((v3.x + 1) / 2) * w, ((1 - v3.y) / 2) * h]
    }
    function placeLabels() {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      groups.forEach((g, i) => {
        const [x, y] = proj(g.position.x, g.position.y + g.userData.top, g.position.z, w, h)
        const l = labs[i]
        l.style.left = x + 'px'
        l.style.top = y + 'px'
        const on = i === hover || i === sel || (hlStatus && g.userData.p.status === hlStatus)
        l.classList.toggle('is-on', !!on)
        l.style.opacity = on ? 1 : 0
      })
      const showNotes = w >= 700 && !zoomed && $('road-logic').hidden
      if (!showNotes) {
        linesEl.innerHTML = ''
        notes.forEach((n) => (n.style.opacity = 0))
        return
      }
      let d = ''
      let dots = ''
      NOTES.forEach(([k], i) => {
        const [x, y] = proj(ST_POS[k][0], 0.5, ST_POS[k][1], w, h)
        let dx = x - w / 2
        let dy = y - h / 2
        const L = Math.hypot(dx, dy) || 1
        dx /= L
        dy /= L
        const el = notes[i]
        // keep the note inside the stage: shorten the leader rather than clip
        const nw = el.offsetWidth + 14
        const nh = el.offsetHeight / 2 + 8
        let ex = x + dx * 90
        let ey = y + dy * 90
        ex = dx < 0 ? Math.max(ex, nw) : Math.min(ex, w - nw)
        ey = Math.min(Math.max(ey, nh), h - nh)
        d += `M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`
        dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.5" fill="#d0463a"/>`
        el.style.opacity = 1
        el.style.left = ex + 'px'
        el.style.top = ey + 'px'
        el.style.transform = `translate(${dx < 0 ? 'calc(-100% - 6px)' : '6px'},-50%)`
        el.style.textAlign = dx < 0 ? 'right' : 'left'
      })
      linesEl.setAttribute('viewBox', `0 0 ${w} ${h}`)
      linesEl.innerHTML = `<path d="${d}" stroke="rgba(255,255,255,.28)" stroke-width="1" fill="none"/>${dots}`
    }

    // ---- the logic: the stage flow as a small statechart you can pick from ----
    const FLOW = [['exploring', '[worth building]'], ['building', '[it runs]'], ['beta', '[people use it]'], ['launching', '[it ships]'], ['live', '']]
    const logicBody = $('road-logic-body')
    function renderLogic() {
      const box = (k) => {
        const ps = DATA.projects.filter((p) => p.status === k)
        return `<button class="road-st${hlStatus === k ? ' is-on' : ''}${ps.length ? '' : ' is-zero'}" type="button" data-s="${k}" aria-pressed="${hlStatus === k}" style="--c:${CSSCOL[GROUP[k]]}"><b><i></i>${esc(ST[k].name)}</b><span class="road-st__n">${ps.length}</span><small>${esc(ps.length ? ps.map((p) => p.title).join(', ') : ST[k].text)}</small></button>`
      }
      logicBody.innerHTML =
        FLOW.map(([k, a]) => box(k) + (a ? `<p class="road-st__arr">↓ ${esc(a)}</p>` : '')).join('') +
        `<p class="road-st__arr">from any stage</p><div class="road-st__side">${box('paused')}${box('archived')}</div><p class="road-st__arr">[on hold] · [retired]</p>`
    }
    renderLogic()
    logicBody.addEventListener('click', (e) => {
      const b = e.target.closest('.road-st')
      if (!b) return
      hlStatus = hlStatus === b.dataset.s ? null : b.dataset.s
      renderLogic()
      setEdge()
      logicBody.querySelector(`[data-s="${b.dataset.s}"]`).focus()
    })
    $('road-logic-btn').addEventListener('click', (e) => {
      const panel = $('road-logic')
      const on = panel.hidden
      panel.hidden = !on
      e.currentTarget.setAttribute('aria-pressed', on)
      e.currentTarget.textContent = on ? 'Hide the logic' : 'Show the logic'
      if (on) showCard(-1)
      else {
        if (sel >= 0) showCard(sel)
        hlStatus = null
        renderLogic()
        setEdge()
      }
      need = true
    })

    // ---- sizing ----
    function size() {
      const w = stage.clientWidth
      const h = stage.clientHeight
      renderer.setSize(w, h, false)
      const a = w / h
      const f = Math.max(FIT[0], FIT[1] / a)
      cam.left = (-f * a) / 2
      cam.right = (f * a) / 2
      cam.top = f / 2
      cam.bottom = -f / 2
      cam.updateProjectionMatrix()
      need = true
    }
    new ResizeObserver(size).observe(stage)

    // ---- picking ----
    const ray = new T.Raycaster()
    const mp = new T.Vector2()
    const hit = (e) => {
      const b = canvas.getBoundingClientRect()
      mp.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(mp, cam)
      const h = ray.intersectObjects(pick, false)[0]
      if (!h) return -1
      let o = h.object
      while (o && !(o.userData && o.userData.p)) o = o.parent
      return o ? o.userData.i : -1
    }
    function setEdge() {
      groups.forEach((g, i) => {
        g.userData.edge.material.opacity = i === sel ? 1 : i === hover ? 0.7 : hlStatus && g.userData.p.status === hlStatus ? 0.9 : 0
      })
      need = true
    }
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      const i = hit(e)
      if (i !== hover) {
        hover = i
        canvas.style.cursor = i >= 0 ? 'pointer' : 'grab'
        setEdge()
        if (sel < 0) showCard(i)
      }
    })
    canvas.addEventListener('pointerleave', () => {
      hover = -1
      setEdge()
      if (sel < 0) showCard(-1)
    })
    let down = null
    canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }))
    canvas.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
      const i = hit(e)
      i >= 0 ? select(i) : reset()
    })
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sel >= 0) reset()
    })

    const card = $('road-card')
    function showCard(i) {
      if (i < 0) {
        card.hidden = true
        return
      }
      const p = groups[i].userData.p
      $('road-card-title').textContent = p.title
      $('road-card-sum').textContent = p.summary
      const pill = $('road-card-pill')
      pill.style.setProperty('--c', CSSCOL[GROUP[p.status]])
      pill.lastElementChild.textContent = p.label
      const img = $('road-card-logo')
      img.hidden = !p.logo
      if (p.logo) img.src = p.logo
      const link = $('road-card-go')
      link.hidden = !p.url
      if (p.url) link.href = p.url
      card.hidden = false
    }

    // camera flights
    let tw = null
    const flyTo = (target, zoom, pos) => {
      tw = { t0: performance.now(), d: reduce ? 1 : 1100, a: { t: ctl.target.clone(), z: cam.zoom, p: cam.position.clone() }, b: { t: target, z: zoom, p: pos } }
      ctl.autoRotate = false
    }
    function select(i) {
      sel = i
      zoomed = true
      setEdge()
      showCard(i)
      const g = groups[i]
      const tgt = new T.Vector3(g.position.x, 1.6, g.position.z)
      flyTo(tgt, 1.8, tgt.clone().add(cam.position.clone().sub(ctl.target)))
    }
    function reset() {
      sel = -1
      zoomed = false
      setEdge()
      showCard(hover)
      flyTo(HOME.target.clone(), 1, HOME.target.clone().add(cam.position.clone().sub(ctl.target).setLength(HOME.pos.distanceTo(HOME.target))))
    }
    $('road-reset').addEventListener('click', reset)
    $('road-card-x').addEventListener('click', () => {
      reset()
      showCard(-1)
    })

    // ---- the loop: renders only when something changed, pauses off-screen ----
    let visible = true
    new IntersectionObserver((es) => (visible = es[0].isIntersecting)).observe(stage)
    ctl.addEventListener('change', () => (need = true))
    const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
    let shown = false
    function frame(now) {
      requestAnimationFrame(frame)
      if (!visible || document.hidden) return
      const t = now / 1000
      if (tw) {
        const k = Math.min(1, (now - tw.t0) / tw.d)
        const e = ease(k)
        ctl.target.lerpVectors(tw.a.t, tw.b.t, e)
        cam.position.lerpVectors(tw.a.p, tw.b.p, e)
        cam.zoom = tw.a.z + (tw.b.z - tw.a.z) * e
        cam.updateProjectionMatrix()
        if (k >= 1) tw = null
        need = true
      }
      if (!reduce) {
        travAt(t)
        for (const a of anim) a(t)
        need = true
      }
      ctl.update()
      if (need) {
        renderer.render(scene, cam)
        placeLabels()
        need = false
        if (!shown) {
          shown = true
          stage.classList.add('is-3d')
          if (!POSTER) {
            // bring the whole board into view, clear of the sticky header
            const r = stage.getBoundingClientRect()
            if (r.top < 120 || r.bottom > innerHeight) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
            canvas.focus({ preventScroll: true })
          }
        }
      }
    }
    size()
    if (reduce) for (const a of anim) a(3)
    requestAnimationFrame(frame)
  }
})()
