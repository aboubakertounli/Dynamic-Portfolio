import { useCallback, useEffect, useRef, useState } from 'react'
import { animate, useMotionValue } from 'motion/react'
import { useReducedMotion } from './useReducedMotion'

export const wrap = (n, count) => ((n % count) + count) % count

// Position is measured in pages. Keep it continuous through the last/first seam.
export function useCarousel(count) {
  const track = useRef(null)
  const position = useMotionValue(0)
  const target = useRef(0)
  const [active, setActive] = useState(0)
  const drag = useRef(null)
  const suppressClick = useRef(false)
  const reduced = useReducedMotion()

  const settle = useCallback(
    (page) => {
      target.current = page
      setActive(wrap(page, count))
      position.stop()
      if (reduced) position.set(page)
      else
        animate(position, page, {
          type: 'spring',
          stiffness: 165,
          damping: 24,
          restDelta: 0.001,
          restSpeed: 0.01,
        })
    },
    [count, position, reduced],
  )

  function step(n) {
    settle(target.current + n)
  }
  function jump(index) {
    const delta = wrap(index - active + count / 2, count) - count / 2
    step(delta)
  }
  function onKeyDown(e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    step(e.key === 'ArrowRight' ? 1 : -1)
  }

  useEffect(() => {
    if (track.current.contains(document.activeElement)) {
      track.current.querySelector('.card[aria-current]').focus({ preventScroll: true })
    }
  }, [active])

  function onPointerDown(e) {
    if (!e.isPrimary || e.button !== 0) return
    suppressClick.current = false
    const { clientX: x, clientY: y, timeStamp: time } = e
    drag.current = {
      id: e.pointerId,
      x,
      y,
      last: x,
      time,
      speed: 0,
      width: track.current.querySelector('.card').offsetWidth * 0.84,
    }
    const element = e.target.closest('button') || track.current
    element.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = d.x - e.clientX
    if (!d.moving) {
      if (Math.abs(dx) < 6) return
      if (Math.abs(dx) < Math.abs(d.y - e.clientY)) {
        drag.current = null
        return
      }
      d.moving = true
      suppressClick.current = true
      track.current.dataset.dragging = 'true'
      position.stop()
      d.origin = position.get()
    }
    const elapsed = e.timeStamp - d.time
    if (elapsed > 0) {
      d.speed = (d.last - e.clientX) / elapsed
      d.time = e.timeStamp
      d.last = e.clientX
    }
    position.set(d.origin + dx / d.width)
  }

  function release(e) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.moving) return
    delete track.current.dataset.dragging
    const travel = position.get() - d.origin
    const speed = e.type === 'pointerup' && e.timeStamp - d.time < 95 ? d.speed : 0
    const extra = Math.max(-0.42, Math.min(0.42, (speed * 115) / d.width))
    let page = Math.round(position.get() + extra)
    if (page === Math.round(d.origin) && Math.abs(travel + extra) > 0.23) {
      page += Math.sign(travel + extra)
    }
    settle(page)
  }

  useEffect(() => {
    const node = track.current
    let timer,
      distance = 0,
      triggered = false
    // Horizontal trackpad gestures turn a page once, including their momentum tail.
    function wheel(e) {
      if (e.ctrlKey || drag.current) return
      const horizontal = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX
      if (!horizontal || (!e.shiftKey && Math.abs(horizontal) <= Math.abs(e.deltaY))) return
      e.preventDefault()
      clearTimeout(timer)
      timer = setTimeout(() => {
        distance = 0
        triggered = false
      }, 145)
      if (triggered) return
      distance += horizontal * (e.deltaMode === 1 ? 16 : 1)
      if (Math.abs(distance) >= 32) {
        settle(target.current + Math.sign(distance))
        triggered = true
      }
    }
    node.addEventListener('wheel', wheel, { passive: false })
    return () => {
      clearTimeout(timer)
      node.removeEventListener('wheel', wheel)
      position.stop()
    }
  }, [position, settle])

  const gestures = {
    onPointerDown,
    onPointerMove,
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onClickCapture(e) {
      if (suppressClick.current && e.detail) e.stopPropagation()
      suppressClick.current = false
    },
  }
  return { track, active, position, gestures, step, jump, onKeyDown }
}
