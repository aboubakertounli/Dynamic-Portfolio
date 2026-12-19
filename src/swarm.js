// Coordinates are relative to each site's 800 × 450 homepage preview.
// One column per cursor, one row per trip from the edge of the stage.
const board = [
  [5, 9, 48, 48, 'logo'], [697, 69, 97, 34, 'menu'], [3, 63, 240, 44, 'h1'],
  [342, 130, 458, 320, 'img'], [31, 153, 146, 24, 'span'],
  [28, 222, 220, 47, 'h2'], [724, 19, 55, 28, 'login'], [53, 22, 60, 24, 'link'],
  [29, 271, 238, 43, 'em'], [0, 111, 796, 10, 'rule'],
  [28, 318, 265, 40, 'text'], [29, 416, 125, 24, 'button'], [32, 403, 277, 13, 'rule'],
  [230, 416, 80, 24, 'label'], [0, 442, 342, 8, 'footer'],
]

const layouts = {
  sample: board,
  'azure-cicd': board,
  'aws-microservices': board,
  'k8s-healing': board,
}

const agents = [
  ['ORION', '#19edff', 22, 72], ['VEGA', '#ff36c8', 775, 64],
  ['NOVA', '#83ff42', 30, 384], ['LYRA', '#ffbd22', 760, 349],
  ['ECHO', '#ab8aff', 406, 438],
]
const round = 2.55
const finish = 3 * round
const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t))
const arrival = i => Math.floor(i / 5) * round + 1.52 + (i % 5) * .15
const center = ([x, y, w, h]) => [x + w * .45, y + h * .48]

function arc(a, b, t, bend) {
  const u = ease(t)
  const lift = 4 * u * (1 - u) * bend
  return [
    Math.max(4, Math.min(796, a[0] + (b[0] - a[0]) * u + lift * .48)),
    Math.max(1, Math.min(450, a[1] + (b[1] - a[1]) * u - lift)),
  ]
}

function position(parts, agent, time) {
  const [, , x, y] = agents[agent]
  const dock = [x, y]
  const trip = Math.min(2, Math.max(0, Math.floor(time / round)))
  const index = trip * 5 + agent
  const local = time - trip * round - agent * .15
  const goal = center(parts[index])
  const bend = (agent % 2 ? -1 : 1) * (65 + 11 * agent)
  if (time < finish) {
    const start = trip ? center(parts[index - 5]) : [400, 218]
    if (local < .58) return arc(start, dock, local / .58, bend)
    return arc(dock, goal, (local - .58) / .94, -bend)
  }
  // The crew checks the main action together, then visits individual elements.
  const elapsed = time - finish
  const [cx, cy] = center(parts[11])
  const angle = (agent * 2 / 5 + 1.12) * Math.PI
  const ring = [cx + Math.cos(angle) * 87, cy + Math.sin(angle) * 62]
  if (elapsed < 1.85) return arc(goal, ring, elapsed / .72, bend * .5)
  const review = (elapsed - 1.85) / 2.25
  const pass = Math.floor(review)
  const target = n => center(parts[(agent + 2 * n) % 5 + (n % 3) * 5])
  return arc(pass ? target(pass - 1) : ring, target(pass), (review - pass) * 1.9, bend * .65)
}

function box(ctx, x, y, w, h, color, radius = 4) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  ctx.fill()
}

function line(ctx, a, b, stroke, width = 1) {
  ctx.strokeStyle = stroke
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(...a)
  ctx.lineTo(...b)
  ctx.stroke()
}

function label(ctx, text, x, y, color, size = 14) {
  ctx.fillStyle = color
  ctx.font = 'bold ' + size + 'px Plex, monospace'
  ctx.fillText(text, x, y)
}

