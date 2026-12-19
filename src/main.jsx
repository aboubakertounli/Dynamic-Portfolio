import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Menu,
  Minus,
  Plus,
  X,
} from 'lucide-react'
import { FaGithub, FaLinkedinIn } from 'react-icons/fa6'
import { creatorProfiles } from './creatorProfiles'
import { MotionConfig, motion, useScroll, AnimatePresence } from 'motion/react'
import { useReducedMotion } from './useReducedMotion'
import Artboard from './Artboard'
import Distortion from './Distortion'
import { Gallery, ProjectDetail } from './Projects'
import Services from './Services'
import { Sound } from './Atmosphere'
import { email, github, linkedin, cv, cvEnabled, hasGithub } from './content'
import { portfolio, paperLabel } from './portfolio'
import About from './About'
import ParticleText from './ParticleText'
import './styles.css'

const sections = ['Home', 'Projects', 'About', 'Expertise', 'Experience', 'Research']
const socials = [
  ...(hasGithub ? [['GitHub', FaGithub, github]] : []),
  ['LinkedIn', FaLinkedinIn, linkedin],
  ...creatorProfiles,
]
function Socials() {
  return (
    <div className="socials flex items-center">
      {socials.map(([name, Icon, url]) => (
        <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={name} title={name}>
          <Icon />
        </a>
      ))}
    </div>
  )
}

