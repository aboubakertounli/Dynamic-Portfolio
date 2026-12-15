import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'

// Sample the browser's typeface on a square grid. The DOM text still sizes
// the line, handles selection and provides the accessible name.
function rasterize(canvas, node, text) {
  const style = getComputedStyle(node)
  const size = parseFloat(style.fontSize)
  const scale = size < 40 ? 4 : size < 90 ? 2 : 1
  const step = Math.max(3, scale, Math.round(size * scale / 68))
  const margin = Math.round(Math.max(44, size * 0.55) * scale)
  const width = node.offsetWidth * scale + 2 * margin
  const height = node.offsetHeight * scale + 2 * margin
  canvas.width = width
  canvas.height = height
  canvas.style.width = width / scale + 'px'
  canvas.style.height = height / scale + 'px'
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.font = style.fontWeight + ' ' + size * scale + 'px ' + style.fontFamily
  ctx.letterSpacing = style.letterSpacing
  const metrics = ctx.measureText(text)
  node.dataset.cap = Math.round(metrics.actualBoundingBoxAscent / scale)
  const baseline = (height + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
  ctx.fillText(text, margin, baseline, width - 2 * margin)
  const image = ctx.getImageData(0, 0, width, height)
  const pixels = new Uint32Array(image.data.buffer)
  const points = []
  // Re-entering the footer should trace the same paths in either direction.
  let seed = 735
  const sample = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (image.data[4 * (y * width + x) + 3] < 100) continue
      points.push({
        x, y, homeX: x, homeY: y, vx: 0, vy: 0,
        startX: sample() * width, startY: sample() * height,
        delay: sample() * 0.32 + 0.12 * x / width,
      })
    }
  }
  return { ctx, image, pixels, points, step, scale, radius: Math.max(60, size * 0.66) * scale }
}

function render(field, cursor, dt, formation) {
  const { ctx, image, pixels, points, radius, step } = field
  const { width, height } = image
  const drag = Math.exp(-0.108 * dt)
  let moving = false
  pixels.fill(0)
  for (const p of points) {
    let x = p.homeX
    let y = p.homeY
    let bright = false
    if (formation < 1) {
      p.x = x
      p.y = y
      p.vx = p.vy = 0
      const t = Math.min(1, Math.max(0, (formation - p.delay) / 0.56))
      const remaining = 1 - t * t * (3 - 2 * t)
      x += (p.startX - x) * remaining
      y += (p.startY - y) * remaining
      bright = remaining > 0.2
    } else {
      // Moving the pointer carries nearby dots along with it. Holding it
      // still leaves a soft indentation until the pointer moves away.
      const dx = p.x - cursor.x
      const dy = p.y - cursor.y
      if (cursor.active && dx * dx + dy * dy < radius * radius) {
        const distance = Math.max(1, Math.sqrt(dx * dx + dy * dy))
        const weight = 1 - distance / radius
        const push = weight * radius * 0.014 * dt / distance
        p.vx += dx * push + cursor.dx * weight * weight * 0.43
        p.vy += dy * push + cursor.dy * weight * weight * 0.43
      }
      p.vx = (p.vx + (x - p.x) * 0.049 * dt) * drag
      p.vy = (p.vy + (y - p.y) * 0.049 * dt) * drag
      p.x += p.vx * dt
      p.y += p.vy * dt
      const speed = Math.abs(p.vx) + Math.abs(p.vy)
      if (speed > 0.035 || (!cursor.active && Math.abs(p.x - x) + Math.abs(p.y - y) > 0.15)) {
        moving = true
      }
      bright = speed > field.scale
      x = p.x
      y = p.y
    }
    const side = bright ? step : step - 1
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || x + side > width || y < 0 || y + side > height) continue
    const color = bright ? 0xffffffff : 0xfff7f4f4
    for (let row = 0; row < side; row++) {
      const offset = (y + row) * width + x
      for (let col = 0; col < side; col++) pixels[offset + col] = color
    }
  }
  ctx.putImageData(image, 0, 0)
  return moving
}

export default function ParticleText({ children, measure = false }) {
  const line = useRef(null)
  const surface = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const node = line.current
    const canvas = surface.current
    const footer = node.closest('footer')
    const cursor = { active: false, x: 0, y: 0, dx: 0, dy: 0 }
    let field, frame, previous
    let visible = false
    let progress = 0
    let target = 0
    function tick(time) {
      frame = 0
      if (!visible || !field) return
      const dt = previous ? Math.min(2, (time - previous) / 16.67) : 1
      previous = time
      progress += (target - progress) * (1 - Math.exp(-dt / 3.5))
      if (Math.abs(target - progress) < 0.001) progress = target
      const moving = render(field, cursor, dt, progress)
      cursor.dx = cursor.dy = 0
      if (moving || progress !== target) frame = requestAnimationFrame(tick)
      else previous = 0
    }
    function wake() {
      if (!frame && visible) frame = requestAnimationFrame(tick)
    }
    function leave() {
      cursor.active = false
      wake()
    }
    function scroll() {
      if (!visible) return
      const rect = node.getBoundingClientRect()
      const center = rect.top + rect.height / 2
      // Finish by the Contact anchor, even if the social links are below the fold.
      const cardTop = footer.getBoundingClientRect().top
      const available = innerHeight - parseFloat(getComputedStyle(footer).scrollMarginTop)
      const travel = Math.max(innerHeight * 0.18, Math.min(innerHeight * 0.54, (available - (center - cardTop)) * 0.84))
      const next = Math.max(0, Math.min(1, (innerHeight - center) / travel))
      if (next === target) return
      target = next
      leave()
    }
    function move(event) {
      if (!field || target < 1 || event.pointerType === 'touch') return
      const rect = canvas.getBoundingClientRect()
      const x = (event.clientX - rect.left) * field.scale
      const y = (event.clientY - rect.top) * field.scale
      const limit = field.radius * 0.48
      const delta = value => cursor.active ? Math.max(-limit, Math.min(limit, value)) : 0
      cursor.dx = delta(x - cursor.x + cursor.dx)
      cursor.dy = delta(y - cursor.y + cursor.dy)
      cursor.x = x
      cursor.y = y
      cursor.active = true
      wake()
    }
    function prepare() {
      if (!visible || !node.offsetWidth) return
      field = rasterize(canvas, node, children)
      scroll()
      progress = target
      render(field, cursor, 1, progress)
      node.classList.add('sampled')
      leave()
    }
    const size = new ResizeObserver(prepare)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) prepare()
      else {
        field = null
        node.classList.remove('sampled')
      }
    }, { rootMargin: '150px 0px' })
    observer.observe(node)
    size.observe(node)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', scroll)
    node.addEventListener('pointerenter', move)
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', leave)
    node.addEventListener('pointercancel', leave)
    window.addEventListener('blur', leave)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      node.classList.remove('sampled')
      delete node.dataset.cap
      node.removeEventListener('pointerenter', move)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', leave)
      node.removeEventListener('pointercancel', leave)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', scroll)
      window.removeEventListener('blur', leave)
    }
  }, [children, reduced])

  return (
    <span ref={line} className={measure ? 'particle-text measured' : 'particle-text'}>
      {children}
      <canvas ref={surface} aria-hidden="true" />
    </span>
  )
}
