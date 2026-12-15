const tau = Math.PI * 2
const bend = (z) =>
  0.7 * Math.sin(Math.PI * z - 0.7) + 0.18 * Math.sin(tau * z) + 0.22 * Math.sin(z * 2.2)
export const clamp = (n) => Math.max(0, Math.min(1, n))
export const ease = (n) => {
  const t = clamp(n)
  return t * t * (3 - 2 * t)
}

// Project a road, its surroundings and the coming waypoints from one moving
// viewpoint. A unit of forward travel is the distance between two stops.
export function drawRoute(ctx, w, h, cam, labels, labelOpacity = 1) {
  const narrow = w < 760
  const intro = 1 - ease(cam * 1.7)
  const side = Math.cos(Math.PI * cam)
  const horizon = h * ((narrow ? 0.69 : 0.423) + intro * (narrow ? 0.115 : 0.295))
  const sweep = narrow ? 0.68 : 1
  const eye = bend(cam)
  const center = w * (0.5 - intro * (narrow ? 0 : 0.145))
  const bank = 0.035 * Math.sin(cam * Math.PI)
  function project(distance) {
    const depth = 1 / (distance + 0.18)
    const z = cam + distance
    const turn = 0.12 * (bend(z) - eye) * depth + (0.168 * side * distance) / (distance + 0.24)
    const x = center + w * sweep * turn
    const y = horizon + h * (0.112 + 0.006 * Math.sin(z * tau)) * depth + (x - center) * bank
    return { x, y, depth, z }
  }
  ctx.clearRect(0, 0, w, h)
  const ahead = project(1)
  const light = ctx.createRadialGradient(ahead.x, ahead.y, 0, ahead.x, ahead.y, w * 0.37)
  light.addColorStop(0, 'rgba(166,201,100,.16)')
  light.addColorStop(0.4, 'rgba(116,158,55,.045)')
  light.addColorStop(1, 'rgba(80,110,23,0)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, w, h)

  // Sparse lights fixed in world space slide past at different speeds.
  ctx.fillStyle = '#e9f1df'
  for (let i = 0; i < 260; i++) {
    const d = (((i * 0.13873 - cam) % 3) + 3) % 3
    const p = project(d)
    const x = p.x + w * 0.78 * Math.sin(i * 295.3) * p.depth
    const y = horizon - h * 0.72 * (Math.sin(i * 222.6) * 0.5 + 0.43) * p.depth
    const r = Math.min(2.5, p.depth * 0.87)
    ctx.globalAlpha = 0.46 * Math.min(1, d * 6, 3 - d)
    ctx.fillRect(x, y, r, r)
  }
  ctx.globalAlpha = 1

  // A bank of dots and wire contours makes the motion readable even at the
  // edge of the viewport. Sample evenly across screen space for distant rows.
  const range = narrow ? 26 : 55
  const step = 0.038
  for (let i = 0; i < range; i++) {
    const d = step * (i + 1 - ((cam / step) % 1))
    const p = project(d)
    const spacing = Math.max(4, w * 0.012 * p.depth)
    const fade = clamp(1 - i / range) * clamp(d * 22)
    ctx.strokeStyle = 'rgba(192,207,200,' + 0.15 * fade + ')'
    ctx.fillStyle = 'rgba(219,225,222,' + 0.5 * fade + ')'
    ctx.lineWidth = 0.7
    ctx.beginPath()
    const size = Math.min(2.2, 0.84 * p.depth)
    for (let j = Math.floor(-p.x / spacing); j <= (w - p.x) / spacing + 1; j++) {
      const x = p.x + j * spacing
      const v = j * 0.012
      const rise = clamp((Math.abs(v) - 0.07) * 3.6)
      const ridge = 0.064 + 0.035 * Math.cos(v * 15 + p.z * 3) + 0.027 * Math.sin(v * 7 - p.z * 6)
      const y = p.y - h * p.depth * rise * ridge + (x - p.x) * bank
      ctx.lineTo(x, y)
      if (Math.abs(j) > 4) ctx.fillRect(x, y, size, size)
    }
    ctx.stroke()
  }

  const path = []
  for (let i = 0; i <= 155; i++) {
    const d = 3.6 * (i / 155) ** 2
    path.push(project(d))
  }
  function strand(offset, weight, color, twist = 0) {
    ctx.beginPath()
    for (const p of path) {
      const t = p.z * 98 + twist
      ctx.lineTo(
        p.x + p.depth * (offset * w * 0.001 + (twist ? Math.sin(t) * 0.67 : 0)),
        p.y + (twist ? Math.cos(t) * 0.44 * p.depth : 0),
      )
    }
    ctx.lineWidth = weight
    ctx.strokeStyle = color
    ctx.stroke()
  }
  for (const sign of [-1, 1]) {
    strand(sign * 26, 1, 'rgba(200,214,192,.36)')
    strand(sign * 23, 0.7, 'rgba(224,255,186,.19)')
    for (let i = 0; i < 34; i++) {
      const d = 0.07 * (i + 1 - ((cam / 0.07) % 1))
      const p = project(d)
      const r = Math.min(3, p.depth * 0.78)
      ctx.fillStyle = 'rgba(216,255,145,' + clamp(1.2 - d * 0.6) + ')'
      ctx.beginPath()
      ctx.arc(p.x + sign * w * 0.026 * p.depth, p.y, r, 0, tau)
      ctx.fill()
    }
  }
  ctx.lineCap = 'round'
  strand(0, 19, 'rgba(172,255,57,.035)')
  strand(0, 9, 'rgba(182,255,76,.09)')
  strand(0, 3, 'rgba(178,246,38,.52)')
  strand(0, 1.6, '#c4ff32', Math.PI)
  strand(0, 1.1, '#eaffb3', tau)
  // Advance through a series of illuminated hoops attached to the guide.
  for (let stop = labels.length - 1; stop >= 1; stop--) {
    const d = stop - cam
    if (d <= -0.14 || d > 2.15) continue
    const p = project(d)
    const r = Math.min(w, h) * 0.091 * p.depth
    const fade = clamp((d + 0.08) * 6) * clamp((2.15 - d) * 1.8) * (1 - intro * 0.9)
    ctx.globalAlpha = fade
    ctx.strokeStyle = 'rgba(202,255,94,.46)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(p.x, p.y - r, r, 0, tau)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(226,255,183,.19)'
    ctx.beginPath()
    ctx.arc(p.x, p.y - r, r * 1.08, 0, tau)
    ctx.stroke()
    ctx.fillStyle = '#d3ff66'
    ctx.beginPath()
    ctx.arc(p.x, p.y - r * 2, 3.5, 0, tau)
    ctx.fill()
    if (d > 0.15 && d < 1.5 && !narrow) {
      ctx.globalAlpha = fade * ease((d - 0.54) * 4) * ease((1.5 - d) * 3) * (1 - intro) * labelOpacity
      ctx.textAlign = 'center'
      ctx.font = '500 ' + Math.min(17, 11 + p.depth * 2) + 'px Plex,monospace'
      ctx.fillText(labels[stop].toUpperCase(), p.x, p.y - r * 2 - 18)
    }
  }
  ctx.globalAlpha = 1
}
