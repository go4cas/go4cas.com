// The pixelate transition's shared script, inlined on the landing (pixelate out)
// and the world hubs (pixelate in) so both halves step through identical mosaics.
//
// How it pixelates: an SVG feDisplacementMap moves every pixel of a block to the
// block's centre pixel, so the block shows one flat colour. The map is a tiny
// generated tile (R = x offset, G = y offset to the centre), repeated with feTile.
// That costs the same at any block size, unlike feMorphology, which grows with the
// block and stalls frames on large screens. Tiles are built at device-pixel size,
// so blocks stay crisp at any devicePixelRatio. One <filter> per step, built and
// decoded up front, so a step is just a change of `filter: url(#…)`.
//
// go4Pixelate(sizes) → { ready, run(el, stepMs, onStep, done), remove() }
//   sizes   block sizes in CSS px, one per step
//   ready   resolves once every map is decoded
//   run     steps el through the sizes, STEP_MS apart; every step is shown even if
//           a slow device stretches frames, unless that would double the run time.
//           onStep(i) fires as step i shows; done() after the last step has shown.

export const PIXELATE_JS = `function go4Pixelate(sizes) {
        var dpr = window.devicePixelRatio || 1
        var prefix = 'go4-px-' + Date.now().toString(36) + '-'
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        svg.setAttribute('aria-hidden', 'true')
        svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
        var filters = ''
        var decoding = []
        sizes.forEach(function (size, n) {
          var S = Math.max(2, Math.round(size * dpr))
          var w = S / dpr
          var T = Math.floor(S / 2)
          var c = document.createElement('canvas')
          c.width = c.height = S
          var ctx = c.getContext('2d')
          var img = ctx.createImageData(S, S)
          for (var j = 0; j < S; j++) {
            for (var i = 0; i < S; i++) {
              var k = (j * S + i) * 4
              img.data[k] = Math.round(255 * (0.5 + (T - i) / S))
              img.data[k + 1] = Math.round(255 * (0.5 + (T - j) / S))
              img.data[k + 3] = 255
            }
          }
          ctx.putImageData(img, 0, 0)
          var url = c.toDataURL()
          var pre = new Image()
          pre.src = url
          if (pre.decode) decoding.push(pre.decode().catch(function () {}))
          filters +=
            '<filter id="' + prefix + n + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
            '<feImage href="' + url + '" x="0" y="0" width="' + w + '" height="' + w + '" preserveAspectRatio="none"/>' +
            '<feTile result="map"/>' +
            '<feDisplacementMap in="SourceGraphic" in2="map" scale="' + w + '" xChannelSelector="R" yChannelSelector="G"/>' +
            '</filter>'
        })
        svg.innerHTML = filters
        document.body.appendChild(svg)
        return {
          ready: Promise.all(decoding),
          run: function (el, stepMs, onStep, done) {
            var start
            var last = -1
            function frame(now) {
              if (start === undefined) start = now
              var t = now - start
              var i = Math.floor(t / stepMs)
              if (i > last + 1 && t < sizes.length * stepMs * 2) i = last + 1
              if (i >= sizes.length) return done()
              if (i !== last) {
                last = i
                el.style.filter = 'url(#' + prefix + i + ')'
                onStep(i)
              }
              requestAnimationFrame(frame)
            }
            requestAnimationFrame(frame)
          },
          remove: function () {
            svg.remove()
          },
        }
      }`;
