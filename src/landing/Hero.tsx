import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  HeartPulse,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Siren,
} from 'lucide-react'
import { ClinicMark } from './ClinicMark'
import { CLINIC } from './data'
import { useLimaClock, useScrollParallax, useTilt } from './hooks'

const rise = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as CSSProperties

export function Hero() {
  const clock = useLimaClock()
  const parallaxRef = useScrollParallax<HTMLDivElement>(22)
  const tiltRef = useTilt<HTMLDivElement>(3)

  return (
    <section
      id="inicio"
      aria-labelledby="landing-hero-title"
      className="landing-hero relative overflow-hidden pb-8 pt-28 sm:pt-32 lg:pb-10 lg:pt-36"
    >
      <div className="landing-hero-aurora pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="landing-noise pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="landing-container relative">
        {/* Titular */}
        <div className="mx-auto flex max-w-[1040px] flex-col items-center text-center">
          <a
            href="#ubicacion"
            className="landing-rise landing-glass-chip inline-flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-[12px] font-semibold tracking-[-0.01em] text-ink-soft transition-transform duration-200 hover:-translate-y-0.5"
            style={rise(30)}
          >
            <ClinicMark size={28} />
            <span className="whitespace-nowrap">Clínica Corazón de Jesús</span>
            <span className="h-3 w-px bg-brand-900/15" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline">San Vicente de Cañete</span>
            <span className="sm:hidden">Cañete</span>
          </a>

          <h1
            id="landing-hero-title"
            className="landing-rise mt-7 text-balance font-display text-[clamp(2.25rem,8.4vw,6.5rem)] font-bold leading-[0.92] tracking-[-0.052em] text-brand-950"
            style={rise(100)}
          >
            Cuidamos lo que
            <br />
            más <span className="landing-hero-accent">te late.</span>
          </h1>

          <p
            className="landing-rise mt-6 max-w-[640px] text-balance text-[16px] leading-[1.65] text-ink-soft sm:text-[18px]"
            style={rise(190)}
          >
            Emergencia las 24 horas, más de 25 especialidades y diagnóstico por imagen de última
            generación. Todo cerca de ti, en San Vicente de Cañete.
          </p>

          <div
            className="landing-rise mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center"
            style={rise(280)}
          >
            <Link to="/agenda?nueva=1" className="landing-btn landing-btn-primary landing-btn-lg">
              <CalendarDays aria-hidden="true" />
              Reservar cita
              <ArrowRight className="landing-btn-trail" aria-hidden="true" />
            </Link>
            <a href={CLINIC.centralHref} className="landing-btn landing-btn-glass landing-btn-lg">
              <span className="landing-pulse text-[#c00000]" aria-hidden="true" />
              Emergencia 24 h
              <span className="hidden h-4 w-px bg-brand-900/15 sm:block" aria-hidden="true" />
              <span className="tabular-nums text-brand-700">{CLINIC.centralLabel}</span>
            </a>
          </div>

          <p
            className="landing-rise mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12.5px] font-medium text-muted"
            style={rise(350)}
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-500" aria-hidden="true" />
              Desde 2002 cuidando a Cañete
            </span>
            <span className="hidden h-3 w-px bg-brand-900/15 sm:block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <HeartPulse className="h-4 w-4 text-[#c00000]" aria-hidden="true" />
              Emergencia sin cita previa
            </span>
          </p>
        </div>

        {/* Mosaico fotográfico real */}
        <div className="landing-rise relative mt-12 sm:mt-14 lg:mt-16" style={rise(420)}>
          <div ref={parallaxRef} className="grid gap-3.5 sm:gap-4 lg:grid-cols-12">
            {/* Foto principal: equipo quirúrgico real */}
            <div className="lg:col-span-8">
              <div
                ref={tiltRef}
                className="landing-tilt landing-hero-main relative h-[360px] overflow-hidden rounded-[28px] bg-brand-950 shadow-[0_44px_96px_-52px_rgba(8,42,77,0.8)] sm:h-[470px] sm:rounded-[36px] lg:h-[608px]"
              >
                <img
                  src="/landing/hero-team.webp"
                  width={1800}
                  height={1013}
                  alt="Equipo quirúrgico de la Clínica Corazón de Jesús durante un procedimiento en quirófano."
                  className="landing-hero-img"
                  fetchPriority="high"
                  decoding="async"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-brand-950/85 via-brand-950/10 to-brand-950/30"
                  aria-hidden="true"
                />
                <div className="landing-tilt-glare pointer-events-none absolute inset-0" aria-hidden="true" />

                <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2 sm:inset-x-5 sm:top-5">
                  <span className="landing-glass-chip-dark inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[11.5px] font-semibold text-white">
                    <span className="landing-pulse text-[#ff8a8a]" aria-hidden="true" />
                    Emergencia 24 h
                    <span className="h-3 w-px bg-white/25" aria-hidden="true" />
                    <span className="font-medium text-brand-100/85">Abierta ahora</span>
                  </span>
                  <span className="landing-glass-chip-dark hidden items-center gap-2 rounded-full px-3.5 py-2 text-[11.5px] font-semibold text-white sm:inline-flex">
                    <MapPin className="h-3.5 w-3.5 text-brand-200" aria-hidden="true" />
                    Cañete
                    {clock && (
                      <>
                        <span className="h-3 w-px bg-white/25" aria-hidden="true" />
                        <span className="font-medium tabular-nums text-brand-100/85">{clock}</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 sm:inset-x-6 sm:bottom-6">
                  <div className="landing-glass-chip-dark max-w-[440px] rounded-[22px] px-4 py-3.5 sm:px-5 sm:py-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200/85 sm:text-[10.5px]">
                      Quirófano · Equipo quirúrgico
                    </p>
                    <p className="mt-1.5 font-display text-[19px] font-semibold leading-[1.14] tracking-[-0.03em] text-white sm:text-[24px]">
                      Manos expertas, tecnología de primer nivel.
                    </p>
                  </div>
                  <a
                    href="#clinica"
                    className="landing-icon-round hidden shrink-0 sm:inline-flex"
                    aria-label="Conocer la clínica"
                  >
                    <ArrowDown className="h-[18px] w-[18px]" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Columna lateral: sede real + emergencia */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:col-span-4 lg:h-[608px] lg:grid-cols-1 lg:grid-rows-[1.55fr_1fr]">
              <a
                href="#ubicacion"
                className="landing-lift group relative h-[224px] overflow-hidden rounded-[26px] bg-brand-900 shadow-[0_36px_72px_-46px_rgba(8,42,77,0.75)] sm:h-[250px] sm:rounded-[32px] lg:h-auto lg:min-h-0"
              >
                <img
                  src="/landing/sede.webp"
                  width={1000}
                  height={1414}
                  alt="Fachada de la Clínica Corazón de Jesús en la Av. Mariscal Benavides, San Vicente de Cañete."
                  className="landing-hero-img landing-hero-img-sede"
                  decoding="async"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-brand-950/90 via-brand-950/10 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4">
                  <div className="landing-glass-chip-dark rounded-[20px] px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200/85">
                        Nuestra sede
                      </p>
                      <ArrowUpRight
                        className="h-4 w-4 text-white/85 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 text-[13.5px] font-semibold leading-snug tracking-[-0.015em] text-white sm:text-[15px]">
                      Av. Mariscal Benavides N.º 565
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-medium text-brand-100/75">
                      San Vicente de Cañete
                    </p>
                  </div>
                </div>
              </a>

              <a
                href={CLINIC.centralHref}
                className="landing-lift landing-emergency-tile group relative flex h-[224px] flex-col justify-between overflow-hidden rounded-[26px] p-5 text-white shadow-[0_36px_72px_-46px_rgba(8,42,77,0.75)] sm:h-[250px] sm:rounded-[32px] sm:p-6 lg:h-auto lg:min-h-0 lg:p-5 xl:p-6"
                aria-label={`Llamar a emergencia al ${CLINIC.centralLabel}`}
              >
                <span
                  className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-coral-500/30 blur-3xl"
                  aria-hidden="true"
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral-300">
                      Emergencia
                    </p>
                    <p className="mt-1 font-display text-[34px] font-bold leading-none tracking-[-0.05em] sm:text-[36px]">
                      24 horas
                    </p>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-coral-200">
                    <Siren className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <div className="relative">
                  <p className="max-w-[26ch] text-[12.5px] leading-[1.5] text-brand-100/75">
                    Atención inmediata todos los días del año, con ambulancia tipo III disponible.
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <span className="font-display text-[19px] font-semibold tabular-nums tracking-[-0.025em] text-white xl:text-[21px]">
                      {CLINIC.centralLabel}
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-coral-500 text-white transition-transform duration-300 group-hover:scale-105">
                      <PhoneCall className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
