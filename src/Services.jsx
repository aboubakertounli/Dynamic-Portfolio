import { useEffect, useRef, useState } from 'react'
import { useInView } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Mail, Pause, Play, RotateCcw } from 'lucide-react'
import { email } from './content'
import { useReducedMotion } from './useReducedMotion'
import { createSwarm } from './swarm'
import { PredictionRobot, RobotMaterials } from './Robot'
import './services.css'

const demos = ['azure-cicd', 'aws-microservices', 'k8s-healing']

function Assembly({ project, paused }) {
  const canvas = useRef(null)
  const reduced = useReducedMotion()
  const visible = useInView(canvas, { amount: 0.25 })
  const [draw, setDraw] = useState(null)
  const elapsed = useRef(0)

  useEffect(() => {
    const image = new Image()
    image.onload = () => {
      const scene = createSwarm(image, project)
      setDraw(() => scene)
    }
    image.src = project.showcase?.[0]?.src || project.cover
    return () => { image.onload = null }
  }, [project])

  useEffect(() => {
    if (!draw || !visible) return
    const element = canvas.current
    const ctx = element.getContext('2d')
    ctx.setTransform(element.width / 880, 0, 0, element.height / 572, 0, 0)
    let frame, last
    const paint = () => draw(ctx, reduced ? 18 : elapsed.current, element.clientWidth < 485)
    function tick(now) {
      frame = requestAnimationFrame(tick)
      if (last && now - last < 1000 / 48) return
      const previous = elapsed.current
      elapsed.current = (previous + (last ? Math.min(80, now - last) / 1000 : 0)) % 20
      last = now
      if (previous < 16.5 || elapsed.current < 16.5) paint()
    }
    const observer = new ResizeObserver(paint)
    observer.observe(element)
    paint()
    if (!reduced && !paused) frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [draw, visible, paused, reduced])

  return <canvas ref={canvas} width="1584" height="1030" className="workshop" aria-hidden="true" />
}

function WebsiteDemo({ projects, current, setCurrent, open }) {
  const [run, replay] = useState(0)
  const [paused, setPaused] = useState(false)
  const touch = useRef(null)
  const project = projects[current]
  function step(direction) {
    setPaused(false)
    setCurrent(i => (i + direction + projects.length) % projects.length)
  }
  function swipe(event) {
    const start = touch.current
    if (!start || start.id !== event.pointerId) return
    const distance = event.clientX - start.x
    if (Math.abs(distance) > 35 && Math.abs(distance) > Math.abs(event.clientY - start.y)) {
      start.swiped = true
      step(distance < 0 ? 1 : -1)
    }
  }
  return (
    <div className="service-demo web-demo">
      <button className="web-stage" aria-label={'Explore project ' + project.title}
        aria-haspopup="dialog"
        onPointerDown={e => { touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY } }}
        onPointerUp={swipe}
        onPointerCancel={() => { touch.current = null }}
        onClick={e => { if (!e.detail || !touch.current?.swiped) open() }}>
        <Assembly project={project} paused={paused} key={project.id + run} />
      </button>
      <div className="demo-bar">
        <button className="demo-arrow" onClick={() => step(-1)} aria-label="Previous project"><ArrowLeft /></button>
        <span className="example-name" aria-live="polite">{project.title}</span>
        <button className="demo-arrow" onClick={() => step(1)} aria-label="Next project"><ArrowRight /></button>
        <button className="swarm-pause" aria-label={paused ? 'Resume swarm' : 'Pause swarm'}
          onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}</button>
        <button className="demo-replay" onClick={() => { setPaused(false); replay(i => i + 1) }}>
          <RotateCcw /> Rebuild
        </button>
      </div>
    </div>
  )
}

// Fit a straight line to sample weekly pod CPU load and extrapolate it for eight weeks.
const loads = [61, 72, 64, 90, 84, 115, 93, 107, 102, 137, 126, 144]
const mid = (loads.length - 1) / 2
const mean = loads.reduce((sum, n) => sum + n, 0) / loads.length
const slope = loads.reduce((sum, n, i) => sum + (i - mid) * (n - mean), 0)
  / loads.reduce((sum, _, i) => sum + (i - mid) ** 2, 0)
const projectLoad = weeks => Math.round(mean + slope * (mid + weeks))
const point = (value, index) => [392 + index * 19, 349 - value]
const history = loads.map(point)
const historyPath = 'M' + history.join(' L')

