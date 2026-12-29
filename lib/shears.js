const clamp = (v, min, max) => (v < min ? min : v > max ? max : v)
const lerp = (a, b, t) => a + (b - a) * t
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2)

/* ------------------------------------------------------------------------
     Silver-halide monochrome film grain generator (cached offscreen canvas)
     ------------------------------------------------------------------------ */
export function createGrainCanvas(size) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(size, size)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(Math.random() * 255)
    d[i] = v
    d[i + 1] = v
    d[i + 2] = v
    d[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return c
}

function drawBackdrop(ctx, w, h, light, grain, frameCount) {
  ctx.save()
  // Base studio cyclorama gradient
  const cx = w * 0.5
  const cy = h * 0.46
  const maxR = Math.hypot(w, h) * 0.62
  const grad = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR)
  if (light) {
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.45, '#f3f2ee')
    grad.addColorStop(0.82, '#e5e3dc')
    grad.addColorStop(1, '#d3d0c7')
  } else {
    grad.addColorStop(0, '#232323')
    grad.addColorStop(0.42, '#121212')
    grad.addColorStop(0.78, '#080808')
    grad.addColorStop(1, '#030303')
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Subtle film grain overlay shifted every 2 frames
  if (grain) {
    const ox = ((frameCount * 37) % grain.width) | 0
    const oy = ((frameCount * 53) % grain.height) | 0
    ctx.globalAlpha = light ? 0.028 : 0.042
    ctx.globalCompositeOperation = light ? 'multiply' : 'screen'
    const pattern = ctx.createPattern(grain, 'repeat')
    if (pattern) {
      ctx.translate(-ox, -oy)
      ctx.fillStyle = pattern
      ctx.fillRect(ox, oy, w, h)
    }
  }
  ctx.restore()
}

/* ========================================================================
     ENGINE 1: PRECISION JAPANESE BARBER SHEARS & FALLING HAIR LOCK
     ======================================================================== */
