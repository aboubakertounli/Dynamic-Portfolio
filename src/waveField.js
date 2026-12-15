// The same painter runs on an OffscreenCanvas or a regular canvas. All time
// constants are based on the original 30 Hz response, independent of refresh rate.
export function createWaveField(canvas) {
  const ctx = canvas.getContext('2d')
  let w,
    h,
    dots,
    columns,
    previous = 0,
    clock = 0
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    tailX = 0,
    tailY = 0
  let active = false,
    force = 0,
    pulse = 0,
    frame = 0
  function resize(width, height, ratio) {
    w = width
    h = height
    canvas.width = w * ratio
    canvas.height = h * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.lineWidth = 0.78
    const step = Math.max(7, w / 160)
    // Cache the stationary phases. Each row needs just four trig evaluations
    // per frame, with angle addition doing the rest of the work.
    columns = []
    for (let a = -step; a < w + step; a += step) {
      const u = a / w
      columns.push({
        a,
        s: Math.sin(u * 5.45),
        c: Math.cos(u * 5.45),
        s2: Math.sin(u * 8.6),
        c2: Math.cos(u * 8.6),
      })
    }
    dots = new Path2D()
    for (let a = 8; a < w; a += 22) for (let b = 8; b < h; b += 22) dots.rect(a, b, 1.35, 1.35)
  }

  function draw(dt) {
    clock += dt * 0.0002
    const follow = 1 - 0.68 ** (dt * 0.03)
    const trail = 1 - 0.885 ** (dt * 0.03)
    x += (tx - x) * follow
    y += (ty - y) * follow
    tailX += (x - tailX) * trail
    tailY += (y - tailY) * trail
    force += ((active ? 1 : 0) - force) * (1 - 0.88 ** (dt * 0.03))
    pulse *= 0.945 ** (dt * 0.03)
    const radius = Math.min(w * 0.38, 230) + pulse * 70
    const inv = 1 / (radius * radius)
    const interacting = force > 0.01
    let sx, sy
    function warp(a, b) {
      const u = a - x,
        v = b - y
      const falloff = 1 - (u * u + v * v) * inv
      if (falloff <= 0) {
        sx = a
        sy = b
        return
      }
      const strength = force * falloff * falloff
      const bend = strength * (1.5 + pulse)
      sx = a + u * bend + ((x - tailX) * 0.25 - v * 0.46) * strength
      sy = b + v * bend + ((y - tailY) * 0.25 + u * 0.46) * strength
    }
    ctx.clearRect(0, 0, w, h)
    let ink
    if (interacting) {
      const tint = ctx.createRadialGradient(x, y, 0, x, y, radius)
      tint.addColorStop(0, 'rgba(200,255,84,' + 0.16 * force + ')')
      tint.addColorStop(0.55, 'rgba(182,253,64,' + 0.06 * force + ')')
      tint.addColorStop(1, 'transparent')
      ctx.fillStyle = tint
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
      ink = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.45)
      ink.addColorStop(0, 'rgba(221,255,147,' + (0.105 + force * 0.64) + ')')
      ink.addColorStop(0.55, 'rgba(206,253,117,' + (0.1 + force * 0.32) + ')')
      ink.addColorStop(1, 'rgba(208,216,204,.115)')
    }
    ctx.strokeStyle = ink || 'rgba(208,216,204,.115)'
    ctx.beginPath()
    const phase = 0.22 * Math.sin(clock) - 1.15
    for (let line = 0; line < 69; line++) {
      const k = line / 68 - 0.5
      const a1 = phase + k * 2.7,
        a2 = clock * 0.63 + k * 2.7
      const s = Math.sin(a1) * 0.265,
        c = Math.cos(a1) * 0.265
      const s2 = Math.sin(a2) * 0.062,
        c2 = Math.cos(a2) * 0.062
      const base = 0.49 + k * 0.94
      for (const col of columns) {
        const a = col.a
        const b = h * (base + col.s * c + col.c * s + col.s2 * c2 + col.c2 * s2)
        if (interacting && Math.abs(a - x) < radius) warp(a, b)
        else {
          sx = a
          sy = b
        }
        if (a < 0) ctx.moveTo(sx, sy)
        else ctx.lineTo(sx, sy)
      }
    }
    ctx.stroke()
    ctx.fillStyle = ink || 'rgba(227,229,216,.18)'
    if (!interacting) ctx.fill(dots)
    else {
      ctx.beginPath()
      for (let a = 8; a < w; a += 22)
        for (let b = 8; b < h; b += 22) {
          warp(a, b)
          ctx.rect(sx, sy, 1.35, 1.35)
        }
      ctx.fill()
    }
  }
  function tick(now) {
    frame = requestAnimationFrame(tick)
    const dt = now - previous
    // The slow ambient drift needs fewer repaints. Track the display on input.
    const settled = !active
      ? force < 0.01
      : force > 0.995 && pulse < 0.005 && Math.abs(tx - tailX) + Math.abs(ty - tailY) < 0.25
    if (settled && dt < 25) return
    previous = now
    draw(Math.min(dt, 64))
  }
  return function update(event) {
    switch (event.type) {
      case 'resize':
        resize(event.width, event.height, event.ratio)
        draw(0)
        break
      case 'move':
        tx = event.x
        ty = event.y
        if (!active && force < 0.01) {
          x = tailX = tx
          y = tailY = ty
        }
        active = true
        if (event.press) pulse = 1
        break
      case 'leave':
        active = false
        break
      case 'start':
        if (!frame) frame = requestAnimationFrame(tick)
        break
      case 'stop':
        cancelAnimationFrame(frame)
        frame = 0
        break
    }
  }
}
