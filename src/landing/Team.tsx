import type { CSSProperties } from 'react'
import { DOCTORS } from './data'
import { SectionHeading } from './SectionHeading'

export function Team() {
  return (
    <section
      id="equipo"
      aria-labelledby="landing-equipo-title"
      className="relative scroll-mt-28 py-14 sm:py-20 lg:py-24"
    >
      <div className="landing-container">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-14">
          {/* Retrato real del equipo asistencial */}
          <div className="min-w-0 lg:col-span-5">
            <div className="landing-reveal lg:sticky lg:top-28" data-reveal>
              <div className="landing-lift relative overflow-hidden rounded-[32px] bg-brand-900 shadow-[0_44px_90px_-54px_rgba(8,42,77,0.8)]">
                <div className="relative aspect-[5/4] w-full overflow-hidden lg:aspect-[4/5]">
                  <img
                    src="/landing/equipo.webp"
                    width={1000}
                    height={1250}
                    alt="Profesional asistencial de la Clínica Corazón de Jesús con uniforme azul."
                    className="h-full w-full object-cover object-[50%_14%] lg:object-[50%_28%]"
                    loading="lazy"
                    decoding="async"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-brand-950/90 via-brand-950/10 to-transparent"
                    aria-hidden="true"
                  />
                </div>
                <div className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5">
                  <div className="landing-glass-chip-dark rounded-[18px] px-3.5 py-3 sm:rounded-[22px] sm:px-5 sm:py-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-200/85">
                      Desde el 7 de junio de 2002
                    </p>
                    <p className="mt-1 font-display text-[18px] font-semibold leading-[1.1] tracking-[-0.03em] text-white sm:mt-1.5 sm:text-[26px]">
                      Cuidando a las familias de Cañete.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <div className="landing-reveal" data-reveal>
              <SectionHeading
                eyebrow="Nuestro equipo"
                titleId="landing-equipo-title"
                align="left"
                title={
                  <>
                    Especialistas que se toman
                    <br className="hidden sm:block" /> el tiempo de escucharte.
                  </>
                }
                hideDescriptionOnMobile
                description="El Dr. Patricio Cano fundó la clínica en 2002 para acercar medicina de calidad a las familias de Cañete. Hoy ese mismo equipo lidera cada especialidad."
              />
            </div>

            <ul className="mt-6 divide-y divide-brand-900/10 border-y border-brand-900/10 sm:mt-8">
              {DOCTORS.map((doctor, index) => (
                <li
                  key={doctor.name}
                  className="landing-reveal group grid grid-cols-[auto_minmax(0,1fr)] gap-3.5 py-4 sm:gap-5 sm:py-6"
                  data-reveal
                  style={{ '--reveal-delay': `${index * 60}ms` } as CSSProperties}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white text-[12px] font-bold tracking-[-0.02em] text-brand-800 shadow-[inset_0_0_0_1px_rgba(10,37,64,0.08),0_12px_24px_-16px_rgba(8,42,77,0.45)] transition-transform duration-300 group-hover:-translate-y-0.5 sm:h-14 sm:w-14 sm:rounded-[16px] sm:text-[15px]">
                    {doctor.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="font-display text-[17.5px] font-semibold tracking-[-0.03em] text-brand-950 sm:text-[21px]">
                        {doctor.name}
                      </h3>
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-coral-700 sm:text-[10.5px] sm:tracking-[0.14em]">
                        {doctor.role}
                      </p>
                    </div>
                    <ul className="mt-1.5 space-y-0.5 sm:mt-2 sm:space-y-1">
                      {doctor.credentials.map((credential, credentialIndex) => (
                        <li
                          key={credential}
                          className={`text-[12.5px] leading-[1.55] text-ink-soft sm:text-[13.5px] sm:leading-[1.6] ${
                            credentialIndex > 0 ? 'hidden lg:block' : ''
                          }`}
                        >
                          {credential}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-5 hidden text-[12.5px] leading-relaxed text-muted lg:block">
              El staff médico se completa con especialistas en Medicina General, Pediatría,
              Cardiología, Cirugía General, Traumatología, Urología, Reumatología y más.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