export function createScissorsEngine() {
  let strands = []
  let falling = []
  let sparks = []
  let seededW = 0
  let seededH = 0
  let cutIndexDone = 0
  let lastTime = 0

  function seedHair(w, h) {
    seededW = w
    seededH = h
    strands = []
    falling = []
    sparks = []
    cutIndexDone = 0

    const lockW = Math.min(w * 0.24, Math.max(130, h * 0.23))
    const count = 112
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1) // 0..1 across lock
      // Slight bell-curve clustering like a real gathered lock
      const spread = (u - 0.5) * 2
      const xNorm = spread * (0.86 + 0.14 * Math.abs(spread))
      const jitter = (Math.sin(i * 12.9898) * 43758.5453) % 1
      const r = Math.abs(jitter)
      strands.push({
        u,
        xOffset: xNorm * lockW * 0.5 + (r - 0.5) * 4.5,
        thickness: 0.65 + Math.pow(r, 1.4) * 1.45,
        tone: 0.14 + Math.sin(u * Math.PI) * 0.25 + (r - 0.5) * 0.28,
        wavePhase: r * Math.PI * 2 + u * 2.1,
        waveAmp: 4 + r * 9,
        extraLen: (r - 0.35) * lockW * 0.38,
        cut: false,
        cutAt: 0,
      })
    }
    // Back-to-front depth variation
    strands.sort((a, b) => a.tone - b.tone)
  }

  function reset(w, h) {
    seedHair(w, h)
    lastTime = 0
  }

  function drawMetallicBlade(ctx, length, isUpper, light, glintPos) {
    ctx.save()
    // Blade silhouette (tapered Japanese convex sword blade)
    ctx.beginPath()
    const sgn = isUpper ? -1 : 1
    ctx.moveTo(-length * 0.04, sgn * 1)
    ctx.lineTo(length * 0.96, sgn * 0.8)
    // Precision rounded tip
    ctx.quadraticCurveTo(length * 1.01, sgn * 1.6, length * 0.98, sgn * 6.5)
    // Convex spine curve back toward pivot
    ctx.bezierCurveTo(length * 0.72, sgn * 17.5, length * 0.32, sgn * 22.5, -length * 0.05, sgn * 18.5)
    ctx.quadraticCurveTo(-length * 0.14, sgn * 9, -length * 0.04, sgn * 1)
    ctx.closePath()

    // Brushed stainless/cobalt metallic body gradient
    const bg = ctx.createLinearGradient(0, sgn * 22, 0, 0)
    if (isUpper) {
      bg.addColorStop(0, light ? '#252525' : '#444446')
      bg.addColorStop(0.28, light ? '#76767a' : '#c8c9cc')
      bg.addColorStop(0.55, light ? '#bdbdc2' : '#7c7d82')
      bg.addColorStop(0.84, light ? '#48484c' : '#e9e9eb')
      bg.addColorStop(1, light ? '#f8f8f8' : '#ffffff')
    } else {
      bg.addColorStop(0, light ? '#1a1a1c' : '#222224')
      bg.addColorStop(0.38, light ? '#4c4c50' : '#78797d')
      bg.addColorStop(0.75, light ? '#8d8d92' : '#a8a9ae')
      bg.addColorStop(1, light ? '#d8d8dc' : '#dedee2')
    }
    ctx.fillStyle = bg
    ctx.fill()

    // Clip interior for brushed steel bevel & traveling specular sheen
    ctx.save()
    ctx.clip()

    // Subtle hollow-ground fuller groove
    ctx.beginPath()
    ctx.moveTo(length * 0.08, sgn * 8.5)
    ctx.quadraticCurveTo(length * 0.45, sgn * 11, length * 0.86, sgn * 4.5)
    ctx.strokeStyle = isUpper
      ? light
        ? 'rgba(255,255,255,0.34)'
        : 'rgba(20,20,22,0.45)'
      : 'rgba(0,0,0,0.35)'
    ctx.lineWidth = 4.5
    ctx.stroke()

    // Razor honed micro-bevel line right along the cutting edge
    ctx.beginPath()
    ctx.moveTo(-length * 0.02, sgn * 1.4)
    ctx.lineTo(length * 0.97, sgn * 1.3)
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'
    ctx.lineWidth = isUpper ? 2.4 : 1.5
    ctx.stroke()

    // Traveling specular glint flash
    if (glintPos >= -0.2 && glintPos <= 1.2) {
      const gx = glintPos * length
      const sg = ctx.createLinearGradient(gx - 38, sgn * 24, gx + 38, 0)
      sg.addColorStop(0, 'rgba(255,255,255,0)')
      sg.addColorStop(0.5, 'rgba(255,255,255,0.78)')
      sg.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = sg
      ctx.fillRect(gx - 50, -30, 100, 60)
    }

    // Fine longitudinal steel brushing lines
    ctx.strokeStyle = isUpper ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'
    ctx.lineWidth = 1
    for (let y = 3; y <= 18; y += 3.2) {
      ctx.beginPath()
      ctx.moveTo(0, sgn * y)
      ctx.lineTo(length * 0.9, sgn * (y * 0.55))
      ctx.stroke()
    }
    ctx.restore()

    // Crisp metallic outline
    ctx.strokeStyle = light ? 'rgba(18,18,18,0.65)' : 'rgba(245,245,245,0.28)'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.restore()
  }

  function drawHandle(ctx, scale, isUpper, light) {
    ctx.save()
    const sgn = isUpper ? -1 : 1
    // Offset ergonomic crane shank
    const shankGrad = ctx.createLinearGradient(-scale * 0.72, sgn * scale * 0.36, 0, 0)
    if (isUpper) {
      shankGrad.addColorStop(0, light ? '#2d2d30' : '#56565a')
      shankGrad.addColorStop(0.45, light ? '#8e8e94' : '#d9d9dd')
      shankGrad.addColorStop(0.75, light ? '#38383c' : '#6c6c70')
      shankGrad.addColorStop(1, light ? '#a8a8ae' : '#ececef')
    } else {
      shankGrad.addColorStop(0, light ? '#222224' : '#3a3a3d')
      shankGrad.addColorStop(0.5, light ? '#6e6e72' : '#9c9da2')
      shankGrad.addColorStop(1, light ? '#2e2e30' : '#525357')
    }

    ctx.beginPath()
    if (isUpper) {
      // Longer finger shank
      ctx.moveTo(-scale * 0.04, -scale * 0.08)
      ctx.bezierCurveTo(
        -scale * 0.24,
        -scale * 0.14,
        -scale * 0.44,
        -scale * 0.22,
        -scale * 0.6,
        -scale * 0.24,
      )
      ctx.lineTo(-scale * 0.56, -scale * 0.15)
      ctx.bezierCurveTo(
        -scale * 0.38,
        -scale * 0.12,
        -scale * 0.18,
        -scale * 0.04,
        -scale * 0.02,
        scale * 0.03,
      )
    } else {
      // Slightly offset ergonomic thumb shank
      ctx.moveTo(-scale * 0.04, scale * 0.08)
      ctx.bezierCurveTo(
        -scale * 0.2,
        scale * 0.16,
        -scale * 0.36,
        scale * 0.26,
        -scale * 0.48,
        scale * 0.31,
      )
      ctx.lineTo(-scale * 0.43, scale * 0.21)
      ctx.bezierCurveTo(
        -scale * 0.28,
        scale * 0.14,
        -scale * 0.14,
        scale * 0.06,
        -scale * 0.01,
        -scale * 0.01,
      )
    }
    ctx.closePath()
    ctx.fillStyle = shankGrad
    ctx.fill()
    ctx.strokeStyle = light ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 0.9
    ctx.stroke()

    // Finger ring (true hollow ring with even-odd path)
    const rx = isUpper ? -scale * 0.72 : -scale * 0.57
    const ry = isUpper ? -scale * 0.24 : scale * 0.31
    const rot = isUpper ? 0.18 : -0.35
    const oxR = scale * (isUpper ? 0.165 : 0.155)
    const oyR = scale * (isUpper ? 0.122 : 0.12)
    const ixR = oxR * 0.66
    const iyR = oyR * 0.62

    ctx.save()
    ctx.translate(rx, ry)
    ctx.rotate(rot)

    ctx.beginPath()
    ctx.ellipse(0, 0, oxR, oyR, 0, 0, Math.PI * 2)
    ctx.ellipse(0, 0, ixR, iyR, 0, 0, Math.PI * 2)
    const rg = ctx.createLinearGradient(-oxR, -oyR, oxR, oyR)
    rg.addColorStop(0, light ? '#1f1f21' : '#f2f2f4')
    rg.addColorStop(0.32, light ? '#85858a' : '#8e8f94')
    rg.addColorStop(0.65, light ? '#d2d2d6' : '#d8d9dd')
    rg.addColorStop(1, light ? '#2b2b2e' : '#3a3a3d')
    ctx.fillStyle = rg
    ctx.fill('evenodd')

    // Specular inner rim light
    ctx.beginPath()
    ctx.ellipse(0, 0, ixR + 0.5, iyR + 0.5, 0, Math.PI * 1.1, Math.PI * 1.85)
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'
    ctx.lineWidth = 1.6
    ctx.stroke()

    // Matte black silicone finger-insert cushion inside ring
    ctx.beginPath()
    ctx.ellipse(0, 0, ixR * 0.99, iyR * 0.99, 0, 0, Math.PI * 2)
    ctx.ellipse(0, 0, ixR * 0.8, iyR * 0.78, 0, 0, Math.PI * 2)
    ctx.fillStyle = light ? 'rgba(18,18,18,0.88)' : 'rgba(16,16,18,0.92)'
    ctx.fill('evenodd')

    ctx.beginPath()
    ctx.ellipse(0, 0, oxR, oyR, 0, 0, Math.PI * 2)
    ctx.strokeStyle = light ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.32)'
    ctx.lineWidth = 0.9
    ctx.stroke()

    // Authentic curved pinky rest tang on upper handle
    if (isUpper) {
      ctx.beginPath()
      ctx.moveTo(-oxR * 0.86, -oyR * 0.25)
      ctx.bezierCurveTo(-oxR * 1.48, -oyR * 0.35, -oxR * 1.62, -oyR * 1.35, -oxR * 2.08, -oyR * 1.25)
      ctx.lineCap = 'round'
      ctx.strokeStyle = rg
      ctx.lineWidth = scale * 0.04
      ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'
      ctx.lineWidth = 1.2
      ctx.stroke()
    }

    ctx.restore()
    ctx.restore()
  }

  function drawPivotScrew(ctx, r, light) {
    ctx.save()
    // Outer machined washer
    const outer = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 1.45)
    outer.addColorStop(0, '#ffffff')
    outer.addColorStop(0.55, '#88898e')
    outer.addColorStop(1, '#1e1e20')
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2)
    ctx.fillStyle = outer
    ctx.fill()

    // Dark tension collar groove
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2)
    ctx.fillStyle = '#18181a'
    ctx.fill()

    // Inner brushed cap
    const inner = ctx.createLinearGradient(-r, -r, r, r)
    inner.addColorStop(0, '#f4f4f6')
    inner.addColorStop(0.45, '#a0a1a6')
    inner.addColorStop(1, '#2f3034')
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2)
    ctx.fillStyle = inner
    ctx.fill()

    // Micro tension slot
    ctx.beginPath()
    ctx.moveTo(-r * 0.62, -r * 0.22)
    ctx.lineTo(r * 0.62, r * 0.22)
    ctx.strokeStyle = light ? 'rgba(0,0,0,0.72)' : 'rgba(15,15,17,0.82)'
    ctx.lineWidth = r * 0.18
    ctx.stroke()

    // Specular dot
    ctx.beginPath()
    ctx.arc(-r * 0.28, -r * 0.34, r * 0.22, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fill()
    ctx.restore()
  }

  function spawnCutBurst(cutX, cutY, zoneLeft, zoneRight, time) {
    let cutCount = 0
    for (let i = 0; i < strands.length; i++) {
      const s = strands[i]
      if (!s.cut && s.screenX >= zoneLeft && s.screenX <= zoneRight) {
        s.cut = true
        s.cutAt = time
        cutCount++
        falling.push({
          x: s.screenX,
          y: cutY + (Math.random() - 0.5) * 4,
          len: Math.max(48, s.bottomY - cutY),
          thickness: s.thickness,
          tone: s.tone,
          vx: (s.screenX - cutX) * 0.25 + (Math.random() - 0.42) * 34,
          vy: 28 + Math.random() * 55,
          rot: (Math.random() - 0.5) * 0.16,
          vrot: (Math.random() - 0.5) * 1.15,
          curviness: (Math.random() - 0.5) * 26,
          flutter: Math.random() * Math.PI * 2,
          alpha: 1,
        })
      }
    }
    // Subtle metallic micro-glint motes along the cut edge
    const sparkCount = Math.min(18, Math.max(6, Math.round(cutCount * 0.45)))
    for (let i = 0; i < sparkCount; i++) {
      sparks.push({
        x: lerp(zoneLeft, zoneRight, Math.random()),
        y: cutY + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 95,
        vy: (Math.random() - 0.35) * 75,
        life: 1,
        size: 0.9 + Math.random() * 1.8,
      })
    }
  }

  function render(ctx, w, h, p, time, light, grain, frameCount) {
    if (seededW !== w || seededH !== h || strands.length === 0) {
      seedHair(w, h)
    }
    const dt = lastTime === 0 ? 0.016 : clamp((time - lastTime) * 0.001, 0, 0.05)
    lastTime = time

    drawBackdrop(ctx, w, h, light, grain, frameCount)

    const cx = w * 0.5
    const cutY = h * 0.455
    const lockTop = -12
    const lockBottomBase = h * 0.64
    const shearScale = Math.min(w * 0.235, h * 0.28, 250)

    // Compute shear choreography: 3 weighted snips sweeping left-to-right across lock
    const snipWindows = [
      { s: 0.14, e: 0.34, xBias: -0.34, glint: 0.3 },
      { s: 0.38, e: 0.58, xBias: 0.02, glint: 0.55 },
      { s: 0.62, e: 0.82, xBias: 0.38, glint: 0.8 },
    ]

    let bladeAngle = 0.36 // radians half-open
    let offsetX = 0
    let offsetY = 0
    let glintPos = -1
    const lockHalfW = Math.min(w * 0.24, Math.max(130, h * 0.23)) * 0.5

    // Entry glide
    if (p < 0.14) {
      const t = easeOutCubic(p / 0.14)
      offsetX = lerp(w * 0.42, -lockHalfW * 0.65, t)
      offsetY = lerp(h * 0.16, 0, t)
      bladeAngle = lerp(0.46, 0.34, t)
    } else if (p < 0.84) {
      // Default holding position between snips
      let currentX = -lockHalfW * 0.65
      for (let i = 0; i < snipWindows.length; i++) {
        const sn = snipWindows[i]
        const targetX = sn.xBias * lockHalfW * 1.15
        if (p >= sn.s && p <= sn.e) {
          const u = (p - sn.s) / (sn.e - sn.s)
          if (u < 0.38) {
            // Move into position & open wider
            const k = easeInOutCubic(u / 0.38)
            const prevX = i === 0 ? -lockHalfW * 0.65 : snipWindows[i - 1].xBias * lockHalfW * 1.15
            currentX = lerp(prevX, targetX, k)
            bladeAngle = lerp(0.24, 0.4, k)
          } else if (u < 0.66) {
            // Sharp decisive closing snip!
            const k = Math.pow((u - 0.38) / 0.28, 1.85)
            currentX = targetX
            bladeAngle = lerp(0.4, 0.015, k)
            if (u > 0.56) {
              glintPos = ((u - 0.56) / 0.34) * 1.3 - 0.1
            }
            if (cutIndexDone === i && u >= 0.61) {
              cutIndexDone = i + 1
              const zLeft = i === 0 ? -1e6 : cx + lerp(-lockHalfW, lockHalfW, i / 3) - 6
              const zRight = i === 2 ? 1e6 : cx + lerp(-lockHalfW, lockHalfW, (i + 1) / 3) + 6
              spawnCutBurst(cx + currentX, cutY, zLeft, zRight, time)
            }
          } else {
            // Slight ease-open rebound
            const k = easeOutCubic((u - 0.66) / 0.34)
            currentX = targetX
            bladeAngle = lerp(0.015, 0.26, k)
            glintPos = ((u - 0.56) / 0.34) * 1.3 - 0.1
          }
          break
        } else if (p > sn.e) {
          currentX = targetX
          bladeAngle = 0.26
        }
      }
      offsetX = currentX
    } else {
      // Exit glide toward right
      const t = easeInOutQuart((p - 0.84) / 0.16)
      offsetX = lerp(snipWindows[2].xBias * lockHalfW * 1.15, w * 0.62, t)
      offsetY = lerp(0, h * 0.08, t)
      bladeAngle = lerp(0.26, 0.42, t)
    }

    // Draw soft horizontal cut-guideline (subtle studio editorial rule)
    ctx.save()
    ctx.globalAlpha = smoothstep(0.04, 0.18, p) * (1 - smoothstep(0.86, 1.0, p)) * 0.16
    ctx.strokeStyle = light ? '#111111' : '#f2f1ed'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 8])
    ctx.beginPath()
    ctx.moveTo(cx - lockHalfW * 1.75, cutY)
    ctx.lineTo(cx + lockHalfW * 1.75, cutY)
    ctx.stroke()
    ctx.restore()

    // Update and draw hair strands
    const swayT = time * 0.0014
    ctx.save()
    ctx.lineCap = 'round'

    for (let i = 0; i < strands.length; i++) {
      const s = strands[i]
      const baseX = cx + s.xOffset
      s.screenX = baseX
      const bottomY = lockBottomBase + s.extraLen
      s.bottomY = bottomY
      const activeEndY = s.cut ? cutY : bottomY

      // Realistic monochrome hair tonal sheen
      let shade
      if (light) {
        // Dark silk hair on white gallery paper
        shade = Math.round(lerp(18, 92, s.tone))
      } else {
        // Silver/charcoal illuminated strands on matte obsidian
        shade = Math.round(lerp(56, 224, s.tone))
      }

      const sway = Math.sin(swayT + s.wavePhase) * (s.cut ? 2.2 : s.waveAmp * 0.55)
      const midX = baseX + Math.sin(s.wavePhase) * s.waveAmp * 0.45 + sway * 0.4
      const endX = baseX + Math.cos(s.wavePhase * 0.8) * s.waveAmp * 0.75 + sway

      // Specular gloss gradient band across middle of hair lock
      const hg = ctx.createLinearGradient(0, lockTop, 0, cutY + 45)
      if (light) {
        hg.addColorStop(0, `rgb(${shade - 12},${shade - 12},${shade - 12})`)
        hg.addColorStop(
          0.55,
          `rgb(${Math.min(220, shade + 72)},${Math.min(220, shade + 72)},${Math.min(220, shade + 72)})`,
        )
        hg.addColorStop(0.85, `rgb(${shade},${shade},${shade})`)
        hg.addColorStop(
          1,
          `rgb(${Math.max(8, shade - 18)},${Math.max(8, shade - 18)},${Math.max(8, shade - 18)})`,
        )
      } else {
        hg.addColorStop(0, `rgba(${shade - 32},${shade - 32},${shade - 32},0.18)`)
        hg.addColorStop(0.45, `rgb(${shade},${shade},${shade})`)
        hg.addColorStop(
          0.7,
          `rgb(${Math.min(252, shade + 48)},${Math.min(252, shade + 48)},${Math.min(252, shade + 48)})`,
        )
        hg.addColorStop(
          1,
          `rgb(${Math.max(30, shade - 25)},${Math.max(30, shade - 25)},${Math.max(30, shade - 25)})`,
        )
      }

      ctx.strokeStyle = hg
      ctx.lineWidth = s.thickness
      ctx.beginPath()
      ctx.moveTo(baseX, lockTop)
      if (s.cut) {
        // Slight subtle spring recoil upward when freshly severed
        const since = clamp((time - s.cutAt) * 0.004, 0, 1)
        const recoil = Math.sin(since * Math.PI) * 5 * (1 - since)
        ctx.quadraticCurveTo(midX, activeEndY * 0.56, baseX + (midX - baseX) * 0.65, activeEndY - recoil)
      } else {
        ctx.bezierCurveTo(
          midX,
          activeEndY * 0.36,
          endX - sway * 0.2,
          activeEndY * 0.72,
          endX,
          activeEndY,
        )
      }
      ctx.stroke()
    }
    ctx.restore()

    // Update & draw falling severed hair strands
    ctx.save()
    ctx.lineCap = 'round'
    for (let i = falling.length - 1; i >= 0; i--) {
      const f = falling[i]
      f.flutter += dt * 4.2
      f.vy += 175 * dt // soft gravity
      f.vx *= 1 - 0.85 * dt
      f.vx += Math.sin(f.flutter) * 28 * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.rot += f.vrot * dt
      f.alpha -= dt * 0.36

      if (f.alpha <= 0 || f.y > h + 180) {
        falling.splice(i, 1)
        continue
      }
      const shade = light ? Math.round(lerp(20, 95, f.tone)) : Math.round(lerp(75, 232, f.tone))
      ctx.save()
      ctx.globalAlpha = clamp(f.alpha, 0, 1)
      ctx.translate(f.x, f.y)
      ctx.rotate(f.rot)
      ctx.strokeStyle = `rgb(${shade},${shade},${shade})`
      ctx.lineWidth = f.thickness
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(f.curviness, f.len * 0.5, f.curviness * 0.4, f.len)
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()

    // Draw tiny steel glint particles from snips
    ctx.save()
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i]
      sp.x += sp.vx * dt
      sp.y += sp.vy * dt
      sp.vy += 120 * dt
      sp.life -= dt * 2.1
      if (sp.life <= 0) {
        sparks.splice(i, 1)
        continue
      }
      ctx.globalAlpha = sp.life * 0.85
      ctx.fillStyle = light ? '#111111' : '#ffffff'
      ctx.beginPath()
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()

    // Draw articulated realistic Japanese barber shears
    // Pivot sits to the left of the cut spot so blades bridge across the cut line
    const pivotX = cx + offsetX - shearScale * 0.48
    const pivotY = cutY + offsetY

    ctx.save()
    ctx.translate(pivotX, pivotY)
    ctx.rotate(-0.085) // subtle editorial diagonal tilt

    // Soft studio drop shadow cast behind shears
    ctx.save()
    ctx.translate(10, 22)
    ctx.globalAlpha = light ? 0.14 : 0.45
    ctx.filter = 'blur(10px)'
    ctx.fillStyle = '#000000'
    ctx.beginPath()
    ctx.ellipse(shearScale * 0.2, 4, shearScale * 0.92, shearScale * 0.14, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Lower / back blade assembly
    ctx.save()
    ctx.rotate(bladeAngle * 0.95)
    drawHandle(ctx, shearScale, false, light)
    drawMetallicBlade(ctx, shearScale * 1.15, false, light, glintPos)
    ctx.restore()

    // Upper / front blade assembly
    ctx.save()
    ctx.rotate(-bladeAngle * 1.05)
    drawHandle(ctx, shearScale, true, light)
    drawMetallicBlade(ctx, shearScale * 1.15, true, light, glintPos)
    ctx.restore()

    // Tension pivot screw dead center
    drawPivotScrew(ctx, shearScale * 0.056, light)

    ctx.restore()
  }

  return {
    id: 'scissors',
    name: 'Haircut Shears',
    exitStyle: 'split',
    reset,
    render,
  }
}