function drawCursor(ctx, parts, agent, time, status, compact, occupied) {
  const [name, color] = agents[agent]
  const [x, y] = position(parts, agent, time)
  ctx.save()
  const trail = Array.from({ length: 15 }, (_, j) => position(parts, agent, time - j * .023))
  for (let j = 1; j < trail.length; j++) {
    ctx.globalAlpha = (1 - j / trail.length) * clamp((finish + 8.6 - time) * 2)
    line(ctx, trail[j - 1], trail[j], color, 3 * ctx.globalAlpha)
  }
  ctx.globalAlpha = clamp((finish + 8.6 - time) * 2)
  ctx.translate(x, y)
  const flip = x > 625
  ctx.save()
  ctx.scale(flip ? -1 : 1, 1)
  ctx.shadowColor = color
  ctx.shadowBlur = 10
  ctx.strokeStyle = '#061426'
  ctx.lineWidth = 1.6
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(9, 27)
  ctx.lineTo(14, 15)
  ctx.lineTo(26, 11)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
  const text = compact || status === 'checking' ? name : name + ' ' + status
  const size = compact ? 20 : 14
  const width = text.length * size * .61 + 15
  // Keep the tags inside the preview and clear of the status panel and one another.
  const offset = Math.min(818 - width - x, flip ? -width - 19 : 19)
  const candidates = [22, -35, 56, -69, 90, -103]
  const top = candidates.find(dy => {
    const left = x + offset, edge = y + dy
    return edge >= 0 && edge + size + 9 <= 490 && occupied.every(([l,t,r,b]) =>
      left >= r || left + width <= l || edge >= b || edge + size + 9 <= t)
  }) ?? (y > 406 ? -35 : 22)
  occupied.push([x + offset - 4, y + top - 4, x + offset + width + 4, y + top + size + 13])
  ctx.shadowColor = color
  ctx.shadowBlur = 8
  box(ctx, offset, top, width, size + 9, color, 6)
  ctx.shadowBlur = 0
  label(ctx, text, offset + 7, top + size + 1, '#051022', size)
  ctx.restore()
}

function frame(ctx, part, color, progress) {
  const [x, y, w, h] = part
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, w, h)
  ctx.fillStyle = color + '28'
  ctx.fillRect(x, y, w, h)
  line(ctx, [x, y + h * progress], [x + w, y + h * progress], color, 3)
  for (const px of [x, x + w]) for (const py of [y, y + h]) box(ctx, px - 3, py - 3, 6, 6, color, 1)
  ctx.restore()
}

function drawPanel(ctx, time, completed, statuses, compact) {
  const checking = time >= finish
  const testing = checking && time < finish + 1.85
  const accent = testing ? '#ff6584' : '#3decff'
  const ink = '#e4efff'
  ctx.save()
  ctx.translate(594, compact ? 424 : 307)
  ctx.shadowBlur = 20
  ctx.shadowColor = '#0009'
  box(ctx, 0, 0, 234, compact ? 71 : 185, '#081526f5', 10)
  ctx.shadowBlur = 0
  ctx.strokeStyle = accent + '99'
  ctx.lineWidth = 1
  ctx.stroke()
  label(ctx, 'SWARM / CTRL', 13, 23, ink, compact ? 20 : 16)
  label(ctx, completed + '/15', 168, 23, accent, compact ? 18 : 15)
  box(ctx, 13, 34, 208, 4, '#203146')
  if (completed) box(ctx, 13, 34, 208 * completed / 15, 4, accent)
  if (!compact) {
    agents.forEach(([name, color], i) => {
      const y = 59 + i * 21
      box(ctx, 13, y - 9, 7, 7, color)
      label(ctx, name, 26, y, color, 13)
      label(ctx, statuses[i], 89, y, ink, 13)
    })
    line(ctx, [12, 153], [222, 153], '#365069')
  }
  label(ctx, testing ? 'Checking main action' : checking ? 'Reviewing layout' : 'Rebuilding page', 13, compact ? 61 : 175, accent, compact ? 17 : 14)
  ctx.restore()
}

function makePage(image, parts, solidBackground) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 900
  const ctx = canvas.getContext('2d')
  const scale = Math.max(canvas.width / image.width, canvas.height / image.height)
  const w = image.width * scale, h = image.height * scale
  ctx.drawImage(image, (1600 - w) / 2, (900 - h) / 2, w, h)

  const blank = document.createElement('canvas')
  blank.width = canvas.width
  blank.height = canvas.height
  const base = blank.getContext('2d')
  base.drawImage(canvas, 0, 0)
  for (const [x, y, width, height, tag] of parts) {
    // Photo backgrounds need explicit drop zones. Only flat colors can
    // be extended from the page margin without smearing the artwork.
    if (!solidBackground || tag === 'img') {
      base.fillStyle = '#172331'
      base.fillRect(2 * x, 2 * y, 2 * width, 2 * height)
      base.strokeStyle = '#557086'
      base.lineWidth = 2
      base.setLineDash([8, 7])
      base.strokeRect(2 * x + 4, 2 * y + 4, 2 * width - 8, 2 * height - 8)
      continue
    }
    const sampleY = tag === 'rule' ? 2 * y - 6 : 2 * y
    base.drawImage(canvas, 0, sampleY, 6, tag === 'rule' ? 2 : 2 * height,
      x * 2, y * 2, width * 2, height * 2)
  }
  return { canvas, blank }
}

