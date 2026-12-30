import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BriefcaseMedical,
  Droplets,
  Eye,
  PhoneCall,
  Plus,
  Scan,
  ShieldCheck,
  Siren,
} from 'lucide-react'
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
      className="relative scroll-mt-28 py-14 sm:py-20 lg:py-24"
    >
      <div className="landing-container">
        <div className="landing-reveal" data-reveal>
          <SectionHeading
            eyebrow="Servicios"
            titleId="landing-servicios-title"
            align="center"
            hideDescriptionOnMobile
            title={
              <>
                Todo lo que tu salud necesita,
                <br className="hidden sm:block" /> en un solo lugar.
              </>
            }
            description="De la emergencia al diagnóstico especializado: infraestructura moderna, tecnología de última generación y un equipo que te acompaña en cada paso."
          />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:mt-16 lg:grid-cols-12 lg:auto-rows-[272px]">
          {/* Diagnóstico por imagen */}
          <article
            className="landing-reveal landing-lift group relative col-span-2 flex min-h-[300px] flex-col justify-end overflow-hidden rounded-[26px] bg-brand-950 p-5 text-white shadow-card sm:min-h-[360px] sm:rounded-[34px] sm:p-7 lg:col-span-7 lg:row-span-2 lg:min-h-0 lg:p-10"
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
            <div className="absolute left-4 top-4 z-10 flex items-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.14em] text-brand-100/90 sm:left-8 sm:top-8 sm:gap-2.5 sm:text-[10.5px] sm:tracking-[0.18em] lg:left-10 lg:top-10">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-md sm:h-9 sm:w-9">
                <Scan className="h-3.5 w-3.5 text-coral-200 sm:h-4 sm:w-4" aria-hidden="true" />
              </span>
              Diagnóstico por imagen
            </div>

            <div className="relative z-10 max-w-[580px]">
              <h3 className="text-balance font-display text-[24px] font-bold leading-[1] tracking-[-0.042em] text-white sm:text-[34px] lg:text-[clamp(1.9rem,3.4vw,2.95rem)] lg:leading-[0.98] lg:tracking-[-0.045em]">
                El centro de imágenes más completo de la región.
              </h3>
              <p className="mt-4 hidden max-w-[48ch] text-[14px] leading-[1.65] text-brand-100/78 lg:block lg:text-[15px]">
                Resonancia magnética, tomografía, mamografía, rayos X y ecografía en un solo lugar,
                con equipos de última generación.
              </p>
              <ul className="mt-3.5 flex flex-wrap gap-1.5 sm:mt-5 sm:gap-2">
                {IMAGING_TAGS.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold tracking-[-0.005em] text-white/90 backdrop-blur-md sm:px-3 sm:py-1.5 sm:text-[11.5px]"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
              <Link
                to="/agenda?nueva=1"
                className="landing-btn landing-btn-light landing-btn-sm mt-5 hidden lg:inline-flex lg:mt-6"
              >
                Agendar un estudio
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Emergencia 24 h */}
          <a
            href={CLINIC.centralHref}
            className="landing-reveal landing-lift landing-emergency-tile group relative col-span-2 flex min-h-[172px] flex-col justify-between overflow-hidden rounded-[26px] p-5 text-white shadow-card sm:col-span-1 sm:min-h-[230px] sm:rounded-[34px] sm:p-7 lg:col-span-5 lg:min-h-0"
            data-reveal
            style={BENTO_DELAY(80)}
            aria-label={`Llamar a emergencia al ${CLINIC.centralLabel}`}
          >
            <span
              className="pointer-events-none absolute -right-14 -top-16 h-52 w-52 rounded-full bg-coral-500/30 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-coral-300 sm:text-[10px] sm:tracking-[0.18em]">
                  Emergencia · 24 horas
                </p>
                <h3 className="mt-2 font-display text-[21px] font-bold leading-[1.02] tracking-[-0.04em] text-white sm:mt-2.5 sm:text-[29px] sm:tracking-[-0.042em]">
                  Siempre despiertos
                  <br />
                  por ti.
                </h3>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-coral-200 sm:h-11 sm:w-11">
                <Siren className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
            </div>
            <div className="relative mt-4 flex items-end justify-between gap-3 border-t border-white/10 pt-3.5 sm:mt-5 sm:pt-4">
              <div>
                <p className="hidden text-[11.5px] font-medium text-brand-100/70 lg:block">
                  Atención inmediata sin cita previa. Central:
                </p>
                <p className="font-display text-[19px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums sm:mt-1 sm:text-[25px]">
                  {CLINIC.centralLabel}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-coral-500 text-white shadow-[0_12px_24px_-12px_rgba(192,0,0,0.9)] transition-transform duration-300 group-hover:scale-105 sm:h-10 sm:w-10">
                <PhoneCall className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
              </span>
            </div>
          </a>

          {/* Oftalmología y Óptica */}
          <article
            className="landing-reveal landing-lift group relative col-span-2 flex min-h-[152px] overflow-hidden rounded-[26px] border border-white/80 bg-white/85 shadow-card sm:min-h-[230px] sm:rounded-[34px] lg:col-span-5 lg:min-h-0"
            data-reveal
            style={BENTO_DELAY(140)}
          >
            <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-6 lg:p-6 xl:p-7">
              <div>
                <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.13em] text-brand-600 sm:gap-2 sm:text-[10px] sm:tracking-[0.18em]">
                  <Eye className="h-3.5 w-3.5 text-coral-500 sm:h-4 sm:w-4" aria-hidden="true" />
                  Oftalmología y Óptica
                </p>
                <h3 className="mt-2.5 font-display text-[21px] font-bold leading-[1.02] tracking-[-0.038em] text-brand-950 sm:mt-3 sm:text-[26px] sm:tracking-[-0.04em]">
                  Ver bien cambia todo.
                </h3>
                <p className="mt-2.5 hidden max-w-[31ch] text-[13px] leading-[1.55] text-ink-soft lg:block">
                  Cirugía de catarata, refractiva y queratocono con la Dra. Grecia Cano.
                </p>
              </div>
              <Link to="/agenda?nueva=1" className="landing-text-link mt-4 hidden lg:inline-flex">
                Agendar evaluación
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="relative w-[38%] shrink-0 py-2 pr-2 sm:w-[43%] sm:py-2.5 sm:pr-2.5">
              <div className="relative h-full w-full overflow-hidden rounded-[16px] bg-brand-900 sm:rounded-[20px]">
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
            className="landing-reveal landing-lift group relative col-span-1 flex min-h-[196px] flex-col justify-end overflow-hidden rounded-[24px] bg-brand-950 p-4 text-white shadow-card sm:rounded-[34px] sm:p-6 lg:col-span-4 lg:min-h-0"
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
              <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase leading-[1.35] tracking-[0.1em] text-coral-200 sm:gap-2 sm:text-[10px] sm:tracking-[0.18em]">
                <BriefcaseMedical className="hidden h-4 w-4 sm:block" aria-hidden="true" />
                Cirugía y hospitalización
              </p>
              <h3 className="mt-2 max-w-[17ch] font-display text-[17px] font-bold leading-[1.06] tracking-[-0.03em] text-white sm:mt-2.5 sm:text-[22px] sm:tracking-[-0.04em]">
                Cuidado quirúrgico de principio a fin.
              </h3>
              <p className="mt-2 hidden max-w-[31ch] text-[12.5px] leading-[1.55] text-brand-100/75 lg:block">
                Quirófanos equipados, sala de partos y habitaciones para tu recuperación.
              </p>
            </div>
          </article>

          {/* Laboratorio clínico */}
          <article
            className="landing-reveal landing-lift group col-span-1 flex min-h-[196px] flex-col overflow-hidden rounded-[24px] border border-white/80 bg-white/85 p-2 shadow-card sm:rounded-[34px] sm:p-2.5 lg:col-span-4 lg:min-h-0"
            data-reveal
            style={BENTO_DELAY(120)}
          >
            <div className="relative h-[76px] shrink-0 overflow-hidden rounded-[16px] bg-brand-900 sm:h-[110px] sm:rounded-[22px] lg:h-[112px]">
              <img
                src="/landing/laboratorio.webp"
                width={1200}
                height={800}
                alt="Profesional de laboratorio realizando una extracción de sangre."
                className="h-full w-full object-cover object-center transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.05]"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="flex flex-1 flex-col justify-center px-2 pb-1.5 pt-3 sm:px-4 sm:pb-2 sm:pt-4">
              <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase leading-[1.35] tracking-[0.1em] text-brand-600 sm:gap-2 sm:text-[10px] sm:tracking-[0.18em]">
                <Droplets className="hidden h-4 w-4 text-coral-500 sm:block" aria-hidden="true" />
                Laboratorio clínico
              </p>
              <h3 className="mt-1.5 font-display text-[16.5px] font-bold leading-[1.06] tracking-[-0.03em] text-brand-950 sm:mt-2 sm:text-[21px] sm:tracking-[-0.038em]">
                Resultados que orientan tu tratamiento.
              </h3>
              <p className="mt-1.5 hidden text-[12.5px] leading-[1.5] text-ink-soft lg:block">
                Análisis clínicos, banco de sangre y pruebas especializadas.
              </p>
            </div>
          </article>

          {/* Salud ocupacional */}
          <article
            className="landing-reveal landing-lift group relative col-span-2 flex min-h-[150px] flex-col justify-end overflow-hidden rounded-[24px] bg-brand-900 p-5 text-white shadow-card sm:min-h-[230px] sm:rounded-[34px] sm:p-6 lg:col-span-4 lg:min-h-0"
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
              <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase leading-[1.35] tracking-[0.1em] text-coral-200 sm:gap-2 sm:text-[10px] sm:tracking-[0.18em]">
                <ShieldCheck className="hidden h-4 w-4 sm:block" aria-hidden="true" />
                Salud ocupacional
              </p>
              <h3 className="mt-2 max-w-[20ch] font-display text-[19px] font-bold leading-[1.06] tracking-[-0.03em] text-white sm:mt-2.5 sm:text-[22px] sm:tracking-[-0.04em]">
                El bienestar de tu equipo, en buenas manos.
              </h3>
              <p className="mt-2 hidden max-w-[34ch] text-[12.5px] leading-[1.55] text-brand-100/75 lg:block">
                Exámenes médicos ocupacionales, audiometría, espirometría y capacitaciones.
              </p>
            </div>
          </article>
        </div>

        {/* Otros servicios (lista limpia, sin cápsulas) */}
        <div className="landing-reveal mt-7 flex flex-col items-center gap-3.5 sm:mt-10 sm:gap-4" data-reveal>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted sm:text-[10.5px]">
            También encontrarás
          </p>
          <ul className="flex max-w-[820px] flex-wrap justify-center gap-x-4 gap-y-2 sm:gap-x-6 sm:gap-y-2.5">
            {EXTRA_SERVICES.map((service) => (
              <li
                key={service}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-[-0.005em] text-ink-soft sm:text-[13px]"
              >
                <Plus className="h-3.5 w-3.5 text-coral-500" strokeWidth={2.6} aria-hidden="true" />
                {service}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
