import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'
import { createWaveField } from './waveField'

export default function Distortion() {
  const ref = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const holder = ref.current
    const section = holder.parentElement
    let worker,
      send,
      visible = false,
      bounds,
      pointer,
      pending = 0
    function surface() {
      const canvas = document.createElement('canvas')
      holder.replaceChildren(canvas)
      return canvas
    }
    function resize() {
      bounds = holder.getBoundingClientRect()
      send({
        type: 'resize',
        width: holder.clientWidth,
        height: holder.clientHeight,
        ratio: Math.min(1.6, devicePixelRatio),
      })
    }
    function visibility() {
      const showing = visible && !document.hidden
      section.toggleAttribute('data-offscreen', !showing)
      send({ type: showing && !reduced ? 'start' : 'stop' })
    }
    function fallback() {
      worker?.terminate()
      worker = null
      send = createWaveField(surface())
      resize()
      visibility()
    }
    if (!reduced && window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen) {
      try {
        worker = new Worker(new URL('./waves.worker.js', import.meta.url), { type: 'module' })
        const canvas = surface().transferControlToOffscreen()
        worker.onerror = fallback
        worker.postMessage({ type: 'init', canvas }, [canvas])
        send = (event) => worker.postMessage(event)
        resize()
      } catch {
        fallback()
      }
    } else fallback()

    function flush() {
      pending = 0
      if (!bounds) bounds = holder.getBoundingClientRect()
      send({
        type: 'move',
        x: pointer.clientX - bounds.left,
        y: pointer.clientY - bounds.top,
        press: pointer.press,
      })
      pointer = null
    }
    function move(e) {
      pointer = {
        clientX: e.clientX,
        clientY: e.clientY,
        press: e.type === 'pointerdown' || pointer?.press,
      }
      if (!pending) pending = requestAnimationFrame(flush)
    }
    function leave() {
      cancelAnimationFrame(pending)
      pending = 0
      pointer = null
      send({ type: 'leave' })
    }
    function invalidate() {
      bounds = null
    }
    const size = new ResizeObserver(([entry]) => {
      if (
        !bounds ||
        bounds.width !== entry.contentRect.width ||
        bounds.height !== entry.contentRect.height
      )
        resize()
    })
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible) leave()
      visibility()
    })
    size.observe(holder)
    view.observe(holder)
    if (!reduced) {
      window.addEventListener('scroll', invalidate, { passive: true })
      document.addEventListener('visibilitychange', visibility)
      section.addEventListener('pointermove', move)
      section.addEventListener('pointerdown', move)
      section.addEventListener('pointerleave', leave)
      section.addEventListener('pointercancel', leave)
    }
    return () => {
      cancelAnimationFrame(pending)
      size.disconnect()
      view.disconnect()
      window.removeEventListener('scroll', invalidate)
      document.removeEventListener('visibilitychange', visibility)
      section.removeEventListener('pointermove', move)
      section.removeEventListener('pointerdown', move)
      section.removeEventListener('pointerleave', leave)
      section.removeEventListener('pointercancel', leave)
      send({ type: 'stop' })
      worker?.terminate()
      section.removeAttribute('data-offscreen')
      holder.replaceChildren()
    }
  }, [reduced])
  return <div className="distortion" aria-hidden="true" ref={ref} />
}
