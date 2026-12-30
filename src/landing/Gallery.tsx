import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { ArrowLeft, ArrowRight, MoveHorizontal } from 'lucide-react'
import { cn } from '../lib/utils'
import { GALLERY, TECH_SPECS } from './data'
import { SectionHeading } from './SectionHeading'
import { clamp, projectMomentum, rubberband, runSpring } from './spring'

type DragState = {
  pointerId: number
  startX: number
  startOffset: number
  moved: boolean
  samples: { x: number; t: number }[]
  velocity: number
}

const GALLERY_LENGTH = GALLERY.length

export function Gallery() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const xRef = useRef(0)
  const snapPointsRef = useRef<number[]>([])
  const cancelRef = useRef<(() => void) | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const indexRef = useRef(0)
  const [index, setIndex] = useState(0)
  const [dragging, setDragging] = useState(false)

  const apply = useCallback((value: number) => {
    xRef.current = value
    const track = trackRef.current
    if (track) track.style.transform = `translate3d(${value}px, 0, 0)`
  }, [])

  /** Mide tarjetas, calcula puntos de anclaje y rellena el final para alinear la última tarjeta. */
  const measure = useCallback(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return
    const first = track.firstElementChild as HTMLElement | null
    if (!first) return

    const cardWidth = first.offsetWidth
    const tail = Math.max(0, viewport.clientWidth - cardWidth)
    track.style.paddingRight = `${tail}px`

    const cards = Array.from(track.children) as HTMLElement[]
    const base = cards[0].offsetLeft
    snapPointsRef.current = cards.map((card) => -(card.offsetLeft - base))

    const safeIndex = clamp(indexRef.current, 0, cards.length - 1)
    apply(snapPointsRef.current[safeIndex] ?? 0)
  }, [apply])

  useEffect(() => {
    measure()
    const viewport = viewportRef.current
    if (!viewport) return
    let firstRun = true
    const observer = new ResizeObserver(() => {
      if (firstRun) {
        firstRun = false
        return
      }
      cancelRef.current?.()
      cancelRef.current = null
      measure()
    })
    observer.observe(viewport)
    return () => {
      observer.disconnect()
      cancelRef.current?.()
      cancelRef.current = null
    }
  }, [measure])

  const goTo = useCallback(
    (rawIndex: number, velocity = 0, damping = 1) => {
      const points = snapPointsRef.current
      if (!points.length) return
      const nextIndex = clamp(rawIndex, 0, points.length - 1)
      const target = points[nextIndex]
      cancelRef.current?.()
      cancelRef.current = null
      indexRef.current = nextIndex
      setIndex(nextIndex)

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        apply(target)
        return
      }
      cancelRef.current = runSpring(xRef.current, target, {
        response: 0.44,
        damping,
        velocity,
        onUpdate: apply,
        onComplete: () => {
          cancelRef.current = null
        },
      })
    },
    [apply],
  )

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const viewport = viewportRef.current
    if (!viewport) return
    cancelRef.current?.()
    cancelRef.current = null
    viewport.setPointerCapture(event.pointerId)
    const now = performance.now()
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startOffset: xRef.current,
      moved: false,
      samples: [{ x: event.clientX, t: now }],
      velocity: 0,
    }
    setDragging(true)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const viewport = viewportRef.current
    const points = snapPointsRef.current
    if (!viewport || !points.length) return

    const now = performance.now()
    const dx = event.clientX - drag.startX
    if (!drag.moved && Math.abs(dx) > 4) drag.moved = true

    const min = points[points.length - 1]
    let raw = drag.startOffset + dx
    if (raw > 0) raw = rubberband(raw, viewport.clientWidth)
    else if (raw < min) raw = min - rubberband(min - raw, viewport.clientWidth)
    apply(raw)

    drag.samples.push({ x: event.clientX, t: now })
    while (drag.samples.length > 2 && now - drag.samples[0].t > 120) drag.samples.shift()
    const first = drag.samples[0]
    const elapsed = now - first.t
    if (elapsed > 0) drag.velocity = ((event.clientX - first.x) / elapsed) * 1000
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    setDragging(false)
    const viewport = viewportRef.current
    if (viewport?.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId)

    const points = snapPointsRef.current
    if (!points.length) return

    if (!drag.moved || cancelled) {
      goTo(indexRef.current, 0, 1)
      return
    }

    const now = performance.now()
    drag.samples.push({ x: event.clientX, t: now })
    while (drag.samples.length > 2 && now - drag.samples[0].t > 120) drag.samples.shift()
    const first = drag.samples[0]
    const elapsed = now - first.t
    const rawVelocity = elapsed > 0 ? ((event.clientX - first.x) / elapsed) * 1000 : 0
    const velocity = clamp(rawVelocity, -4200, 4200)

    const projected = xRef.current + projectMomentum(velocity, 0.998)
    let targetIndex = indexRef.current
    let bestDistance = Number.POSITIVE_INFINITY
    points.forEach((point, pointIndex) => {
      const distance = Math.abs(point - projected)
      if (distance < bestDistance) {
        bestDistance = distance
        targetIndex = pointIndex
      }
    })

    const damping = Math.abs(velocity) > 220 ? 0.8 : 1
    goTo(targetIndex, velocity, damping)
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goTo(indexRef.current + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goTo(indexRef.current - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      goTo(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      goTo(GALLERY_LENGTH - 1)
    }
  }

  return (
    <section
      id="clinica"
      aria-labelledby="landing-clinica-title"
      className="landing-dark-section landing-on-dark relative scroll-mt-24 overflow-hidden py-14 text-white sm:py-20 lg:py-24"
    >
      <div className="landing-container relative">
        <div
          className="landing-reveal grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-end lg:gap-12"
          data-reveal
        >
          <SectionHeading
            tone="dark"
            eyebrow="Así es la clínica"
            titleId="landing-clinica-title"
            align="left"
            title={
              <>
                Tecnología de primer nivel.
                <br className="hidden sm:block" /> Calidez de casa.
              </>
            }
          />
          <p className="hidden max-w-[44ch] text-[15px] leading-[1.72] text-brand-100/70 lg:block lg:justify-self-end lg:pb-1">
            Recorre nuestros espacios y equipos: un centro de imágenes completo, quirófanos
            equipados y un equipo que se toma el tiempo de escucharte.
          </p>
        </div>

        <div className="landing-reveal mt-7 sm:mt-12" data-reveal>
          <div
            ref={viewportRef}
            role="region"
            aria-roledescription="carrusel"
            aria-label="Recorrido fotográfico por la Clínica Corazón de Jesús"
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => endDrag(event, false)}
            onPointerCancel={(event) => endDrag(event, true)}
            className={cn('landing-gallery-viewport', dragging && 'is-dragging')}
          >
            <div ref={trackRef} className="landing-gallery-track">
              {GALLERY.map((item, itemIndex) => (
                <figure
                  key={item.src}
                  className="landing-gallery-card"
                  role="group"
                  aria-roledescription="diapositiva"
                  aria-label={`${itemIndex + 1} de ${GALLERY_LENGTH}: ${item.title}`}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    draggable={false}
                    decoding="async"
                    className="h-full w-full object-cover"
                    style={{ objectPosition: item.position ?? '50% 50%' }}
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#031a31] via-[#031a31]/15 to-transparent"
                    aria-hidden="true"
                  />
                  <figcaption className="pointer-events-none absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4">
                    <div className="landing-glass-chip-dark rounded-[18px] px-3.5 py-3 sm:rounded-[20px] sm:px-4 sm:py-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200/85">
                        {item.meta}
                      </p>
                      <p className="mt-1 font-display text-[19px] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-[22px]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[11.5px] leading-[1.45] text-brand-100/75 sm:text-[12.5px]">
                        {item.caption}
                      </p>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          {/* Controles del carrusel */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 sm:mt-6">
            <div className="flex items-center gap-4">
              <span className="hidden items-center gap-2 text-[11.5px] font-medium text-brand-100/55 sm:inline-flex">
                <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
                Arrastra para explorar
              </span>
              <div className="-mx-1 flex items-center">
                {GALLERY.map((item, itemIndex) => (
                  <button
                    key={item.src}
                    type="button"
                    onClick={() => goTo(itemIndex)}
                    className="flex h-7 items-center px-1"
                    aria-label={`Ir a la fotografía ${itemIndex + 1}: ${item.title}`}
                    aria-current={itemIndex === index ? 'true' : undefined}
                  >
                    <span
                      className="landing-dot block"
                      aria-hidden="true"
                      style={{ width: itemIndex === index ? 26 : 6 }}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="font-display text-[12.5px] font-semibold tabular-nums tracking-[0.1em] text-brand-100/65">
                <span className="text-white">{String(index + 1).padStart(2, '0')}</span>
                {' / '}
                {String(GALLERY_LENGTH).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="landing-gallery-btn"
                  onClick={() => goTo(index - 1)}
                  disabled={index === 0}
                  aria-label="Fotografía anterior"
                >
                  <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="landing-gallery-btn"
                  onClick={() => goTo(index + 1)}
                  disabled={index === GALLERY_LENGTH - 1}
                  aria-label="Fotografía siguiente"
                >
                  <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Ficha técnica */}
        <div
          className="landing-reveal mt-9 grid grid-cols-2 gap-x-5 gap-y-5 border-t border-white/10 pt-6 sm:mt-14 sm:gap-x-8 sm:gap-y-7 sm:pt-8 lg:grid-cols-4"
          data-reveal
        >
          {TECH_SPECS.map((spec) => (
            <div key={spec.label}>
              <p className="font-display text-[24px] font-bold leading-none tracking-[-0.045em] text-white sm:text-[30px]">
                {spec.value}
              </p>
              <p className="mt-2 text-[9.5px] font-bold uppercase leading-[1.4] tracking-[0.14em] text-coral-300 sm:mt-3 sm:text-[10.5px] sm:tracking-[0.18em]">
                {spec.label}
              </p>
              <p className="mt-1.5 hidden max-w-[30ch] text-[13px] leading-[1.55] text-brand-100/65 lg:block">
                {spec.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