function Header({ sections: navSections = sections }) {
  const [active, setActive] = useState('Home')
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { scrollYProgress } = useScroll()
  const menuButton = useRef(null)
  useEffect(() => {
    if (!open) return
    const closeOutside = (e) => {
      if (!e.target.closest('header')) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])
  useEffect(() => {
    const items = [...navSections, 'Contact'].map((name) => document.getElementById(name.toLowerCase()))
    function track() {
      setScrolled(window.scrollY > 28)
      const current = items.filter((el) => el?.getBoundingClientRect().top <= innerHeight * 0.38)
      setActive(
        window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
          ? 'Contact'
          : (current.at(-1)?.dataset.name ?? 'Home'),
      )
    }
    track()
    window.addEventListener('scroll', track, { passive: true })
    window.addEventListener('resize', track)
    return () => {
      window.removeEventListener('scroll', track)
      window.removeEventListener('resize', track)
    }
  }, [navSections])
  return (
    <header
      className={scrolled || open ? 'filled' : ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          menuButton.current.focus()
        }
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <div className="wrap topbar flex items-center justify-between">
        <a href="#home" aria-label="Aboubaker Tounli home" onClick={() => setOpen(false)}>
          <img className="logo" alt="" src="./mark.svg" />
        </a>
        <nav id="navigation" className={open ? 'opened' : ''} aria-label="Main">
          {navSections.map((name) => (
            <a
              key={name}
              aria-current={active === name ? 'location' : undefined}
              onClick={() => setOpen(false)}
              href={'#' + name.toLowerCase()}
            >
              {name}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <a href="#contact" className="pill talk" onClick={() => setOpen(false)}>
            Let's talk <ArrowUpRight size={17} />
          </a>
          <button
            ref={menuButton}
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="navigation"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
            onKeyDown={(e) => {
              if (open && e.key === 'Tab' && !e.shiftKey) {
                e.preventDefault()
                document.querySelector('#navigation a').focus()
              }
            }}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <motion.div className="progress" style={{ scaleX: scrollYProgress }} />
    </header>
  )
}

function Hero() {
  return (
    <section className="hero" id="home" data-name="Home">
      <Distortion />
      <div className="hero-inner">
        <Artboard />
        <div className="flex actions justify-center flex-wrap">
          <a className="pill primary" href="#projects">
            View projects <ArrowDown size={18} />
          </a>
          {cv && (cvEnabled ? (
            <a className="pill secondary" href={cv} download>
              Download CV <Download size={17} />
            </a>
          ) : (
            <button type="button" className="pill secondary" disabled aria-disabled="true" title="CV download coming soon">
              Download CV <Download size={17} />
            </button>
          ))}
        </div>
      </div>
      <div className="wrap hero-foot flex items-center justify-between">
        <Socials />
        <a className="scroll-link" href="#projects">
          <span className="mouse" />
          Scroll to explore
        </a>
        <Sound />
      </div>
    </section>
  )
}

function Reveal({ children, className = '' }) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 25 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -4% 0px' }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

function Heading({ name, title, children }) {
  return (
    <Reveal className="heading flex flex-wrap justify-between items-end gap-6">
      <div>
        <span className="note">
          {
            { Projects: 'Selected', Expertise: 'What I build', About: 'Hello!', Experience: 'My journey', Research: 'Research' }[
              name
            ]
          }
        </span>
        <h2>
          {title}
          <span>.</span>
        </h2>
      </div>
      {children}
    </Reveal>
  )
}

function Projects({ select, projects }) {
  return (
    <section id="projects" data-name="Projects" className="section">
      <Distortion />
      <div className="wrap">
        <Heading name="Projects" title="Projects">
          {hasGithub && (
            <a className="text-link" href={github} target="_blank" rel="noreferrer">
              GitHub profile <ArrowUpRight size={18} />
            </a>
          )}
        </Heading>
      </div>
      <Gallery select={select} projects={projects} />
    </section>
  )
}


function CertificateViewer({ selected, select, credentials }) {
  const dialog = useRef(null)
  const [zoom, setZoom] = useState(false)
  const [name, url, preview = url] = selected
  const index = credentials.indexOf(selected)
  function step(delta) {
    setZoom(false)
    select(credentials[(index + delta + credentials.length) % credentials.length])
  }
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  return (
    <dialog className="certificate-viewer" ref={dialog} aria-labelledby="certificate-name"
      onClose={() => select(null)}
      onClick={e => { if (e.target === e.currentTarget) dialog.current.close() }}
      onKeyDown={e => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}>
      <div>
        <strong id="certificate-name" aria-live="polite">{name}</strong>
        <button aria-label="Close certificate" onClick={() => dialog.current.close()}><X /></button>
      </div>
      <div className="certificate-image" key={url}>
        <img src={preview} alt={name + ' certificate'} className={zoom ? 'zoomed' : ''} />
      </div>
      <div>
        <button aria-label="Previous certificate" onClick={() => step(-1)}>←</button>
        <span>{index + 1} / {credentials.length}</span>
        <button aria-label="Next certificate" onClick={() => step(1)}>→</button>
        <button className="ml-auto" aria-label={zoom ? 'Zoom out' : 'Zoom in'} onClick={() => setZoom(!zoom)}>
          {zoom ? <Minus /> : <Plus />}
        </button>
        <a href={url} download aria-label="Download certificate"><Download /></a>
      </div>
    </dialog>
  )
}

function StackSection({ name, children, theme = '' }) {
  const card = useRef(null)
  useEffect(() => {
    const panel = card.current
    // A tall card must scroll through its last row before the next one covers it.
    // Recalculate as the experience accordion changes height.
    const resize = new ResizeObserver(([entry]) => {
      panel.style.setProperty('--panel-height', entry.borderBoxSize[0].blockSize + 'px')
    })
    resize.observe(panel, { box: 'border-box' })
    return () => resize.disconnect()
  }, [])
  return (
    <section className="stack-slot" id={name.toLowerCase()} data-name={name}>
      <div ref={card} className={'stack-panel ' + theme}>
        <div className="wrap">{children}</div>
      </div>
    </section>
  )
}

function Experience({ experience }) {
  const credentials = experience.flatMap(role => role[4] ?? [])
  const [expanded, setExpanded] = useState(0)
  const [selected, select] = useState(null)
  return (
    <StackSection name="Experience" theme="sheet">
      <Heading name="Experience" title="Experience" />
      {selected && <CertificateViewer credentials={credentials} selected={selected} select={select} />}
      {experience.map(([title, company, year, body, certificates], i) => (
        <Reveal key={i}>
          <button
            className="row experience"
            aria-expanded={expanded === i}
            onClick={() => setExpanded(expanded === i ? null : i)}
          >
            <span className="meta">{year}</span>
            <div className="grow">
              {title}
              <p className="muted text-base mt-1">{company}</p>
              {certificates && <span className="certificate-count">{certificates.length} certificate{certificates.length > 1 && 's'}</span>}
            </div>
            {expanded === i ? <Minus /> : <Plus />}
          </button>
          <AnimatePresence initial={false}>
            {expanded === i && (
              <motion.div
                className="overflow-hidden"
                initial={{ height: 0 }}
                animate={{ height: 'auto' }}
                exit={{ height: 0 }}
              >
                <div className="job-desc muted">
                  <p>{body}</p>
                  {certificates && (
                    <ul className="credentials">
                      {certificates.map(cert => (
                        <li key={cert[1]}>
                          <button aria-haspopup="dialog" onClick={() => select(cert)}>
                            <span>{cert[0]}</span>
                            <Plus size={18} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>
      ))}
    </StackSection>
  )
}


function Research({ select, papers, projects }) {
  return (
    <StackSection name="Research">
      <Heading name="Research" title="Publications" />
      {papers.map(paper => {
        const index = projects.findIndex(project => project.id === paper.projectId)
        const format = paper.url ? 'Link' : paper.href.endsWith('.pdf') ? 'PDF' : 'DOCX'
        return (
          <Reveal key={paper.id}>
            <div className="row paper">
              <span className="meta">{format} · {paper.year}</span>
              <a className="grow max-w-3xl" href={paper.href} download={!paper.url}
                target={paper.url ? '_blank' : undefined} rel="noopener noreferrer">
                {paper.title}
                <span className="text-link mt-2 flex w-fit">
                  {paperLabel(paper.href)} {paper.url ? <ArrowUpRight size={18} /> : <Download size={18} />}
                </span>
              </a>
              {index >= 0 && (
                <button className="text-link whitespace-nowrap ml-auto" onClick={() => select(index)} aria-haspopup="dialog">
                  View project <ArrowUpRight size={18} />
                </button>
              )}
            </div>
          </Reveal>
        )
      })}
    </StackSection>
  )
}

function Contact() {
  const [status, setStatus] = useState('')
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setStatus('Copied')
    } catch {
      setStatus('Select the address to copy it')
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus(''), 2600)
  }
  return (
    <footer id="contact" data-name="Contact">
      <div className="wrap">
        <div className="contact-type">
          <span className="note">Contact</span>
          <h2>
            <ParticleText measure>LET’S TALK</ParticleText>
            <span className="contact-period">.</span>
          </h2>
          <div className="email flex gap-4 items-center">
            <a href={'mailto:' + email}>
              <ParticleText>{email}</ParticleText>
            </a>
            <button className="circle" onClick={copy} aria-label="Copy email address">
              {status === 'Copied' ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <p className="contact-meta muted">
            <a href={linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          </p>
          <p role="status" className="text-sm mt-3 h-5">
            {status}
          </p>
        </div>
        <div className="end flex items-center justify-between flex-wrap gap-6">
          <Socials />
          <span>© {new Date().getFullYear()} Aboubaker Tounli</span>
          <a href="#home" className="text-link">
            Back to top <ArrowUp size={17} />
          </a>
        </div>
      </div>
    </footer>
  )
}

function App({ gallery, roles, papers }) {
  const [project, setProject] = useState(null)
  const nav = papers.length ? sections : sections.filter((name) => name !== 'Research')
  // A direct section link can load before React has mounted its target.
  useEffect(() => {
    if (location.hash && !window.scrollY) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
  }, [])
  function select(index, origin = null) {
    setProject(index === null ? null : { index, origin })
  }
  return (
    <MotionConfig reducedMotion="user">
      <a href="#projects" className="skip">
        Skip to projects
      </a>
      <Header sections={nav} />
      <main>
        <Hero />
        <Projects select={select} projects={gallery} />
        <About />
        <Services projects={gallery} select={select}>
          <Heading name="Expertise" title="Expertise" />
        </Services>
        <Experience experience={roles} />
        {papers.length > 0 && <Research select={select} papers={papers} projects={gallery} />}
      </main>
      <Contact />
      {project !== null && <ProjectDetail projects={gallery} projectState={project} select={select} />}
    </MotionConfig>
  )
}

async function mount() {
  const root = createRoot(document.getElementById('root'))
  if (location.pathname === '/dashboard') {
    const { default: Dashboard } = await import('./Dashboard')
    root.render(<Dashboard />)
    return
  }
  let changes = []
  try {
    const response = await fetch('./api/entries', { signal: AbortSignal.timeout(3500) })
    if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
      changes = await response.json()
    }
  } catch {
    // The bundled portfolio is also available on a static host or during an outage.
  }
  root.render(<App {...portfolio(changes)} />)
}
mount()
