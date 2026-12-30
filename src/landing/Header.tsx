import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, LogIn, Menu, PhoneCall, X } from 'lucide-react'
import { ClinicMark } from './ClinicMark'
import { cn } from '../lib/utils'
import { CLINIC, NAV_LINKS } from './data'
import { useActiveSection, useScrolled } from './hooks'

const SECTION_IDS: readonly string[] = NAV_LINKS.map((link) => link.id)

export function Header() {
  const [open, setOpen] = useState(false)
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false })
  const scrolled = useScrolled(14)
  const active = useActiveSection(SECTION_IDS)
  const headerRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLElement>(null)

  /* Indicador deslizante de la sección activa (como un segmented control). */
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const update = () => {
      const target = nav.querySelector<HTMLElement>(`[data-nav-id="${active}"]`)
      if (!target) {
        setPill((previous) => (previous.ready ? { ...previous, ready: false } : previous))
        return
      }
      const navRect = nav.getBoundingClientRect()
      const rect = target.getBoundingClientRect()
      setPill({ left: rect.left - navRect.left, width: rect.width, ready: true })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [active])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    const media = window.matchMedia('(min-width: 1024px)')
    const onMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    media.addEventListener('change', onMediaChange)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      media.removeEventListener('change', onMediaChange)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  return (
    <header ref={headerRef} className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="landing-container pt-3 sm:pt-4">
        <div
          className={cn(
            'landing-header-bar pointer-events-auto relative flex items-center justify-between gap-2 rounded-[24px] border px-3 py-2.5 sm:gap-3 sm:rounded-full sm:px-4',
            scrolled && 'is-scrolled',
          )}
        >
          {/* Marca */}
          <a
            href="#inicio"
            onClick={() => setOpen(false)}
            className="flex min-w-0 items-center gap-2.5 rounded-full sm:gap-3"
            aria-label="Clínica Corazón de Jesús S.A.C. — Ir al inicio"
          >
            <ClinicMark size={40} />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold leading-[1.15] tracking-[-0.03em] text-brand-950 sm:text-[15px]">
                Clínica Corazón de Jesús
              </span>
              <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.18em] text-brand-600 sm:text-[9.5px]">
                S.A.C. · Cañete
              </span>
            </span>
          </a>

          {/* Navegación de escritorio */}
          <nav
            ref={navRef}
            aria-label="Secciones de la página"
            className="relative hidden items-center lg:flex"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-1 bottom-1 rounded-full bg-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_10px_20px_-14px_rgba(8,42,77,0.45)] transition-[transform,width,opacity] duration-[420ms] ease-[var(--ease-out)]"
              style={{
                width: `${pill.width}px`,
                transform: `translate3d(${pill.left}px, 0, 0)`,
                opacity: pill.ready ? 1 : 0,
              }}
            />
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                data-nav-id={link.id}
                aria-current={active === link.id ? 'location' : undefined}
                className={cn(
                  'relative z-10 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold tracking-[-0.012em] transition-colors duration-200 xl:px-4',
                  active === link.id ? 'text-brand-950' : 'text-ink-soft hover:text-brand-950',
                )}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Acciones */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href={CLINIC.centralHref}
              className="hidden items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-[12.5px] font-semibold tracking-[-0.01em] text-ink transition-colors duration-200 hover:bg-white/70 xl:inline-flex"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#c00000]" aria-hidden="true" />
              Emergencia 24 h
            </a>
            <Link
              to="/"
              aria-label="Ingresar al sistema"
              title="Ingresar al sistema"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/55 text-ink-soft shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-[background-color,color,transform] duration-200 hover:bg-white hover:text-brand-950 active:scale-95 lg:inline-flex"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/agenda?nueva=1"
              className="landing-btn landing-btn-primary landing-btn-sm hidden sm:inline-flex"
            >
              <CalendarDays aria-hidden="true" />
              Reservar cita
            </Link>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/75 bg-white/75 text-brand-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_22px_-16px_rgba(8,42,77,0.5)] transition-[transform,background-color] duration-150 hover:bg-white active:scale-95 lg:hidden"
              aria-expanded={open}
              aria-controls="landing-mobile-menu"
              aria-label={open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            >
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>

          {/* Menú móvil (hoja de cristal) */}
          <div
            id="landing-mobile-menu"
            className="landing-mobile-menu lg:hidden"
            data-open={open}
            inert={!open}
            aria-hidden={!open}
          >
            <div className="landing-mobile-sheet max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-[28px] p-3 sm:p-4">
              <nav aria-label="Secciones de la página (móvil)" className="flex flex-col">
                {NAV_LINKS.map((link, index) => (
                  <a
                    key={link.id}
                    href={`#${link.id}`}
                    onClick={() => setOpen(false)}
                    className="group flex items-center justify-between rounded-2xl px-2.5 py-3.5 transition-colors duration-200 hover:bg-brand-900/[0.04]"
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-display text-[11px] font-bold tabular-nums tracking-[0.16em] text-coral-500">
                        0{index + 1}
                      </span>
                      <span className="font-display text-[21px] font-semibold tracking-[-0.03em] text-brand-950">
                        {link.label}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </nav>
              <div className="mt-3 flex flex-col gap-2">
                <Link
                  to="/agenda?nueva=1"
                  onClick={() => setOpen(false)}
                  className="landing-btn landing-btn-primary w-full"
                >
                  <CalendarDays aria-hidden="true" />
                  Reservar cita
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <a href={CLINIC.centralHref} className="landing-btn landing-btn-glass h-11 min-h-0 text-[13px]">
                    <PhoneCall aria-hidden="true" />
                    Emergencia
                  </a>
                  <Link
                    to="/"
                    onClick={() => setOpen(false)}
                    className="landing-btn landing-btn-glass h-11 min-h-0 text-[13px]"
                  >
                    Ingresar
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </div>
                <p className="pt-1 text-center text-[12px] font-medium text-muted">
                  Emergencia 24 h · <span className="tabular-nums">{CLINIC.centralLabel}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
