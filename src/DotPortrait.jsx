import { portrait } from './content'
import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'
import { clamp, ease } from './route'

// Sample the cutout once. Each point has its own radius, brightness and response
// to the pointer, with a staggered grid to keep diagonals smooth.
function sample(image) {
  const w = image.naturalWidth,
    h = image.naturalHeight
  const source = document.createElement('canvas')
  source.width = w
  source.height = h
  const ctx = source.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, w, h).data
  const points = []
  let seed = 132
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = 4 * (y * w + x)
      const alpha = data[i + 3] / 255
      if (alpha < 0.2) continue
      const edge = Math.min(data[i - 1], data[i + 7], data[i + 3 - 4 * w], data[i + 3 + 4 * w]) < 90
      const fade = Math.max(0, (y / h - 0.74) / 0.26)
      const scatter = fade ** 3
      if (random() < scatter) continue
      const light = data[i] / 255
      const tone = Math.min(1, Math.max(edge ? 0.56 : 0.065, (light - 0.22) * 1.75 + 0.18))
      const intensity = tone * (1 - 0.55 * fade) * alpha
      points.push({
        x: x + (y % 2) * 0.5 + (random() - 0.5) * (0.18 + scatter * 22),
        y: y + (random() - 0.5) * (0.18 + scatter * 24),
        r: (0.148 + 0.38 * Math.sqrt(intensity)) * (0.91 + random() * 0.16),
        grey: Math.round(110 + 145 * Math.sqrt(Math.round(intensity * 12) / 12)),
        seed: random(),
      })
    }
  }
  return points
}

// Keep each flight path stable so backing up the scroll retraces the same arc.
// The eyes and central features settle first, then the hair and shoulders.
function prepareFlights(points, w, h) {
  for (const p of points) {
    const angle = p.seed * Math.PI * 2
    const phase = (p.seed * 173) % 1
    const distance = Math.sqrt(phase)
    const dx = Math.cos(angle) * distance
    const dy = Math.sin(angle) * distance
    p.startX = w * (0.5 + dx * 0.49)
    p.startY = h * (0.48 + dy * 0.45)
    p.controlX = w * (0.5 - dy * 0.54)
    p.controlY = h * (0.48 + dx * 0.44)
    const edge = Math.hypot(p.x / w - 0.48, p.y / h - 0.39)
    p.delay = 0.08 * phase + 0.24 * edge
    p.duration = 0.4 + 0.34 * ((p.seed * 71) % 1)
  }
}

// Batch the flying dots into one reusable pixel buffer. While they are in
// flight this avoids tessellating thousands of overlapping canvas paths.
function drawPoints(points, progress, scale, image, pointerX, pointerY, force) {
  const { width, height, data } = image
  data.fill(0)
  for (const p of points) {
    let x = p.x,
      y = p.y,
      radius = p.r,
      spark = false
    if (progress < 1) {
      const t = ease((progress - p.delay) / p.duration)
      const u = 1 - t
      x = p.startX * u * u + 2 * p.controlX * u * t + x * t * t
      y = p.startY * u * u + 2 * p.controlY * u * t + y * t * t
      radius *= 0.43 + 0.57 * t
      spark = p.seed > 0.91 && t < 0.86
    } else if (force > 0.002) {
      const dx = x - pointerX,
        dy = y - pointerY
      const falloff = 1 - (dx * dx + dy * dy) / (34 * 34)
      if (falloff > 0) {
        const t = force * falloff * falloff
        const offset = t * (0.36 + 0.84 * p.seed)
        x += offset * (dx * 0.45 - dy * 0.72)
        y += offset * (dy * 0.45 + dx * 0.72)
        radius *= 1 + t * 0.27
        spark = t * p.seed > 0.48
      }
    }
    x *= scale
    y *= scale
    radius *= scale
    const right = Math.min(width - 1, Math.floor(x + radius))
    const bottom = Math.min(height - 1, Math.floor(y + radius))
    const left = Math.max(0, Math.floor(x - radius))
    for (let row = Math.max(0, Math.floor(y - radius)); row <= bottom; row++) {
      const dy = row + 0.5 - y
      for (let col = left; col <= right; col++) {
        const dx = col + 0.5 - x
        const alpha = 255 * (radius + 0.5 - Math.sqrt(dx * dx + dy * dy))
        const i = (row * width + col) * 4
        if (alpha <= data[i + 3]) continue
        data[i] = spark ? 196 : p.grey
        data[i + 1] = spark ? 255 : p.grey
        data[i + 2] = spark ? 50 : p.grey + 4
        data[i + 3] = alpha
      }
    }
  }
}

