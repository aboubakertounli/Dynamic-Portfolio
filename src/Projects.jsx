import { useRef, useLayoutEffect, useState } from 'react'
import ProjectShowcase from './ProjectShowcase'
import { motion, useTransform } from 'motion/react'
import { useReducedMotion } from './useReducedMotion'
import { useCarousel, wrap } from './useCarousel'
import { ArrowLeft, ArrowRight, ArrowUpRight, Download, X, Sparkle, MoveHorizontal } from 'lucide-react'
import { github, hasGithub } from './content'
import { paperLabel } from './portfolio'
import './projects.css'

const photo = (project) => project.cover
const number = (i) => String(i + 1).padStart(2, '0')

// The outline and the clipping mask share one path, in normalized page coordinates.
function silhouette(bend) {
  const bow = 0.13 * bend
  return `M.035 0 Q.5 ${bow} .965 0 Q1 0 1 .04 V.96 Q1 1 .965 1 Q.5 ${1 - bow} .035 1 Q0 1 0 .96 V.04 Q0 0 .035 0Z`
}

function ProjectCard({ project, index, select, carousel, count }) {
  const { active, jump, position } = carousel
  const current = index === active
  const art = useRef(null)
  const offset = useTransform(position, (p) => wrap(index - p + count / 2, count) - count / 2)
  const bend = useTransform(offset, (d) => Math.min(Math.abs(d), 1))
  const path = useTransform(bend, silhouette)
  const transform = useTransform(offset, (d) => {
    const t = Math.min(1, Math.abs(d))
    const x = d * (1 - 0.16 * t * t)
    return `translateX(${100 * x}%) perspective(var(--depth)) rotateY(${-Math.sign(d) * 39 * t}deg) scale(${1 - 0.16 * t})`
  })
  const opacity = useTransform(offset, [-2, -1.55, 1.55, 2], [0, 1, 1, 0])
  const zIndex = useTransform(offset, (d) => Math.round(20 - 5 * Math.abs(d)))
  const mask = 'curve-' + project.id

  return (
    <motion.div className="page-position" style={{ transform, opacity, zIndex, '--bend': bend }}>
      <button
        className="card"
        style={{ '--phase': -index * 1.7 + 's' }}
        onClick={() => (current ? select(index, art.current.getBoundingClientRect()) : jump(index))}
        aria-haspopup={current ? 'dialog' : undefined}
        aria-label={(current ? 'Explore ' : 'Show ') + project.title}
        tabIndex={current ? 0 : -1}
        aria-current={current ? 'true' : undefined}
      >
        <div className="floating-page">
          <div className="page-outline" style={{ clipPath: 'url(#' + mask + ')' }}>
            <div className="project-page">
              <div className={project.showcase ? 'work-art site-cover' : 'work-art'} ref={art}>
                <img src={photo(project)} draggable="false" alt="" />
              </div>
              <div className="page-label meta">
                {index === 0 ? (
                  <>
                    <Sparkle fill="currentColor" size={15} /> Featured project
                  </>
                ) : (
                  project.field
                )}
                {project.year && <span> · {project.year}</span>}
              </div>
              <div className="project-caption">
                <h3>{project.title}</h3>
                <p>{project.summary}</p>
              </div>
              <span className="enter-button" aria-hidden="true">
                <ArrowUpRight />
              </span>
            </div>
          </div>
          <svg width="0" height="0" aria-hidden="true">
            <defs>
              <clipPath clipPathUnits="objectBoundingBox" id={mask}>
                <motion.path d={path} />
              </clipPath>
            </defs>
          </svg>
        </div>
      </button>
    </motion.div>
  )
}

export function Gallery({ select, projects }) {
  const count = projects.length
  const carousel = useCarousel(count)
  const { track, gestures, active, step, jump, onKeyDown } = carousel
  const reduced = useReducedMotion()
  return (
    <motion.div
      className="gallery"
      role="region"
      aria-roledescription="carousel"
      aria-label="Selected projects"
      onKeyDown={onKeyDown}
      initial={reduced ? false : { opacity: 0, y: 52, scale: 0.93 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.72, ease: [0.2, 0.78, 0.2, 1] }}
    >
      <div className="project-track" ref={track} {...gestures}>
        {projects.map((project, index) => (
          <ProjectCard key={project.id} {...{ project, index, select, carousel, count }} />
        ))}
      </div>
      <div className="carousel-bar wrap">
        <span className="drag-hint">
          <MoveHorizontal size={19} /> <span className="hidden md:inline">Drag to explore</span>
          <span className="md:hidden">Swipe to explore</span>
        </span>
        <div className="page-controls">
          <button className="circle" aria-label="Previous project" onClick={() => step(-1)}>
            <ArrowLeft size={20} />
          </button>
          <div className="page-markers">
            {projects.map((p, i) => (
              <button
                key={p.id}
                aria-label={'Go to ' + p.title}
                aria-current={i === active ? 'true' : undefined}
                onClick={() => jump(i)}
              />
            ))}
          </div>
          <button className="circle" aria-label="Next project" onClick={() => step(1)}>
            <ArrowRight size={20} />
          </button>
        </div>
        <span className="page-count" aria-live="polite" aria-atomic="true">
          <span className="sr-only">{projects[active].title} </span>
          <b>{number(active)}</b> / {number(count - 1)}
        </span>
      </div>
    </motion.div>
  )
}

