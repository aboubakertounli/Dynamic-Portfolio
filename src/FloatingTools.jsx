import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'
import {
  SiReact,
  SiPython,
  SiJavascript,
  SiGithub,
  SiDavinciresolve,
  SiLaravel,
  SiTensorflow,
  SiTailwindcss,
  SiPytorch,
  SiNodedotjs,
} from 'react-icons/si'
import './tools.css'

// Anchors are relative to the title frame, not the viewport. This keeps the
// middle of the cover free as the signature settles and the title is resized.
const tools = [
  [SiReact, 'react', 1.2, -17],
  [SiJavascript, 'js', 0.68, 13],
  [SiTensorflow, 'tensorflow', 0.88, -14],
  [SiGithub, 'github', 1, 16],
  [SiPython, 'python', 1.13, -19],
  [SiDavinciresolve, 'resolve', 1.04, 14],
  [SiLaravel, 'laravel', 0.9, 18],
  [SiTailwindcss, 'tailwind', 0.87, -18],
  [SiNodedotjs, 'node', 0.98, 13],
  [SiPytorch, 'torch', 0.82, -20],
]

export default function FloatingTools() {
  const layer = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const holder = layer.current
    const hero = holder.closest('.hero')
    const anchors = Array.from(holder.querySelectorAll('.tool-anchor'))
    let positions
    function invalidate() {
      positions = null
    }
    let frame = 0,
      clientX,
      clientY
    function repel() {
      frame = 0
      positions ??= anchors.map((item) => item.getBoundingClientRect())
      positions.forEach(({ x, y, width }, i) => {
        if (!width) return
        const dx = x - clientX,
          dy = y - clientY
        const d = Math.hypot(dx, dy)
        const power = Math.max(0, 1 - d / Math.min(200, innerWidth * 0.32))
        const push = (power * width * 0.92) / Math.max(12, d)
        const tool = anchors[i].firstChild
        if (!power) {
          if (tool.hasAttribute('style')) tool.removeAttribute('style')
          return
        }
        tool.style.transform =
          'translate(' + dx * push + 'px,' + dy * push + 'px) rotate(' + power * 24 + 'deg)'
        tool.style.filter = 'brightness(' + (1 + power * 0.82) + ')'
      })
    }
    function move(e) {
      clientX = e.clientX
      clientY = e.clientY
      if (!frame) frame = requestAnimationFrame(repel)
    }
    function reset() {
      cancelAnimationFrame(frame)
      frame = 0
      anchors.forEach((item) => item.firstChild.removeAttribute('style'))
    }
    const size = new ResizeObserver(invalidate)
    size.observe(holder)
    holder.addEventListener('animationend', invalidate)
    window.addEventListener('scroll', invalidate, { passive: true })
    window.addEventListener('resize', invalidate)
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerleave', reset)
    hero.addEventListener('pointercancel', reset)
    return () => {
      reset()
      size.disconnect()
      holder.removeEventListener('animationend', invalidate)
      window.removeEventListener('scroll', invalidate)
      window.removeEventListener('resize', invalidate)
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', reset)
      hero.removeEventListener('pointercancel', reset)
    }
  }, [reduced])
  return (
    <div className="tool-sky" ref={layer} aria-hidden="true">
      <svg width="0" height="0">
        <defs>
          <linearGradient id="tool-steel" x1=".2" y1="0" x2=".7" y2="1">
            <stop stopColor="#fff" />
            <stop offset=".42" stopColor="#a4a4a4" />
            <stop offset=".73" stopColor="#777" />
            <stop offset="1" stopColor="#e5e5e5" />
          </linearGradient>
          <linearGradient id="tool-green" x1=".1" y1="0" x2=".9" y2="1">
            <stop stopColor="#e2ffab" />
            <stop offset=".5" stopColor="#bbef44" />
            <stop offset="1" stopColor="#577222" />
          </linearGradient>
        </defs>
      </svg>
      {tools.map(([Icon, name, depth, angle], index) => (
        <div
          className={'tool-anchor tool-' + name}
          key={name}
          style={{
            '--depth': depth,
            '--angle': angle + 'deg',
            '--period': 11 + (index % 4) * 1.8 + 's',
            '--phase': -index * 2.39 + 's',
          }}
        >
          <div>
            <Icon />
          </div>
        </div>
      ))}
    </div>
  )
}
