import { useEffect, useId, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'

// Red and green encode the horizontal and vertical offsets. The outer edge
// goes to neutral, so the lettering away from the pointer stays in place.
let lensMap
function makeLens() {
  if (lensMap) return lensMap
  const canvas = document.createElement('canvas')
  const size = 256
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(size, size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) * 2) / size - 1
      const y = ((j + 0.5) * 2) / size - 1
      const r2 = x * x + y * y
      const falloff = Math.max(0, 1 - r2) ** 2
      const amount = falloff * (1.18 - 1.5 * r2)
      const twist = falloff * (0.58 - 0.85 * r2)
      const p = (j * size + i) * 4
      img.data[p] = 128 + 360 * (-x * amount + y * twist)
      img.data[p + 1] = 128 + 360 * (-y * amount - x * twist)
      img.data[p + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
  lensMap = canvas.toDataURL()
  return lensMap
}

export default function TitleLens({ target }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const map = useRef(null)
  const displacement = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const word = target.current
    const image = map.current
    const warp = displacement.current
    image.setAttribute('href', makeLens())
    let frame = 0,
      tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      amount = 0,
      active = false,
      radius = 0,
      last = 0,
      bounds
    function invalidate() {
      bounds = null
    }
    function animate(now) {
      frame = 0
      const dt = Math.min(50, now - last)
      last = now
      const ease = 1 - Math.exp(-dt / 49)
      x += (tx - x) * ease
      y += (ty - y) * ease
      amount += ((active ? 1 : 0) - amount) * (1 - Math.exp(-dt / (active ? 72 : 105)))
      if (!active && amount < 0.008) {
        word.style.removeProperty('filter')
        amount = 0
        return
      }
      image.setAttribute('x', x - radius)
      image.setAttribute('y', y - radius)
      const lag = Math.min(1, Math.hypot(tx - x, ty - y) / radius)
      warp.setAttribute('scale', radius * (0.66 + lag * 0.19) * amount)
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.1 || Math.abs((active ? 1 : 0) - amount) > 0.002)
        frame = requestAnimationFrame(animate)
    }
    function update(e) {
      if (!bounds) {
        const rect = word.getBoundingClientRect()
        bounds = {
          left: rect.left,
          top: rect.top,
          scaleX: word.offsetWidth / rect.width,
          scaleY: word.offsetHeight / rect.height,
        }
      }
      tx = (e.clientX - bounds.left) * bounds.scaleX
      ty = (e.clientY - bounds.top) * bounds.scaleY
      if (!active) {
        radius = Math.max(48, parseFloat(getComputedStyle(word).fontSize) * 0.66)
        image.setAttribute('width', radius * 2)
        image.setAttribute('height', radius * 2)
        if (!amount) {
          x = tx
          y = ty
        }
        word.style.filter = 'url(#' + id + ')'
        active = true
      }
      if (!frame) frame = requestAnimationFrame(animate)
    }
    function leave() {
      invalidate()
      active = false
      if (!frame) frame = requestAnimationFrame(animate)
    }
    function release(e) {
      if (e.pointerType === 'mouse') return
      // A quick tap can end before the first frame has been painted.
      amount = Math.max(amount, 0.96)
      leave()
    }
    word.addEventListener('pointermove', update)
    word.addEventListener('pointerdown', update)
    word.addEventListener('pointerup', release)
    word.addEventListener('pointerleave', leave)
    word.addEventListener('pointercancel', leave)
    window.addEventListener('scroll', invalidate, { passive: true })
    window.addEventListener('resize', invalidate)
    word.closest('.selection').addEventListener('transitionend', invalidate)
    window.addEventListener('blur', leave)
    return () => {
      cancelAnimationFrame(frame)
      word.style.removeProperty('filter')
      word.removeEventListener('pointermove', update)
      word.removeEventListener('pointerdown', update)
      word.removeEventListener('pointerup', release)
      word.removeEventListener('pointerleave', leave)
      word.removeEventListener('pointercancel', leave)
      window.removeEventListener('scroll', invalidate)
      window.removeEventListener('resize', invalidate)
      word.closest('.selection')?.removeEventListener('transitionend', invalidate)
      window.removeEventListener('blur', leave)
    }
  }, [id, target, reduced])
  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      <defs>
        <filter
          id={id}
          x="-8%"
          y="-22%"
          width="116%"
          height="144%"
          colorInterpolationFilters="sRGB"
          primitiveUnits="userSpaceOnUse"
        >
          <feFlood floodColor="#808000" result="flat" />
          <feImage ref={map} preserveAspectRatio="none" result="lens" />
          <feMerge result="field">
            <feMergeNode in="flat" />
            <feMergeNode in="lens" />
          </feMerge>
          <feDisplacementMap
            ref={displacement}
            in="SourceGraphic"
            in2="field"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  )
}
