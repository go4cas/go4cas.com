// The values grid (templates/pages.ts valuesGrid). This only decides which tiles
// are open; how each one opens, and the rotating taglines, are CSS (values.css).
//   mouse     hover opens, leaving the grid closes
//   touch     tap opens, tap again (or on another) closes
//   keyboard  focus opens, Enter/Space toggles, Escape closes
;(function () {
  var grid = document.getElementById('values')
  if (!grid) return
  var tiles = Array.prototype.slice.call(grid.querySelectorAll('.value'))
  var HOVER_MS = 90 // so sweeping the pointer across doesn't open everything
  var CHORE_MS = 1100 // Automate chores opens the next value by itself
  var hoverTimer, choreTimer
  var pointer = 'mouse'

  var isOpen = function (tile) {
    return tile.classList.contains('is-open')
  }

  // On phones tiles sit in pairs and an open one takes the pair's row, so its
  // partner steps aside: a small icon in the open card's corner (values.css).
  function pairUp() {
    tiles.forEach(function (t, i) {
      var partner = tiles[i ^ 1]
      t.classList.toggle('is-aside', !!partner && isOpen(partner) && !isOpen(t))
    })
  }

  // Opens one tile and closes the rest (null closes them all). On phones a tile
  // closing above would drag this one up the screen, so hold it where it is.
  function show(tile) {
    clearTimeout(hoverTimer)
    clearTimeout(choreTimer)
    var top = tile && tile.getBoundingClientRect().top
    tiles.forEach(function (t) {
      t.classList.toggle('is-open', t === tile)
    })
    pairUp()
    if (!tile) return
    var moved = tile.getBoundingClientRect().top - top
    if (Math.abs(moved) >= 0.5) scrollBy(0, moved)
    if (tile.classList.contains('value--automate-chores')) {
      choreTimer = setTimeout(function () {
        var next = tiles[tiles.indexOf(tile) + 1]
        if (next) next.classList.add('is-open')
        pairUp()
      }, CHORE_MS)
    }
  }

  var focused = function () {
    var el = grid.querySelector(':focus-visible')
    return el && el.closest('.value')
  }

  tiles.forEach(function (tile) {
    tile.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return
      clearTimeout(hoverTimer)
      var alone = isOpen(tile) && grid.querySelectorAll('.is-open').length === 1
      if (alone) return
      // Move fast doesn't wait to see if you meant it.
      if (tile.classList.contains('value--move-fast')) show(tile)
      else hoverTimer = setTimeout(show, HOVER_MS, tile)
    })
  })
  grid.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'mouse') show(focused())
  })

  grid.addEventListener('pointerdown', function (e) {
    pointer = e.pointerType
  })
  grid.addEventListener('click', function (e) {
    var btn = e.target.closest('.value__btn')
    if (!btn) return
    var tile = btn.closest('.value')
    var keyboard = e.detail === 0
    if (pointer === 'mouse' && !keyboard) show(tile) // hover already opened it
    else show(isOpen(tile) ? null : tile)
  })

  grid.addEventListener('focusin', function (e) {
    var tile = e.target.closest('.value')
    if (tile && e.target.matches(':focus-visible') && !isOpen(tile)) show(tile)
  })
  grid.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !grid.contains(e.relatedTarget)) show(null)
  })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && grid.querySelector('.is-open')) show(null)
  })

  // The easter egg: click cracks it, and Escape, a second click or a click
  // anywhere else puts it back together. Hovering the cards leaves it open.
  var egg = document.querySelector('.egg')
  if (!egg) return
  var eggBtn = egg.querySelector('.egg__btn')
  var note = egg.querySelector('.egg__note')
  var moreBtn = egg.querySelector('.egg__more')
  var tellMore = function (open) {
    if (!moreBtn) return
    moreBtn.setAttribute('aria-expanded', open)
    moreBtn.textContent = open ? 'Show less' : 'Show more'
    egg.querySelector('.egg__list').hidden = !open
    note.classList.toggle('is-long', open)
  }
  var crack = function (open) {
    eggBtn.setAttribute('aria-expanded', open)
    note.hidden = !open
    if (!open) tellMore(false)
  }
  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      tellMore(moreBtn.getAttribute('aria-expanded') !== 'true')
    })
  }
  eggBtn.addEventListener('click', function () {
    crack(eggBtn.getAttribute('aria-expanded') !== 'true')
  })
  document.addEventListener('pointerdown', function (e) {
    if (!egg.contains(e.target)) crack(false)
  })
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || note.hidden) return
    if (note.contains(document.activeElement)) eggBtn.focus()
    crack(false)
  })
})()