export default function DotPortrait() {
  const canvas = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const element = canvas.current
    const journey = element.closest('.journey')
    const ctx = element.getContext('2d')
    const image = new Image()
    let points,
      particles,
      scale,
      frame = 0,
      last = 0,
      progress = reduced ? 1 : 0,
      goal = progress,
      visible = false
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      force = 0,
      active = false
    function resize() {
      if (!points || !element.clientWidth) return
      const ratio = Math.min(2.5, Math.max(2, window.devicePixelRatio || 1))
      element.width = Math.round(element.clientWidth * ratio)
      element.height = Math.round(element.clientHeight * ratio)
      scale = element.width / image.naturalWidth
      particles = ctx.createImageData(element.width, element.height)
      measure()
      draw()
    }
    function draw() {
      drawPoints(points, progress, scale, particles, x, y, force)
      ctx.putImageData(particles, 0, 0)
    }
    function measure() {
      if (!visible || !particles || reduced) return
      const top = journey.getBoundingClientRect().top
      // The first stop has already passed out of view by this point.
      if (!journey.classList.contains('still') && top < -innerHeight * 0.65) {
        goal = progress = 0
        return
      }
      goal = clamp((innerHeight * 0.72 - top) / (innerHeight * 0.68))
      if (goal !== progress && !frame) frame = requestAnimationFrame(render)
    }
    function render(time) {
      frame = 0
      const dt = Math.min(60, time - last)
      last = time
      // Cap travel per frame so even jumping directly to About shows the reveal.
      const step = dt / 1250
      progress += Math.max(-step, Math.min(step, goal - progress))
      const follow = 1 - Math.exp(-dt / 52)
      x += (tx - x) * follow
      y += (ty - y) * follow
      const hover = active && progress === 1 ? 1 : 0
      force += (hover - force) * (1 - Math.exp(-dt / (hover ? 86 : 158)))
      draw()
      if (
        goal !== progress ||
        Math.abs(hover - force) > 0.002 ||
        Math.abs(tx - x) + Math.abs(ty - y) > 0.05
      )
        frame = requestAnimationFrame(render)
    }
    function move(e) {
      if (!particles || reduced) return
      const rect = element.getBoundingClientRect()
      tx = ((e.clientX - rect.left) * image.naturalWidth) / rect.width
      ty = ((e.clientY - rect.top) * image.naturalHeight) / rect.height
      if (force < 0.005) {
        x = tx
        y = ty
      }
      active = true
      if (!frame) frame = requestAnimationFrame(render)
    }
    function leave() {
      if (!active) return
      active = false
      if (!frame) frame = requestAnimationFrame(render)
    }
    function release(e) {
      if (e.pointerType !== 'mouse' && active) {
        force = Math.max(force, 0.82)
        leave()
      }
    }
    image.onload = () => {
      points = sample(image)
      if (!reduced) prepareFlights(points, image.naturalWidth, image.naturalHeight)
      resize()
    }
    const load = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          image.src = portrait
          load.disconnect()
        }
      },
      { rootMargin: '65% 0px' },
    )
    load.observe(element)
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) {
        measure()
        if (particles && !frame && !reduced) draw()
      } else {
        cancelAnimationFrame(frame)
        frame = 0
        active = false
        force = 0
        if (!reduced) progress = goal = 0
      }
    })
    view.observe(element)
    if (!reduced) window.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerdown', move)
    element.addEventListener('pointerup', release)
    element.addEventListener('pointercancel', leave)
    element.addEventListener('pointerleave', leave)
    return () => {
      image.onload = null
      load.disconnect()
      view.disconnect()
      window.removeEventListener('scroll', measure)
      observer.disconnect()
      cancelAnimationFrame(frame)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerdown', move)
      element.removeEventListener('pointerup', release)
      element.removeEventListener('pointerleave', leave)
      element.removeEventListener('pointercancel', leave)
    }
  }, [reduced])
  return (
    <canvas
      className="dot-portrait"
      ref={canvas}
      role="img"
      aria-label="Interactive dot portrait "
    />
  )
}
