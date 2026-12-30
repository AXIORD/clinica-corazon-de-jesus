import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, HeartPulse, PhoneCall, ShieldCheck } from 'lucide-react'
import { CLINIC } from './data'

const rise = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as CSSProperties

export function Hero() {
  return (
    <section
      id="inicio"
      aria-labelledby="landing-hero-title"
      className="landing-hero relative isolate overflow-hidden"
    >
      {/* Fondo fotográfico real: equipo quirúrgico de la clínica */}
      <img
        src="/landing/hero-team.webp"
        width={1800}
        height={1013}
        alt="Equipo quirúrgico de la Clínica Corazón de Jesús durante un procedimiento en quirófano."
        className="landing-hero-bg"
        fetchPriority="high"
        decoding="async"
      />
      <div className="landing-hero-overlay pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="landing-noise pointer-events-none absolute inset-0 z-[2] opacity-60" aria-hidden="true" />

      <div className="landing-container relative z-10 flex flex-col justify-center pb-14 pt-28 sm:pb-16 sm:pt-36 lg:min-h-[720px] lg:pb-24 lg:pt-40">
        <div className="max-w-[760px]">
          <p
            className="landing-rise flex flex-col items-start gap-1 text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-100/85 sm:flex-row sm:items-center sm:gap-x-3 sm:text-[11.5px]"
            style={rise(20)}
          >
            <span>Clínica Corazón de Jesús</span>
            <span className="hidden h-3 w-px bg-white/25 sm:block" aria-hidden="true" />
            <span className="text-brand-200">San Vicente de Cañete</span>
          </p>

          <h1
            id="landing-hero-title"
            className="landing-rise mt-5 text-balance font-display text-[clamp(2.5rem,7.6vw,5.7rem)] font-bold leading-[0.93] tracking-[-0.052em] text-white"
            style={rise(100)}
          >
            Cuidamos lo que
            <br />
            más <span className="landing-hero-accent">te late.</span>
          </h1>

          <p
            className="landing-rise mt-5 max-w-[54ch] text-[15.5px] leading-[1.65] text-brand-100/85 sm:text-[17.5px]"
            style={rise(190)}
          >
            Emergencia las 24 horas, más de 25 especialidades y diagnóstico por imagen de última
            generación, cerca de ti en San Vicente de Cañete.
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
              <PhoneCall aria-hidden="true" />
              Emergencia 24 h
              <span className="hidden h-4 w-px bg-brand-900/15 sm:block" aria-hidden="true" />
              <span className="tabular-nums text-brand-700">{CLINIC.centralLabel}</span>
            </a>
          </div>

          <p
            className="landing-rise mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-medium text-brand-100/75 sm:text-[12.5px]"
            style={rise(350)}
          >
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-200" aria-hidden="true" />
              Desde 2002 cuidando a Cañete
            </span>
            <span className="hidden h-3 w-px bg-white/20 sm:block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <HeartPulse className="h-4 w-4 text-[#ff9a9a]" aria-hidden="true" />
              Emergencia sin cita previa
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}
