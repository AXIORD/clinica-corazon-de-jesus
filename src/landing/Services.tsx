import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BriefcaseMedical, Droplets, Eye, PhoneCall, Scan, ShieldCheck, Siren } from 'lucide-react'
import { CLINIC, EXTRA_SERVICES } from './data'
import { SectionHeading } from './SectionHeading'

const IMAGING_TAGS = [
  'Resonancia 1.5 T',
  'Tomografía multicorte',
  'Mamografía tomosíntesis',
  'Rayos X digital',
  'Ecografía 2D–6D',
  'Arco en C',
]

const BENTO_DELAY = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties

export function Services() {
  return (
    <section
      id="servicios"
      aria-labelledby="landing-servicios-title"
      className="relative scroll-mt-28 py-16 sm:py-20 lg:py-24"
    >
      <div className="landing-container">
        <div className="landing-reveal" data-reveal>
          <SectionHeading
            eyebrow="Servicios"
            titleId="landing-servicios-title"
            align="center"
            title={
              <>
                Todo lo que tu salud necesita,
                <br className="hidden sm:block" /> en un solo lugar.
              </>
            }
            description="De la emergencia al diagnóstico especializado: infraestructura moderna, tecnología de última generación y un equipo que te acompaña en cada paso."
          />
        </div>

        <div className="mt-11 grid gap-3.5 sm:mt-14 sm:grid-cols-2 sm:gap-4 lg:mt-16 lg:grid-cols-12 lg:auto-rows-[272px]">
          {/* Diagnóstico por imagen */}
          <article
            className="landing-reveal landing-lift group relative flex min-h-[470px] flex-col justify-end overflow-hidden rounded-[28px] bg-brand-950 p-6 text-white shadow-card sm:col-span-2 sm:min-h-[500px] sm:rounded-[34px] sm:p-8 lg:col-span-7 lg:row-span-2 lg:min-h-0 lg:p-10"
            data-reveal
          >
            <img
              src="/landing/imaging.webp"
              width={1800}
              height={1186}
              alt="Médico cirujano realizando un procedimiento guiado por ecografía en la Clínica Corazón de Jesús."
              className="absolute inset-0 h-full w-full object-cover object-[58%_50%] transition-transform duration-[1200ms] ease-[var(--ease-out)] group-hover:scale-[1.04]"
              loading="lazy"
              decoding="async"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#031a31] via-[#031a31]/68 to-[#031a31]/20"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#031a31]/80 via-[#031a31]/22 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute left-5 top-5 z-10 flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-100/90 sm:left-8 sm:top-8 sm:text-[10.5px] lg:left-10 lg:top-10">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-md">
                <Scan className="h-4 w-4 text-coral-200" aria-hidden="true" />
              </span>
              Diagnóstico por imagen
            </div>

            <div className="relative z-10 max-w-[580px]">
              <h3 className="text-balance font-display text-[clamp(1.9rem,3.4vw,2.95rem)] font-bold leading-[0.98] tracking-[-0.045em] text-white">
                El centro de imágenes más completo de la región.
              </h3>
              <p className="mt-4 max-w-[48ch] text-[14px] leading-[1.65] text-brand-100/78 sm:text-[15px]">
                Resonancia magnética, tomografía, mamografía, rayos X y ecografía en un solo lugar,
                con equipos de última generación.
              </p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {IMAGING_TAGS.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11.5px] font-semibold tracking-[-0.005em] text-white/90 backdrop-blur-md"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
              <Link
                to="/agenda?nueva=1"
                className="landing-btn landing-btn-light landing-btn-sm mt-6"
              >
                Agendar un estudio
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Emergencia 24 h */}
          <a
            href={CLINIC.centralHref}
            className="landing-reveal landing-lift landing-emergency-tile group relative flex min-h-[264px] flex-col justify-between overflow-hidden rounded-[28px] p-6 text-white shadow-card sm:rounded-[34px] sm:p-7 lg:col-span-5"
            data-reveal
            style={BENTO_DELAY(80)}
            aria-label={`Llamar a emergencia al ${CLINIC.centralLabel}`}
          >
            <span
              className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full bg-coral-500/30 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-coral-300">
                  Emergencia · 24 horas
                </p>
                <h3 className="mt-2.5 max-w-[15ch] font-display text-[26px] font-bold leading-[1.02] tracking-[-0.042em] text-white sm:text-[29px]">
                  Siempre despiertos por ti.
                </h3>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-coral-200">
                <Siren className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <div className="relative mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="text-[11.5px] font-medium text-brand-100/70">
                  Atención inmediata sin cita previa. Central:
                </p>
                <p className="mt-1 font-display text-[23px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-[25px]">
                  {CLINIC.centralLabel}
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coral-500 text-white shadow-[0_12px_24px_-12px_rgba(192,0,0,0.9)] transition-transform duration-300 group-hover:scale-105">
                <PhoneCall className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
            </div>
          </a>

          {/* Oftalmología y Óptica */}
          <article
            className="landing-reveal landing-lift group relative flex min-h-[264px] overflow-hidden rounded-[28px] border border-white/80 bg-white/85 shadow-card sm:rounded-[34px] lg:col-span-5"
            data-reveal
            style={BENTO_DELAY(140)}
          >
            <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between p-5 sm:p-6 lg:p-6 xl:p-7">
              <div>
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">
                  <Eye className="h-4 w-4 text-coral-500" aria-hidden="true" />
                  Oftalmología y Óptica
                </p>
                <h3 className="mt-3 font-display text-[24px] font-bold leading-[1.02] tracking-[-0.04em] text-brand-950 sm:text-[26px]">
                  Ver bien cambia todo.
                </h3>
                <p className="mt-2.5 max-w-[31ch] text-[13px] leading-[1.55] text-ink-soft">
                  Cirugía de catarata, refractiva y queratocono con la Dra. Grecia Cano.
                </p>
              </div>
              <Link to="/agenda?nueva=1" className="landing-text-link mt-4">
                Agendar evaluación
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="relative w-[41%] shrink-0 py-2.5 pr-2.5 sm:w-[43%]">
              <div className="relative h-full w-full overflow-hidden rounded-[20px] bg-brand-900">
                <img
                  src="/landing/oftalmologia.webp"
                  width={1000}
                  height={1250}
                  alt="Oftalmóloga operando con microscopio quirúrgico en la Clínica Corazón de Jesús."
                  className="h-full w-full object-cover object-[50%_32%] transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.05]"
                  loading="lazy"
                  decoding="async"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-brand-950/40 to-transparent"
                  aria-hidden="true"
                />
              </div>
            </div>
          </article>

          {/* Cirugía y hospitalización */}
          <article
            className="landing-reveal landing-lift group relative flex min-h-[276px] flex-col justify-end overflow-hidden rounded-[28px] bg-brand-950 p-6 text-white shadow-card sm:rounded-[34px] lg:col-span-4 lg:min-h-0"
            data-reveal
            style={BENTO_DELAY(60)}
          >
            <img
              src="/landing/cirugia.webp"
              width={900}
              height={1599}
              alt="Equipo quirúrgico durante una operación en la Clínica Corazón de Jesús."
              className="absolute inset-0 h-full w-full object-cover object-[50%_45%] transition-transform duration-[1100ms] ease-[var(--ease-out)] group-hover:scale-[1.05]"
              loading="lazy"
              decoding="async"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#031a31] via-[#031a31]/72 to-[#031a31]/15"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#031a31]/70 via-[#031a31]/20 to-transparent"
              aria-hidden="true"
            />
            <div className="relative">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-coral-200">
                <BriefcaseMedical className="h-4 w-4" aria-hidden="true" />
                Cirugía y hospitalización
              </p>
              <h3 className="mt-2.5 max-w-[17ch] font-display text-[22px] font-bold leading-[1.05] tracking-[-0.04em] text-white">
                Cuidado quirúrgico de principio a fin.
              </h3>
              <p className="mt-2 max-w-[31ch] text-[12.5px] leading-[1.55] text-brand-100/75">
                Quirófanos equipados, sala de partos y habitaciones para tu recuperación.
              </p>
            </div>
          </article>

          {/* Laboratorio clínico */}
          <article
            className="landing-reveal landing-lift group flex min-h-[276px] flex-col overflow-hidden rounded-[28px] border border-white/80 bg-white/85 p-2.5 shadow-card sm:rounded-[34px] lg:col-span-4 lg:min-h-0"
            data-reveal
            style={BENTO_DELAY(120)}
          >
            <div className="relative h-[124px] shrink-0 overflow-hidden rounded-[22px] bg-brand-900 lg:h-[112px]">
              <img
                src="/landing/laboratorio.webp"
                width={1200}
                height={675}
                alt="Profesional de laboratorio realizando una extracción de sangre."
                className="h-full w-full object-cover object-center transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.05]"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="flex flex-1 flex-col justify-center px-3 pb-2 pt-4 sm:px-4">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600">
                <Droplets className="h-4 w-4 text-coral-500" aria-hidden="true" />
                Laboratorio clínico
              </p>
              <h3 className="mt-2 font-display text-[21px] font-bold leading-[1.05] tracking-[-0.038em] text-brand-950">
                Resultados que orientan tu tratamiento.
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-[1.5] text-ink-soft">
                Análisis clínicos, banco de sangre y pruebas especializadas.
              </p>
            </div>
          </article>

          {/* Salud ocupacional */}
          <article
            className="landing-reveal landing-lift group relative flex min-h-[276px] flex-col justify-end overflow-hidden rounded-[28px] bg-brand-900 p-6 text-white shadow-card sm:col-span-2 sm:rounded-[34px] lg:col-span-4 lg:min-h-0"
            data-reveal
            style={BENTO_DELAY(180)}
          >
            <img
              src="/landing/salud-ocupacional.webp"
              width={1600}
              height={800}
              alt="Evaluación auditiva en cabina insonora como parte de la salud ocupacional."
              className="absolute inset-0 h-full w-full object-cover object-[62%_45%] transition-transform duration-[1100ms] ease-[var(--ease-out)] group-hover:scale-[1.05]"
              loading="lazy"
              decoding="async"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#031a31] via-[#031a31]/74 to-[#031a31]/20"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#031a31]/74 via-[#031a31]/22 to-transparent"
              aria-hidden="true"
            />
            <div className="relative">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-coral-200">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Salud ocupacional
              </p>
              <h3 className="mt-2.5 max-w-[18ch] font-display text-[22px] font-bold leading-[1.05] tracking-[-0.04em] text-white">
                El bienestar de tu equipo, en buenas manos.
              </h3>
              <p className="mt-2 max-w-[34ch] text-[12.5px] leading-[1.55] text-brand-100/75">
                Exámenes médicos ocupacionales, audiometría, espirometría y capacitaciones.
              </p>
            </div>
          </article>
        </div>

        {/* Otros servicios */}
        <div className="landing-reveal mt-8 flex flex-col items-center gap-4 sm:mt-10" data-reveal>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-muted">
            También encontrarás
          </p>
          <ul className="flex flex-wrap justify-center gap-2">
            {EXTRA_SERVICES.map((service) => (
              <li
                key={service}
                className="rounded-full border border-brand-900/10 bg-white/65 px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[-0.005em] text-ink-soft backdrop-blur-sm"
              >
                {service}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
