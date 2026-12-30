import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock,
  MapPin,
  PhoneCall,
  Siren,
} from 'lucide-react'
import { ClinicMark } from './ClinicMark'
import { CLINIC } from './data'
import { SectionHeading } from './SectionHeading'
import { CaneteMap } from './CaneteMap'

export function Location() {
  return (
    <section
      id="ubicacion"
      aria-labelledby="landing-ubicacion-title"
      className="relative scroll-mt-28 overflow-hidden py-14 sm:py-20 lg:py-24"
    >
      <div className="landing-container">
        <div className="landing-reveal" data-reveal>
          <SectionHeading
            eyebrow="Ubicación y contacto"
            titleId="landing-ubicacion-title"
            align="left"
            hideDescriptionOnMobile
            title={
              <>
                Estamos en el corazón
                <br className="hidden sm:block" /> de Cañete.
              </>
            }
            description="Visítanos en nuestra sede o llámanos antes de venir. Con gusto te orientamos para tu consulta o para una atención de emergencia."
          />
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3.5 sm:gap-5 lg:mt-12 lg:grid-cols-12 lg:gap-6">
          <div className="flex min-w-0 flex-col gap-3.5 lg:col-span-5 lg:gap-5">
            {/* Emergencia 24 h */}
            <div
              className="landing-reveal landing-emergency-tile landing-on-dark relative overflow-hidden rounded-[26px] p-5 text-white shadow-[0_36px_80px_-50px_rgba(8,42,77,0.8)] sm:rounded-[30px] sm:p-7"
              data-reveal
            >
              <span
                className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-coral-500/25 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral-200 sm:text-[10.5px]">
                  Emergencia 24 horas
                </p>
                <Siren className="h-5 w-5 text-coral-300/80" aria-hidden="true" />
              </div>

              <h3 className="relative mt-3 max-w-[18ch] font-display text-[22px] font-bold leading-[1.05] tracking-[-0.038em] text-white sm:mt-4 sm:text-[30px] sm:tracking-[-0.04em]">
                Cuando más lo necesitas, estamos despiertos.
              </h3>

              <div className="relative mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-4 sm:mt-6 sm:pt-5">
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-brand-100/55">
                    Central
                  </p>
                  <a
                    href={CLINIC.centralHref}
                    className="mt-1 inline-block font-display text-[24px] font-bold leading-none tracking-[-0.03em] text-white tabular-nums transition-colors duration-200 hover:text-coral-200 sm:text-[28px]"
                  >
                    {CLINIC.centralLabel}
                  </a>
                </div>
                <a
                  href={CLINIC.centralHref}
                  aria-label={`Llamar a la central de emergencia ${CLINIC.centralLabel}`}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coral-500 text-white shadow-[0_14px_28px_-12px_rgba(192,0,0,0.95)] transition-[background-color,transform] duration-200 hover:bg-coral-600 active:scale-95 sm:h-11 sm:w-11"
                >
                  <PhoneCall className="h-[18px] w-[18px]" aria-hidden="true" />
                </a>
              </div>

              <div className="relative mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] font-semibold tabular-nums sm:mt-4 sm:text-[14px]">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-brand-100/55">
                  Celulares
                </span>
                <a
                  href={CLINIC.mobileAHref}
                  className="text-white transition-colors duration-200 hover:text-coral-200"
                >
                  {CLINIC.mobileA}
                </a>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <a
                  href={CLINIC.mobileBHref}
                  className="text-white transition-colors duration-200 hover:text-coral-200"
                >
                  {CLINIC.mobileB}
                </a>
              </div>

              <p className="relative mt-3 flex items-center gap-2 text-[11px] font-medium text-brand-100/60 sm:mt-4 sm:text-[11.5px]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-coral-300" aria-hidden="true" />
                Abierta todos los días del año, sin cita previa.
              </p>
            </div>

            {/* Dirección y consulta externa */}
            <div
              className="landing-reveal landing-glass-strong rounded-[26px] p-5 sm:rounded-[30px] sm:p-7"
              data-reveal
              style={{ '--reveal-delay': '90ms' } as CSSProperties}
            >
              <div className="flex items-start gap-3.5 sm:gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-950 text-white sm:h-11 sm:w-11">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">
                    Dirección
                  </p>
                  <p className="mt-1.5 text-[16px] font-bold leading-snug tracking-[-0.025em] text-brand-950 sm:text-[17px]">
                    {CLINIC.address}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">
                    {CLINIC.city}, Lima — Perú
                  </p>
                  <a
                    href={CLINIC.mapsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="landing-text-link mt-2.5"
                  >
                    Abrir en Google Maps
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-3.5 border-t border-brand-900/10 pt-4 sm:mt-5 sm:gap-4 sm:pt-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-brand-900/10 bg-white/80 text-brand-700 sm:h-11 sm:w-11">
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">
                    Consulta externa
                  </p>
                  <p className="mt-1.5 text-[13px] leading-[1.6] text-ink-soft">
                    Agenda tu cita en línea y elige el día y la hora que mejor te acomoden.
                  </p>
                  <Link to="/agenda?nueva=1" className="landing-text-link mt-2.5">
                    Reservar cita
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Mapa referencial */}
          <div
            className="landing-reveal min-w-0 lg:col-span-7"
            data-reveal
            style={{ '--reveal-delay': '140ms' } as CSSProperties}
          >
            <div className="relative h-[300px] w-full overflow-hidden rounded-[26px] border border-white/80 bg-[#e6eff8] shadow-[0_40px_86px_-54px_rgba(8,42,77,0.6)] sm:h-[420px] sm:rounded-[32px] lg:h-full lg:min-h-[560px]">
              <CaneteMap className="absolute inset-0 h-full w-full" />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#e6eff8] to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-[24px] border border-white/75 bg-white/92 p-3 shadow-float backdrop-blur-xl sm:inset-x-5 sm:bottom-5 sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <ClinicMark size={42} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold tracking-[-0.02em] text-brand-950 sm:text-[13.5px]">
                        Clínica Corazón de Jesús S.A.C.
                      </p>
                      <p className="mt-0.5 text-[11.5px] font-medium leading-snug text-muted sm:truncate">
                        Av. Mariscal Benavides N.º 565 · San Vicente de Cañete
                      </p>
                    </div>
                  </div>
                  <a
                    href={CLINIC.mapsHref}
                    target="_blank"
                    rel="noreferrer"
                    className="landing-btn landing-btn-dark landing-btn-sm h-10 min-h-0 w-full shrink-0 px-4 text-[12px] sm:w-auto"
                  >
                    Cómo llegar
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
