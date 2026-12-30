import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, PhoneCall } from 'lucide-react'
import { cn } from '../lib/utils'
import { CLINIC, SPECIALTIES } from './data'
import { SectionHeading } from './SectionHeading'

const POINTS = [
  'Historia clínica que acompaña cada atención',
  'Derivación directa a laboratorio e imágenes',
  'Seguimiento y recordatorios de tu próxima cita',
]

export function Specialties() {
  const [active, setActive] = useState(0)
  const [thumb, setThumb] = useState({ left: 0, width: 0, top: 0, height: 0, ready: false })
  const tabsRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  useLayoutEffect(() => {
    const container = tabsRef.current
    const el = tabRefs.current[active]
    if (!container || !el) return
    const measure = () => {
      setThumb({
        left: el.offsetLeft,
        width: el.offsetWidth,
        top: el.offsetTop,
        height: el.offsetHeight,
        ready: true,
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [active])

  const select = (index: number, scroll = true) => {
    const next = (index + SPECIALTIES.length) % SPECIALTIES.length
    setActive(next)
    if (!scroll) return
    const container = tabsRef.current
    const el = tabRefs.current[next]
    if (container && el) {
      const left = el.offsetLeft - (container.clientWidth - el.offsetWidth) / 2
      container.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return
    event.preventDefault()
    let next = active
    if (key === 'ArrowRight') next = (active + 1) % SPECIALTIES.length
    else if (key === 'ArrowLeft') next = (active - 1 + SPECIALTIES.length) % SPECIALTIES.length
    else if (key === 'Home') next = 0
    else next = SPECIALTIES.length - 1
    select(next)
    tabRefs.current[next]?.focus()
  }

  const specialty = SPECIALTIES[active]
  const Icon = specialty.icon

  return (
    <section
      id="especialidades"
      aria-labelledby="landing-especialidades-title"
      className="relative scroll-mt-28 py-14 sm:py-20 lg:py-24"
    >
      <div className="landing-container">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="min-w-0 lg:col-span-5">
            <div className="landing-reveal lg:sticky lg:top-28" data-reveal>
              <SectionHeading
                eyebrow="Especialidades"
                titleId="landing-especialidades-title"
                align="left"
                hideDescriptionOnMobile
                title={
                  <>
                    Más de 25 especialidades.
                    <br className="hidden sm:block" /> Un mismo cuidado.
                  </>
                }
                description="Cada especialista trabaja con tu historia clínica, así que no empiezas de cero: te escuchamos y coordinamos tu atención."
              />

              <ul className="mt-8 hidden space-y-3.5 sm:block">
                {POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[14px] leading-[1.55] text-ink-soft">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-900 text-white">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 sm:mt-8">
                <Link to="/agenda?nueva=1" className="landing-btn landing-btn-dark">
                  Reservar cita
                  <ArrowRight className="landing-btn-trail" aria-hidden="true" />
                </Link>
                <span className="hidden text-[12.5px] font-medium text-muted sm:inline">
                  ¿Dudas? Llámanos al{' '}
                  <a
                    href={CLINIC.centralHref}
                    className="font-semibold text-brand-700 tabular-nums transition-colors hover:text-brand-950"
                  >
                    {CLINIC.centralLabel}
                  </a>
                </span>
              </div>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <div
              className="landing-reveal landing-glass-strong min-w-0 rounded-[28px] p-2.5 sm:rounded-[30px] sm:p-4"
              data-reveal
              style={{ '--reveal-delay': '110ms' } as CSSProperties}
            >
              <div
                ref={tabsRef}
                role="tablist"
                aria-label="Especialidades médicas"
                onKeyDown={onKeyDown}
                className="relative flex w-full min-w-0 max-w-full gap-1 overflow-x-auto rounded-full border border-white/70 bg-white/55 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:p-1.5"
              >
                <span
                  aria-hidden="true"
                  className="landing-tab-thumb"
                  style={{
                    width: `${thumb.width}px`,
                    height: `${thumb.height}px`,
                    transform: `translate3d(${thumb.left}px, ${thumb.top}px, 0)`,
                    opacity: thumb.ready ? 1 : 0,
                  }}
                />
                {SPECIALTIES.map((item, index) => (
                  <button
                    key={item.id}
                    ref={(node) => {
                      tabRefs.current[index] = node
                    }}
                    type="button"
                    role="tab"
                    id={`landing-spec-tab-${item.id}`}
                    aria-selected={index === active}
                    aria-controls="landing-spec-panel"
                    tabIndex={index === active ? 0 : -1}
                    onClick={() => select(index)}
                    className={cn(
                      'relative z-10 shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-semibold tracking-[-0.01em] transition-colors duration-200 sm:px-4 sm:py-2.5 sm:text-[12.5px]',
                      index === active ? 'text-white' : 'text-ink-soft hover:text-brand-950',
                    )}
                  >
                    {item.shortName}
                  </button>
                ))}
              </div>

              <div className="px-2.5 pb-3 pt-5 sm:px-5 sm:pb-5 sm:pt-7">
                <div
                  key={specialty.id}
                  role="tabpanel"
                  id="landing-spec-panel"
                  aria-labelledby={`landing-spec-tab-${specialty.id}`}
                  className="landing-panel-in"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-brand-950 text-white shadow-[0_18px_34px_-18px_rgba(8,42,77,0.78)] sm:h-14 sm:w-14 sm:rounded-[20px]">
                        <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral-700">
                          Especialidad
                        </p>
                        <h3 className="mt-1 font-display text-[23px] font-bold leading-[1.05] tracking-[-0.04em] text-brand-950 sm:text-[32px]">
                          {specialty.name}
                        </h3>
                      </div>
                    </div>
                    <span className="hidden items-center gap-1.5 text-[11px] font-semibold text-brand-700 sm:inline-flex">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      Atención con cita previa
                    </span>
                  </div>

                  <p className="mt-4 max-w-[56ch] text-[14px] leading-[1.65] text-ink-soft sm:mt-5 sm:text-[15px] sm:leading-[1.72]">
                    {specialty.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 sm:mt-5">
                    {specialty.tags.map((tag) => (
                      <span key={tag} className="text-[12.5px] font-semibold text-brand-700">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-brand-900/10 pt-4 sm:mt-6 sm:pt-5">
                    <Link to="/agenda?nueva=1" className="landing-btn landing-btn-primary landing-btn-sm">
                      <CalendarDays aria-hidden="true" />
                      Reservar cita
                      <ArrowRight className="landing-btn-trail" aria-hidden="true" />
                    </Link>
                    <a href={CLINIC.centralHref} className="landing-btn landing-btn-glass landing-btn-sm hidden sm:inline-flex">
                      <PhoneCall aria-hidden="true" />
                      <span className="tabular-nums">{CLINIC.centralLabel}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-4 hidden px-2 text-[12px] leading-relaxed text-muted sm:block">
              Desliza o usa las flechas del teclado para explorar las especialidades. La lista completa
              se confirma al agendar tu cita.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
