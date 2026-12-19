import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Download, ArrowDown, ArrowUpRight } from 'lucide-react'
import { FaAws } from 'react-icons/fa'
import { VscAzure } from 'react-icons/vsc'
import { background, cv, cvEnabled } from './content'
import { creatorProfiles, handle } from './creatorProfiles'
import { useReducedMotion } from './useReducedMotion'
import DotPortrait from './DotPortrait'
import { clamp, ease, drawRoute } from './route'
import './about.css'

const stops = ['About me', 'Focus', ...Object.keys(background)]
const end = stops.length - 1
const notes = ['Hello!', 'What I chase', 'My toolkit', 'Spoken', 'Studies', 'Credentials', 'On stage']
const number = (i) => String(i + 1).padStart(2, '0')
const compact = window.matchMedia('(max-height: 615px), (max-width: 350px) and (max-height: 690px)')
function subscribeSize(update) {
  compact.addEventListener('change', update)
  return () => compact.removeEventListener('change', update)
}

function Intro() {
  return (
    <div className="bio">
      <p>
        I&apos;m <strong>Aboubaker Tounli</strong>, a final-year distributed systems engineering
        student at INPT, specializing in Cloud Computing and DevOps approaches.
      </p>
      <p>
        I design resilient cloud architectures, automate deployments with CI/CD and Infrastructure
        as Code, and optimize Kubernetes workloads and infrastructure, turning complex ops into
        scalable, cost-effective systems.
      </p>
      {cv && (cvEnabled ? (
        <a href={cv} download className="text-link">
          Download CV <Download size={17} />
        </a>
      ) : (
        <span className="text-link" aria-disabled="true" title="CV download coming soon">
          Download CV <Download size={17} />
        </span>
      ))}
    </div>
  )
}

function CreatorLinks() {
  return (
    <div className="creator-links">
      {creatorProfiles.map(([name, Icon, url]) => (
        <a
          key={name}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={name + ' · @' + handle + ' (opens in a new tab)'}
        >
          <span className={'creator-icon ' + name.toLowerCase()}>
            <Icon aria-hidden="true" />
          </span>
          <span className="text-link">{name} <ArrowUpRight size={17} /></span>
        </a>
      ))}
    </div>
  )
}

function CertificateBadges() {
  return (
    <div className="creator-links cert-badges" aria-hidden="true">
      <div>
        <span className="creator-icon aws">
          <FaAws />
        </span>
        <span className="text-link">AWS</span>
      </div>
      <div>
        <span className="creator-icon azure">
          <VscAzure />
        </span>
        <span className="text-link">Azure</span>
      </div>
    </div>
  )
}

