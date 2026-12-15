import { useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'

export default function ProjectShowcase({ slides, website }) {
  const [index, setIndex] = useState(0)
  const [inside, setInside] = useState(false)
  const lightbox = useRef(null)
  const start = useRef(null)
  const slide = slides[index]
  const groups = [...new Set(slides.map(item => item.group).filter(Boolean))]
  const previews = groups.includes('Website interface')
  const label = inside ? 'Neurons' : slide.label
  const alt = inside ? 'Illustration of neurons and their connections' : slide.alt
  const kind = slide.group || (website
    ? new URL(website).hostname
    : slide.concept || inside
      ? 'Concept illustration'
      : (slide.platform || 'Platform') + ' screenshot')

  function show(next) {
    setInside(false)
    setIndex((next + slides.length) % slides.length)
  }
  function navigate(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.stopPropagation()
    e.preventDefault()
    show(index + (e.key === 'ArrowRight' ? 1 : -1))
  }
  const swipe = {
    onTouchStart(e) {
      start.current = e.touches.length === 1 ? e.touches[0] : null
    },
    onTouchMove(e) {
      if (e.touches.length > 1) start.current = null
    },
    onTouchEnd(e) {
      if (!start.current) return
      const dx = e.changedTouches[0].clientX - start.current.clientX
      const dy = e.changedTouches[0].clientY - start.current.clientY
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1))
      start.current = null
    },
  }
  return (
    <section
      className={'showcase site-gallery' + (slide.platform ? ' cross-platform' : slide.group ? ' grouped' : '')}
      aria-label={website ? 'Website screenshots' : 'Platform gallery'}
      onKeyDown={navigate}
    >
      {previews && (
        <div className="section-previews" role="group" aria-label="Screenshot categories">
          {groups.map(group => {
            const first = slides.findIndex(item => item.group === group)
            return (
              <button key={group} aria-pressed={slide.group === group} onClick={() => show(first)}>
                <img src={slides[first].src} alt="" />
                {group}
              </button>
            )
          })}
        </div>
      )}
      <div className="detail-image" {...swipe}>
        <button
          className="open-slide"
          aria-label={'Enlarge ' + label + ' image'}
          aria-haspopup="dialog"
          onClick={() => lightbox.current.showModal()}
        >
          <img
            key={slide.src}
            className={'slide-image' + (inside ? ' away' : '')}
            src={slide.src}
            alt={inside ? '' : alt}
          />
          {slide.closeUp && (
            <img
              className={'neurons' + (inside ? ' inside' : '')}
              src={slide.closeUp}
              alt={inside ? alt : ''}
            />
          )}
          <span className="expand-slide">
            <Maximize2 size={17} />
          </span>
        </button>
        {previews ? (
          <span className="art-label">{slide.group} · {slide.label}</span>
        ) : slide.group ? (
          <div className="gallery-groups" role="group" aria-label="Screenshot categories">
            {groups.map(group => (
              <button key={group} aria-pressed={slide.group === group}
                onClick={() => show(slides.findIndex(item => item.group === group))}>
                {group}
              </button>
            ))}
          </div>
        ) : website ? (
          <a className="art-label" href={website} target="_blank" rel="noopener noreferrer">
            {kind} <ArrowUpRight size={15} />
          </a>
        ) : (
          <span className="art-label">{kind}</span>
        )}
        {slide.closeUp && (
          <button className="dive" aria-pressed={inside} onClick={() => setInside(!inside)}>
            {inside ? (
              <>
                <ArrowLeft size={17} /> Brain overview
              </>
            ) : (
              <>
                Zoom into neurons <ArrowUpRight size={17} />
              </>
            )}
          </button>
        )}
      </div>
      {slide.group?.endsWith(' results') && (
        <p className="result-caption" aria-live="polite">{slide.alt}</p>
      )}
      <div className="slide-options" role="group" aria-label="Choose a view">
        {slides.map((item, i) => item.group === slide.group && (
          <button key={item.src} aria-pressed={index === i} onClick={() => show(i)}>
            <img src={item.src} alt="" />
            {item.label}
          </button>
        ))}
      </div>
      <dialog
        className="slide-viewer"
        ref={lightbox}
        aria-label="Enlarged project image"
        onCancel={(e) => e.stopPropagation()}
      >
        <div className="slide-bar">
          <span aria-live="polite">
            {label} <span>{kind}</span>
          </span>
          <button className="circle" aria-label="Close image" onClick={() => lightbox.current.close()}>
            <X size={20} />
          </button>
        </div>
        <div className="large-art" {...swipe}>
          <img key={slide.src} src={inside ? slide.closeUp : slide.src} alt={alt} />
        </div>
        <div className="slide-controls">
          <button className="circle" aria-label="Previous image" onClick={() => show(index - 1)}>
            <ChevronLeft />
          </button>
          <span>
            {index + 1} / {slides.length}
          </span>
          <button className="circle" aria-label="Next image" onClick={() => show(index + 1)}>
            <ChevronRight />
          </button>
        </div>
      </dialog>
    </section>
  )
}
