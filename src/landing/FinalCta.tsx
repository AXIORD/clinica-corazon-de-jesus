import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Phone } from 'lucide-react'
import { CLINIC } from './data'

export function FinalCta() {
  return (
    <section aria-labelledby="landing-cta-title" className="relative pb-12 pt-2 sm:pb-16 lg:pb-20">
      <div className="landing-container">
        <div
          className="landing-reveal landing-on-dark landing-cta relative overflow-hidden rounded-[28px] px-5 py-10 text-white shadow-float sm:rounded-[42px] sm:px-10 sm:py-16 lg:px-16 lg:py-20"
          data-reveal
        >
          <div className="landing-cta-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <svg
            className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-24 w-full text-[#7fbdf5]/25 sm:block lg:h-28"
            viewBox="0 0 900 96"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 64 H150 L176 54 L198 72 L228 14 L262 88 L288 36 L308 64 H500 L526 54 L548 72 L578 14 L612 88 L638 36 L658 64 H900"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              className="landing-ecg-line"
              d="M0 64 H150 L176 54 L198 72 L228 14 L262 88 L288 36 L308 64 H500 L526 54 L548 72 L578 14 L612 88 L638 36 L658 64 H900"
              stroke="#ff8fd0"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div className="relative grid gap-7 sm:gap-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12">
            <div>
              <p className="flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.2em] text-coral-300 sm:text-[10.5px]">
                <span className="h-px w-6 bg-coral-300/70" aria-hidden="true" />
                Agenda tu cita
              </p>
              <h2
                id="landing-cta-title"
                className="mt-3.5 text-balance font-display text-[clamp(2.05rem,4vw,3.5rem)] font-bold leading-[0.96] tracking-[-0.05em] text-white sm:mt-4"
              >
                Cuidar de ti
                <br />
                empieza con una cita.
              </h2>
              <p className="mt-4 max-w-[52ch] text-[14px] leading-[1.65] text-brand-100/72 sm:mt-5 sm:text-[14.5px] sm:leading-[1.72]">
                Reserva en línea cuando te acomode o llámanos si prefieres que te ayudemos. Te
                esperamos en San Vicente de Cañete.
              </p>
            </div>

            <div className="flex flex-col gap-3 min-[430px]:flex-row lg:flex-col xl:flex-row">
              <Link to="/agenda?nueva=1" className="landing-btn landing-btn-primary landing-btn-lg">
                <CalendarDays aria-hidden="true" />
                Reservar cita
                <ArrowRight className="landing-btn-trail" aria-hidden="true" />
              </Link>
              <a href={CLINIC.centralHref} className="landing-btn landing-btn-light landing-btn-lg">
                <Phone aria-hidden="true" />
                <span className="tabular-nums">{CLINIC.centralLabel}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