function Projection({ weeks }) {
  const prediction = projectLoad(weeks)
  const [x, y] = point(prediction, loads.length - 1 + weeks)
  const [lastX, lastY] = history.at(-1)
  return (
    <g className="projection">
      <path d="M463 326 L389 160 H758 Z" fill="url(#projection)" />
      <path className="data-stream" d="M463 326 L399 220 M463 326 L562 185 M463 326 L736 158"
        stroke="currentColor" strokeWidth="2" strokeDasharray="2 15" opacity=".65" />
      <g className="series">
        {[170, 215, 260, 305].map(row => (
          <path key={row} d={'M390 ' + row + ' H766'} stroke="#e2d2ff40" strokeDasharray="3 7" />
        ))}
        {history.map(([px, py]) => (
          <path key={px} d={'M' + px + ' 305 V' + py} stroke="currentColor" opacity=".21" strokeWidth="10" />
        ))}
        <path d={historyPath} stroke="#f8f2ff" strokeWidth="4" strokeLinejoin="round" fill="none" />
        <g className="prediction">
          <path d={'M' + lastX + ' ' + lastY + ' L' + x + ' ' + y + ' V305'}
            fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="6 6" />
          <circle cx={x} cy={y} r="14" fill="currentColor" opacity=".35" />
          <circle cx={x} cy={y} r="6" fill="currentColor" stroke="white" strokeWidth="2" />
        </g>
      </g>
      <text x="410" y="70" fill="currentColor" fontFamily="Plex" fontSize="21">POD LOAD FORECAST</text>
      <g className="prediction">
        <text key={weeks} className="order-total" x="405" y="143" fill="white" fontFamily="Space" fontSize="82" fontWeight="700">{prediction}</text>
        <text x="554" y="142" fill="#efe8ff" fontFamily="Space" fontSize="34">mCPU</text>
      </g>
    </g>
  )
}

function ForecastDemo() {
  const [weeks, setWeeks] = useState(5)
  const [run, replay] = useState(0)
  const reduced = useReducedMotion()
  const horizon = weeks + (weeks === 1 ? ' week' : ' weeks')
  function look(event) {
    if (reduced) return
    const box = event.currentTarget.getBoundingClientRect()
    const dx = (event.clientX - box.x) / box.width - 0.28
    const dy = (event.clientY - box.y) / box.height - 0.32
    const style = event.currentTarget.style
    style.setProperty('--look-x', Math.tanh(dx * 5) * 15 + 'px')
    style.setProperty('--look-y', Math.tanh(dy * 4) * 11 + 'px')
    style.setProperty('--nod', (dx + dy) * 10 + 'deg')
  }
  function reset(event) {
    for (const property of ['--look-x', '--look-y', '--nod']) event.currentTarget.style.removeProperty(property)
  }
  return (
    <div className="service-demo ai-demo">
      <svg className="bot-stage" viewBox="0 0 800 520" onPointerMove={look} onPointerLeave={reset} aria-hidden="true">
        <g transform="translate(217 461) scale(1 .2)" fill="none" stroke="currentColor">
          <circle r="150" strokeDasharray="1 7" strokeWidth="8" opacity=".5" />
          <circle r="130" strokeWidth="3" opacity=".45" />
          <circle r="100" strokeWidth="4" opacity=".6" />
          <circle r="70" fill="#a886ff55" filter="url(#bot-bloom)" />
        </g>
        <PredictionRobot />
        <Projection weeks={weeks} key={run} />
      </svg>
      <output htmlFor="weeks-ahead" className="sr-only">
        Projected cluster load for {horizon} ahead, {projectLoad(weeks)} millicores
      </output>
      <div className="demo-bar">
        <label htmlFor="weeks-ahead">{horizon} ahead</label>
        <input id="weeks-ahead" type="range" min="1" max="8" value={weeks}
          aria-label="Weeks ahead" aria-valuetext={horizon} onChange={e => setWeeks(e.target.valueAsNumber)}
          style={{ '--fill': ((weeks - 1) / 7) * 100 + '%' }} />
        <button className="demo-replay" onClick={() => replay(i => i + 1)}><RotateCcw /> Predict again</button>
      </div>
    </div>
  )
}

function Service({ title, subject, example, open, children, description, variant }) {
  const scene = useRef(null)
  const active = useInView(scene, { amount: 0.22 })
  return (
    <article ref={scene} className={'service ' + variant} data-active={active}>
      <div className="service-copy">
        <span className="meta">{variant === 'web' ? '01 / Cloud & DevOps' : '02 / Platform & AIOps'}</span>
        <h3>{title}<span>.</span></h3>
        <p>{description}</p>
        <div className="service-actions">
          <a href={'mailto:' + email + '?subject=' + encodeURIComponent(subject)} aria-label={'Email me about ' + title}>
            <Mail /> Get in touch
          </a>
          <button aria-haspopup="dialog" onClick={open} aria-label={'View project ' + example.title}>
            View project <ArrowUpRight />
          </button>
        </div>
      </div>
      {children}
    </article>
  )
}

export default function Services({ projects, select, children }) {
  const [current, setCurrent] = useState(0)
  const sites = demos.map(image => projects.find(p => p.image === image)).filter(Boolean)
  const ai = projects[0]
  if (!sites.length || !ai) return null
  const openSite = () => select(projects.indexOf(sites[current]))
  return (
    <section id="expertise" data-name="Expertise" className="section">
      <RobotMaterials />
      <div className="wrap">
        {children}
        <Service variant="web" title="Cloud platforms & CI/CD"
          subject="Cloud / DevOps collaboration" example={sites[current]} open={openSite}
          description="I design cloud architectures and delivery pipelines: containerized workloads, Infrastructure as Code, secure promotions from staging to production, and observable Kubernetes platforms.">
          <WebsiteDemo projects={sites} current={current} setCurrent={setCurrent} open={openSite} />
        </Service>
        <Service variant="ai" title="Intelligent operations"
          subject="Platform / AIOps collaboration" example={ai} open={() => select(projects.indexOf(ai))}
          description="I build agents and forecasting loops that watch metrics, logs and traces — so clusters can anticipate saturation and heal before users feel it.">
          <ForecastDemo />
        </Service>
      </div>
    </section>
  )
}