function Stop({ index, active }) {
  const name = stops[index]
  const focus = name === 'Focus'
  const certs = name === 'Certificates'
  const creator = (creatorProfiles.length > 0 && focus) || certs
  return (
    <article
      className={'route-stop wrap ' + (index % 2 ? 'on-right' : 'on-left') + (creator ? ' creator' : '')}
      inert={!active}
      aria-hidden={!active}
      aria-label={name}
    >
      <div className="route-copy">
        <div className="route-title">
          <span className="note">{notes[index]}</span>
          <h2>
            {name}
            <span>.</span>
          </h2>
        </div>
        {index === 0 ? (
          <Intro />
        ) : focus ? (
          <div className="bio">
            <p>
              I care about systems that stay up under pressure: clear architectures, automated
              delivery, and infrastructure you can reason about.
            </p>
            <p>
              What drives me is closing the gap between code and production — cloud platforms,
              CI/CD, and Kubernetes done so teams ship faster without trading away reliability.
            </p>
          </div>
        ) : (
          <dl>
            {background[name].map(([term, description]) => (
              <div className="route-detail" key={term + description}>
                <dt>{term}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {index === 0 && <DotPortrait />}
      {creatorProfiles.length > 0 && focus && <CreatorLinks />}
      {certs && <CertificateBadges />}
    </article>
  )
}

export default function About() {
  const root = useRef(null)
  const scene = useRef(null)
  const route = useRef(null)
  const reduced = useReducedMotion()
  const [current, setCurrent] = useState(0)
  const short = useSyncExternalStore(subscribeSize, () => compact.matches)
  const staticView = reduced || short

  useEffect(() => {
    const element = root.current
    const viewport = scene.current
    const canvas = route.current
    const ctx = canvas.getContext('2d')
    const pages = Array.from(viewport.querySelectorAll('.route-stop'))
    const links = viewport.querySelector('.route-links')
    let w,
      h,
      frame = 0,
      position = 0,
      target = 0,
      last = 0,
      visible = false,
      lastCamera = -1,
      previous = -1
    function paint() {
      const unit = Math.floor(position)
      const t = position - unit
      const cam = staticView ? 0 : Math.min(end, unit + ease((t - 0.18) / 0.64))
      if (cam === lastCamera) return
      lastCamera = cam
      // Keep the next waypoint label clear of the floating social icons.
      const labelOpacity = ease((Math.abs(cam - stops.indexOf('Certificates')) - 0.25) / 0.35)
      drawRoute(ctx, w, h, cam, stops, labelOpacity)
      if (staticView) return
      const index = Math.floor(cam + 0.57)
      if (index !== previous) {
        previous = index
        setCurrent(index)
      }
      links.style.setProperty('--progress', cam / end)
      pages.forEach((page, i) => {
        const z = i - cam
        if (z <= -0.53 || z >= 0.92) {
          if (page.style.visibility !== 'hidden') page.style.visibility = 'hidden'
          return
        }
        // Each page approaches the viewer from the vanishing point and
        // passes the camera on its own side of the road.
        const side = i % 2 ? 1 : -1
        const opacity =
          z >= 0 ? 1 - ease((z - 0.36) / (w < 760 ? 0.28 : 0.44)) : 1 - ease((-z - 0.06) / 0.39)
        const scale = z >= 0 ? 1 / (1 + 1.42 * z) : 1 / (1 + 1.04 * z)
        const turn = Math.sin(cam * Math.PI)
        const shift = side * (scale - 1) * (w < 760 ? 12 : 17) + turn * Math.abs(z) * 14
        const lift = (scale - 1) * h * 0.084
        page.style.visibility = 'visible'
        page.style.opacity = opacity
        page.style.transform = `translate3d(${shift}%,${lift}px,0) scale(${scale}) rotate(${-turn * 1.25}deg)`
      })
    }
    function tick(time) {
      frame = 0
      const dt = Math.min(64, time - last)
      last = time
      position += (target - position) * (1 - Math.exp(-dt / 70))
      if (Math.abs(target - position) < 0.0005) position = target
      paint()
      if (target !== position) frame = requestAnimationFrame(tick)
    }
    function measure() {
      const rect = element.getBoundingClientRect()
      if (rect.height > h) target = clamp(-rect.top / (rect.height - h)) * (end + 0.26)
    }
    function scroll() {
      if (!visible || staticView) return
      measure()
      if (!frame && target !== position) frame = requestAnimationFrame(tick)
    }
    function resize() {
      if (!visible) return
      lastCamera = -1
      w = viewport.clientWidth
      h = viewport.clientHeight
      const ratio = Math.min(1.6, window.devicePixelRatio)
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      if (!staticView) {
        measure()
        position = target
      } else pages.forEach((page) => page.removeAttribute('style'))
      paint()
    }
    const size = new ResizeObserver(resize)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) resize()
      else {
        cancelAnimationFrame(frame)
        frame = 0
      }
    })
    size.observe(viewport)
    observer.observe(element)
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      size.disconnect()
      observer.disconnect()
      window.removeEventListener('scroll', scroll)
      cancelAnimationFrame(frame)
    }
  }, [staticView])

  function go(i) {
    if (staticView) {
      setCurrent(i)
      root.current.scrollIntoView({ behavior: 'instant' })
      return
    }
    const bounds = root.current.getBoundingClientRect()
    const distance = bounds.height - scene.current.offsetHeight
    window.scrollTo({
      top: scrollY + bounds.top + (distance * (i + 0.025)) / (end + 0.26),
      behavior: 'smooth',
    })
  }

  return (
    <section
      id="about"
      ref={root}
      className={staticView ? 'journey still' : 'journey'}
      data-name="About"
      aria-label="About me"
      style={{ '--distance': (end + 0.26) * 100 + 'svh' }}
    >
      <div className="drive" ref={scene}>
        <canvas ref={route} className="road" aria-hidden="true" />
        <div className="route-content">
          {stops.map((stop, i) => (
            <Stop key={stop} index={i} active={current === i} />
          ))}
        </div>
        <div className="route-bottom wrap">
          <div className="route-count">
            <b>{number(current)}</b> / {number(end)}
          </div>
          <div
            className="route-links"
            style={{ '--stops': stops.length }}
            role="group"
            aria-label="Background"
            onKeyDown={(e) => {
              if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
              e.preventDefault()
              const buttons = Array.from(e.currentTarget.children)
              const next = Math.min(
                end,
                Math.max(0, buttons.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1)),
              )
              buttons[next].focus({ preventScroll: true })
              go(next)
            }}
          >
            {stops.map((stop, i) => (
              <button key={stop} aria-label={stop} aria-pressed={current === i} onClick={() => go(i)}>
                {stop === 'Certificates' ? (
                  <><span className="short-label">Certs</span><span className="full-label">Certificates</span></>
                ) : stop === 'Languages' ? (
                  <><span className="short-label">Langs</span><span className="full-label">Languages</span></>
                ) : stop}
              </button>
            ))}
          </div>
          <button
            className="route-next"
            onClick={() => {
              if (current === end) document.getElementById('expertise').scrollIntoView()
              else go(current + 1)
            }}
          >
            {current === end ? 'Expertise' : staticView ? 'Next' : 'Scroll'} <ArrowDown size={16} />
          </button>
        </div>
      </div>
    </section>
  )
}