// Start with the exact bounds of the clicked artwork. The image accelerates
// through the viewport while radial streaks stretch out from its center.
function Flight({ origin, project }) {
  const [complete, setComplete] = useState(false)
  if (complete) return null
  const rect = origin || { left: 0, top: 0, width: innerWidth, height: innerHeight }
  const dx = rect.left + rect.width / 2 - innerWidth / 2
  const dy = rect.top + rect.height / 2 - innerHeight / 2
  const fill = Math.max(innerWidth / rect.width, innerHeight / rect.height)
  const initial = 'translate(' + dx + 'px,' + dy + 'px) scale(1)'
  return (
    <div
      className="flight"
      aria-hidden="true"
      style={{ '--from': initial, '--fill': fill }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setComplete(true)
      }}
    >
      <img style={{ width: rect.width, height: rect.height }} src={photo(project)} alt="" />
      <div className="streaks">
        {Array.from({ length: 64 }, (_, i) => (
          <i
            key={i}
            style={{
              '--angle': i * 137.5 + 'deg',
              '--wait': ((i * 41) % 180) + 'ms',
              '--length': ((i * 17) % 20) + 7 + 'vmax',
            }}
          />
        ))}
      </div>
    </div>
  )
}

function DetailImage({ project }) {
  if (project.video)
    return (
      <video className="showcase w-full rounded-xl" controls playsInline preload="metadata"
        poster={photo(project)} src={project.video} aria-label={project.title + ' walkthrough'} />
    )
  if (project.showcase?.length)
    return <ProjectShowcase slides={project.showcase} website={project.website} />
  return (
    <div className="detail-image">
      <img src={photo(project)} alt="" />
    </div>
  )
}

export function ProjectDetail({ projectState, select, projects }) {
  const { index, origin } = projectState
  const dialog = useRef(null)
  const close = useRef(null)
  const reduced = useReducedMotion()
  const project = projects[index]
  useLayoutEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    const previous = document.body.style.overflow
    element.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      element.close()
      document.body.style.overflow = previous
      trigger?.focus({ preventScroll: true })
    }
  }, [])
  useLayoutEffect(() => {
    dialog.current.scrollTop = 0
    close.current.focus({ preventScroll: true })
  }, [index])
  function go(delta) {
    select((index + delta + projects.length) % projects.length)
  }
  return (
    <dialog
      className="project-world"
      ref={dialog}
      aria-labelledby="project-title"
      style={{ '--tone': project.color }}
      onCancel={(e) => {
        e.preventDefault()
        select(null)
      }}
      onKeyDown={(e) => {
        if (e.target.tagName === 'VIDEO') return
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
    >
      <div className="world-bar">
        <button
          ref={close}
          className="text-link close"
          aria-label="Close project"
          onClick={() => select(null)}
        >
          <X size={21} /> Close
        </button>
        <div className="flex items-center gap-4">
          <span className="counter">
            {number(index)} / {number(projects.length - 1)}
          </span>
          <button className="circle" aria-label="Previous project" onClick={() => go(-1)}>
            <ArrowLeft size={19} />
          </button>
          <button className="circle" aria-label="Next project" onClick={() => go(1)}>
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
      <article key={index} className="inside-project">
        {!reduced && <Flight origin={origin} project={project} />}
        <DetailImage project={project} />
        <div className="detail-copy" aria-live="polite">
          <p className="meta">
            {project.field}
            {project.year && ' · ' + project.year}
          </p>
          <h3 id="project-title">{project.title}</h3>
          <p>{project.body}</p>
          {project.detail && <p>{project.detail}</p>}
          {project.stack && (
            <div className="flex flex-wrap gap-2">
              {project.stack.map((tool) => (
                <small key={tool}>{tool}</small>
              ))}
            </div>
          )}
          {project.papers.map(paper => (
            <div className="paper-note" key={paper.id}>
              <p className="meta mb-2">Research paper</p>
              {paper.title}
              <div>
                <a className="text-link" href={paper.href} download={!paper.url}
                  target={paper.url ? '_blank' : undefined} rel="noopener noreferrer">
                  {paperLabel(paper.href)} {paper.url ? <ArrowUpRight size={17} /> : <Download size={17} />}
                </a>
              </div>
            </div>
          ))}
          {project.website && project.repository && (
            <a className="text-link" href={project.repository} target="_blank" rel="noopener noreferrer">
              View GitHub repository <ArrowUpRight size={17} />
            </a>
          )}
          {(project.website || project.repository || hasGithub) && (
            <a
              className={project.website ? 'pill primary visit-site' : 'text-link'}
              href={project.website || project.repository || github}
              target="_blank"
              rel="noopener noreferrer"
            >
              {project.website ? 'Visit ' + new URL(project.website).hostname : project.repository ? 'View GitHub repository' : 'GitHub profile'}
              <ArrowUpRight size={17} />
            </a>
          )}
        </div>
      </article>
    </dialog>
  )
}
