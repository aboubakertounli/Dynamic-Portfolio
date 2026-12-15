import { useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { useReducedMotion } from './useReducedMotion'
import { MousePointer2 } from 'lucide-react'
import ChromeRing from './ChromeRing'
import TitleLens from './TitleLens'
import FloatingTools from './FloatingTools'

const handles = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
]
const limit = (v) => Math.min(110, Math.max(74, Math.round(v)))

export default function Artboard() {
  const [scale, setScale] = useState(100)
  const [dragging, setDragging] = useState(false)
  const gesture = useRef(null)
  const stage = useRef(null)
  const word = useRef(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start start', 'end start'] })
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0])
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '27%'])
  const rotate = useTransform(scrollYProgress, [0, 1], [0, -5])

  function start(e, dx, dy) {
    if (gesture.current || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { width, height } = stage.current.getBoundingClientRect()
    gesture.current = { x: e.clientX, y: e.clientY, dx, dy, scale, width, height, id: e.pointerId }
    setDragging(true)
  }
  function resize(e) {
    const drag = gesture.current
    if (!drag || e.pointerId !== drag.id) return
    const { dx, dy, width, height } = drag
    const delta = dx ? ((e.clientX - drag.x) * dx) / width : ((e.clientY - drag.y) * dy) / height
    const vertical = ((e.clientY - drag.y) * dy) / height
    setScale(
      limit(drag.scale + 200 * (dx && dy && Math.abs(vertical) > Math.abs(delta) ? vertical : delta)),
    )
  }
  function end(e) {
    if (e.pointerId !== gesture.current?.id) return
    gesture.current = null
    setDragging(false)
  }
  function keys(e) {
    const next = {
      ArrowDown: scale - 2,
      ArrowLeft: scale - 2,
      ArrowUp: scale + 2,
      ArrowRight: scale + 2,
      Home: 74,
      End: 110,
      Enter: 100,
      Escape: 100,
    }
    if (typeof next[e.key] === 'number') {
      e.preventDefault()
      setScale(limit(next[e.key]))
    }
  }
  return (
    <div className="stage" ref={stage}>
      <FloatingTools />
      <TitleLens target={word} />
      <motion.div className="artboard" style={reduced ? {} : { opacity, y, rotate }}>
        <div
          className={'selection' + (dragging ? ' dragging' : '') + (scale > 101 ? ' enlarged' : '')}
          style={{ transform: 'scale(' + scale / 100 + ')' }}
        >
          <p className="discipline">
            AI Engineer <span>&amp;</span> Full-Stack Developer
          </p>
          <h1 aria-label="Your Name — Portfolio">
            <span ref={word} aria-hidden="true" className="word">
              <span>
                Po<i>r</i>t
              </span>
              <span>f</span>
              <ChromeRing />
              <span>lio</span>
            </span>
          </h1>
          <p className="discipline">Your Name</p>
          {handles.map(([dx, dy], i) => (
            <div
              key={i}
              className={'grip grip-' + i}
              style={{ left: 50 + dx * 50 + '%', top: 50 + dy * 50 + '%' }}
              {...(i === 4
                ? {
                    role: 'slider',
                    tabIndex: 0,
                    'aria-label': 'Resize portfolio title',
                    'aria-valuenow': scale,
                    'aria-valuetext': scale + '%',
                    'aria-valuemin': 74,
                    'aria-valuemax': 110,
                    onKeyDown: keys,
                  }
                : { 'aria-hidden': true })}
              title="Drag to resize · Double-click to reset"
              onPointerDown={(e) => start(e, dx, dy)}
              onPointerMove={resize}
              onLostPointerCapture={end}
              onDoubleClick={() => setScale(100)}
            >
              {i === 4 && (
                <span className="hint" aria-hidden="true">
                  <MousePointer2 strokeWidth={1.5} fill="white" />
                  <b>{dragging ? scale + '%' : 'Drag me'}</b>
                </span>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
