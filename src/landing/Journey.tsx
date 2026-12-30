import { ShieldCheck } from 'lucide-react'
import { CONVENIOS, JOURNEY_STEPS } from './data'
import { SectionHeading } from './SectionHeading'

export function Journey() {
  return (
    <section
      id="atencion"
      aria-labelledby="landing-atencion-title"
      className="relative scroll-mt-28 overflow-hidden border-y border-brand-900/[0.06] bg-[#f8fbff] py-14 sm:py-20 lg:py-24"
    >
      <div className="landing-container">
        <div className="landing-reveal" data-reveal>
          <SectionHeading
            eyebrow="Tu recorrido"
            titleId="landing-atencion-title"
            align="center"
            hideDescriptionOnMobile
            title={
              <>
                Llegar, atenderte y volver a casa.
                <br className="hidden sm:block" /> Así de simple.
              </>
            }
            description="Un proceso claro, acompañado por nuestro equipo y registrado en tu historia clínica en cada etapa."
          />
        </div>

        {/* En móvil: carrusel horizontal con snap; desde sm: grilla */}
        <ol className="landing-reveal scrollbar-none -mx-5 mt-8 flex snap-x snap-mandatory scroll-pl-5 gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-14 sm:grid sm:grid-cols-2 sm:scroll-pl-0 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:mt-16 lg:grid-cols-4 lg:gap-5" data-reveal>
          {JOURNEY_STEPS.map((step) => (
            <li
              key={step.index}
              className="w-[82%] shrink-0 snap-start sm:w-auto sm:shrink"
            >
              <div className="landing-lift flex h-full flex-col rounded-[24px] border border-white/85 bg-white/80 p-5 shadow-[0_28px_64px_-46px_rgba(8,42,77,0.5)] backdrop-blur-xl sm:rounded-[28px] sm:p-6">
                <div className="flex items-center gap-4">
                  <span className="font-display text-[13px] font-bold tabular-nums tracking-[0.16em] text-coral-700">
                    {step.index}
                  </span>
                  <span
                    className="h-px flex-1 bg-gradient-to-r from-brand-900/15 to-transparent"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-display text-[20px] font-semibold leading-[1.08] tracking-[-0.035em] text-brand-950 sm:mt-6 sm:text-[22px]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.6] text-ink-soft sm:mt-3 sm:text-[13.5px] sm:leading-[1.65]">
                  {step.description}
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-4 text-[11px] font-semibold text-brand-700 sm:pt-5 sm:text-[11.5px]">
                  {step.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>

        {/* Convenios */}
        <div className="landing-reveal mt-7 sm:mt-12" data-reveal>
          <div className="landing-glass relative overflow-hidden rounded-[24px] px-5 py-6 sm:rounded-[32px] sm:px-8 sm:py-8">
            <div className="flex flex-col items-center gap-3.5 text-center sm:gap-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-600 sm:text-[10.5px]">
                  Convenios y seguros
                </p>
                <p className="mt-1.5 font-display text-[19px] font-semibold tracking-[-0.03em] text-brand-950 sm:mt-2 sm:text-[24px]">
                  Atención con tus seguros y convenios
                </p>
              </div>
              <ul className="flex flex-wrap items-center justify-center gap-x-0.5 gap-y-1.5 sm:gap-x-1 sm:gap-y-2.5">
                {CONVENIOS.map((name) => (
                  <li
                    key={name}
                    className="px-2.5 text-[13px] font-semibold tracking-[-0.015em] text-ink-soft sm:px-3.5 sm:text-[15px]"
                  >
                    {name}
                  </li>
                ))}
              </ul>
              <p className="inline-flex items-center gap-2 text-[11.5px] font-medium text-muted sm:text-[12px]">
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