function drawPage(ctx, page, parts, time) {
  if (time >= finish) {
    ctx.drawImage(page.canvas, 0, 0, 800, 450)
    return
  }
  ctx.drawImage(page.blank, 0, 0, 800, 450)
  parts.forEach(([x, y, w, h], i) => {
    if (time >= arrival(i)) {
      ctx.drawImage(page.canvas, x * 2, y * 2, w * 2, h * 2, x, y, w, h)
    }
  })
}

function drawWork(ctx, page, parts, i, time) {
  const color = agents[i][1]
  if (time >= finish) {
    const review = (time - finish - 1.85) / 2.25
    if (review < 0) {
      const target = center(parts[11])
      line(ctx, position(parts, i, time), target, color, 2)
      if (!i) {
        const pulse = (time - finish) % .6
        ctx.beginPath()
        ctx.arc(...target, 24 + pulse * 63, 0, 2 * Math.PI)
        ctx.strokeStyle = '#ff345c'
        ctx.lineWidth = 3
        ctx.stroke()
        frame(ctx, parts[11], '#ff345c', pulse / .6)
      }
      return 'checking'
    }
    const pass = Math.floor(review)
    const part = parts[(i + 2 * pass) % 5 + pass % 3 * 5]
    const progress = (review - pass - .53) / .47
    if (progress < 0) return 'navigating'
    frame(ctx, part, color, progress)
    return 'scan <' + part[4] + '>'
  }
  const index = Math.floor(time / round) * 5 + i
  const part = parts[index]
  const [x, y, w, h, tag] = part
  const remaining = arrival(index) - time
  if (remaining > .94) return 'fetching'
  if (remaining <= 0) {
    if (remaining > -.4) frame(ctx, part, color, -remaining / .4)
    return 'placed <' + tag + '>'
  }
  const [px, py] = position(parts, i, time)
  const scale = 1 - .76 * ease(remaining / .94)
  const left = px - w * .45 * scale
  const top = py - h * .48 * scale
  ctx.drawImage(page.canvas, x * 2, y * 2, w * 2, h * 2, left, top, w * scale, h * scale)
  frame(ctx, [left, top, w * scale, h * scale], color, 1 - remaining / .94)
  return 'build <' + tag + '>'
}

export function createSwarm(image, project) {
  const parts = layouts[project.image]
  const page = makePage(image, parts, project.image === 'sample')
  return (ctx, time, compact) => {
    const completed = parts.filter((_, i) => arrival(i) <= time).length
    ctx.clearRect(0, 0, 880, 572)
    ctx.save()
    ctx.translate(28, 62)
    box(ctx, -3, -43, 806, 496, '#121e2b', 14)
    ctx.strokeStyle = '#758599'
    ctx.lineWidth = 1.5
    ctx.stroke()
    for (const x of [20, 36, 52]) box(ctx, x, -27, 8, 8, '#8393a2')
    label(ctx, 'AGENT SWARM', 78, -16, '#f1f7ff', compact ? 20 : 16)
    const done = time >= finish + 8.6
    const checking = time >= finish && time < finish + 1.85
    label(ctx, done ? 'BUILD COMPLETE' : checking ? 'CHECKING CTA' : time >= finish ? 'REVIEW MODE' : 'REBUILD MODE',
      565, -16, checking ? '#ff6584' : '#81ffbd', compact ? 20 : 16)
    drawPage(ctx, page, parts, time)
    if (!done) {
      ctx.globalAlpha = clamp((finish + 8.6 - time) * 2)
      const locations = agents.map((_, i) => position(parts, i, time))
      ctx.setLineDash([2, 6])
      locations.forEach((point, i) => line(ctx, point, locations[(i + 1) % agents.length], agents[i][1] + '96', 1.5))
      ctx.setLineDash([])
      const statuses = agents.map((_, i) => drawWork(ctx, page, parts, i, time))
      drawPanel(ctx, time, completed, statuses, compact)
      const occupied = [[588, compact ? 418 : 301, 844, 500]]
      agents.forEach((_, i) => drawCursor(ctx, parts, i, time, statuses[i], compact, occupied))
    }
    ctx.restore()
  }
}
