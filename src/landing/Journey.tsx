import type { CSSProperties } from 'react'
import { ShieldCheck } from 'lucide-react'
import { CONVENIOS, JOURNEY_STEPS } from './data'
import { SectionHeading } from './SectionHeading'

export function Journey() {
  return (
    <section
      id="atencion"
      aria-labelledby="landing-atencion-title"
      className="relative scroll-mt-28 overflow-hidden border-y border-brand-900/[0.06] bg-[#f8fbff] py-16 sm:py-20 lg:py-24"
    >
      <div className="landing-container">
        <div className="landing-reveal" data-reveal>
          <SectionHeading
            eyebrow="Tu recorrido"
            titleId="landing-atencion-title"
            align="center"
            title={
              <>
                Llegar, atenderte y volver a casa.
                <br className="hidden sm:block" /> Así de simple.
              </>
            }
            description="Un proceso claro, acompañado por nuestro equipo y registrado en tu historia clínica en cada etapa."
          />
        </div>

        <ol className="mt-11 grid gap-3.5 sm:mt-14 sm:grid-cols-2 sm:gap-4 lg:mt-16 lg:grid-cols-4 lg:gap-5">
          {JOURNEY_STEPS.map((step, index) => (
            <li
              key={step.index}
              className="landing-reveal"
              data-reveal
              style={{ '--reveal-delay': `${index * 70}ms` } as CSSProperties}
            >
              <div className="landing-lift flex h-full flex-col rounded-[28px] border border-white/85 bg-white/80 p-6 shadow-[0_28px_64px_-46px_rgba(8,42,77,0.5)] backdrop-blur-xl">
                <div className="flex items-center gap-4">
                  <span className="font-display text-[13px] font-bold tabular-nums tracking-[0.16em] text-coral-700">
                    {step.index}
                  </span>
                  <span
                    className="h-px flex-1 bg-gradient-to-r from-brand-900/15 to-transparent"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-6 font-display text-[22px] font-semibold leading-[1.08] tracking-[-0.035em] text-brand-950">
                  {step.title}
                </h3>
                <p className="mt-3 text-[13.5px] leading-[1.65] text-ink-soft">{step.description}</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-5 text-[11.5px] font-semibold text-brand-700">
                  {step.tags.map((tag, tagIndex) => (
                    <span key={tag} className="inline-flex items-center gap-3">
                      {tagIndex > 0 && <span className="h-3 w-px bg-brand-900/15" aria-hidden="true" />}
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>

        {/* Convenios */}
        <div className="landing-reveal mt-10 sm:mt-12" data-reveal>
          <div className="landing-glass relative overflow-hidden rounded-[28px] px-6 py-7 sm:rounded-[32px] sm:px-8 sm:py-8">
            <div className="flex flex-col items-center gap-5 text-center">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-600">
                  Convenios y seguros
                </p>
                <p className="mt-2 font-display text-[21px] font-semibold tracking-[-0.03em] text-brand-950 sm:text-[24px]">
                  Atención con tus seguros y convenios
                </p>
              </div>
              <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-2.5">
                {CONVENIOS.map((name) => (
                  <li
                    key={name}
                    className="px-3.5 text-[14px] font-semibold tracking-[-0.015em] text-ink-soft sm:text-[15px]"
                  >
                    {name}
                  </li>
                ))}
              </ul>
              <p className="inline-flex items-center gap-2 text-[12px] font-medium text-muted">
                <ShieldCheck className="h-4 w-4 text-brand-500" aria-hidden="true" />
                Cobertura SCTR – SOAT y atención particular
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
