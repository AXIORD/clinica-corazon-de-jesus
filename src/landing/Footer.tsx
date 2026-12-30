import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, MapPin, PhoneCall } from 'lucide-react'
import { ClinicMark } from './ClinicMark'
import { CLINIC, NAV_LINKS } from './data'

const SERVICE_LINKS = [
  'Emergencia 24 horas',
  'Consulta externa',
  'Diagnóstico por imagen',
  'Laboratorio clínico',
  'Farmacia',
  'Salud ocupacional',
]

const footerLink =
  'text-[13px] font-medium text-brand-100/75 transition-colors duration-200 hover:text-white sm:text-[13.5px]'

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="landing-on-dark landing-footer relative overflow-hidden border-t border-white/10 text-brand-100">
      <div className="landing-container relative pb-28 pt-12 sm:pt-14 lg:pb-10 lg:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-x-8 lg:grid-cols-12 lg:gap-8">
          {/* Marca */}
          <div className="col-span-2 min-w-0 lg:col-span-4">
            <a
              href="#inicio"
              className="inline-flex items-center gap-3 rounded-2xl"
              aria-label="Clínica Corazón de Jesús S.A.C. — Volver al inicio"
            >
              <ClinicMark size={44} />
              <span>
                <span className="block font-display text-[19px] font-bold leading-tight tracking-[-0.03em] text-white">
                  Clínica Corazón de Jesús
                </span>
                <span className="mt-0.5 block text-[9.5px] font-bold uppercase tracking-[0.18em] text-brand-200/65">
                  S.A.C. · San Vicente de Cañete
                </span>
              </span>
            </a>
            <p className="mt-4 max-w-[42ch] text-[13px] leading-[1.65] text-brand-100/65 sm:mt-5 sm:text-[13.5px] sm:leading-[1.75]">
              Atención humana y cerca de casa. Emergencia las 24 horas, más de 25 especialidades y
              diagnóstico por imagen de última generación en San Vicente de Cañete.
            </p>
            <div className="mt-5 inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 sm:mt-6">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff9a9a]">
                Emergencia 24 h
              </span>
              <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
              <a
                href={CLINIC.centralHref}
                className="text-[13px] font-semibold tabular-nums text-brand-100 transition-colors duration-200 hover:text-white"
              >
                {CLINIC.centralLabel}
              </a>
              <a
                href={CLINIC.mobileAHref}
                className="text-[13px] font-semibold tabular-nums text-brand-100 transition-colors duration-200 hover:text-white"
              >
                {CLINIC.mobileA}
              </a>
              <a
                href={CLINIC.mobileBHref}
                className="text-[13px] font-semibold tabular-nums text-brand-100 transition-colors duration-200 hover:text-white"
              >
                {CLINIC.mobileB}
              </a>
            </div>
          </div>

          {/* Explora */}
          <nav aria-label="Explora la página" className="col-span-1 min-w-0 lg:col-span-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200/55">Explora</p>
            <ul className="mt-3 space-y-2 sm:mt-4 sm:space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <a href={`#${link.id}`} className={footerLink}>
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <Link to="/agenda?nueva=1" className={footerLink}>
                  Reservar cita
                </Link>
              </li>
              <li>
                <Link to="/" className={`${footerLink} inline-flex items-center gap-1.5`}>
                  Ingresar al sistema
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </nav>

          {/* Servicios */}
          <div className="col-span-1 min-w-0 lg:col-span-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200/55">Servicios</p>
            <ul className="mt-3 space-y-2 sm:mt-4 sm:space-y-2.5">
              {SERVICE_LINKS.map((service) => (
                <li key={service}>
                  <a href="#servicios" className={footerLink}>
                    {service}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contacto */}
          <div className="col-span-2 min-w-0 lg:col-span-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-200/55">Contacto</p>
            <ul className="mt-3 space-y-3.5 text-[13px] leading-relaxed sm:mt-4 sm:space-y-4 sm:text-[13.5px]">
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                <span className="text-brand-100/80">
                  {CLINIC.address}
                  <br />
                  {CLINIC.city}, Lima, Perú
                </span>
              </li>
              <li className="flex gap-2.5">
                <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
                <span className="text-brand-100/80">
                  Central{' '}
                  <a
                    href={CLINIC.centralHref}
                    className="font-semibold tabular-nums text-white transition-colors duration-200 hover:text-brand-200"
                  >
                    {CLINIC.centralLabel}
                  </a>
                  <br />
                  <span className="text-[12.5px] tabular-nums text-brand-100/60">
                    Cel. {CLINIC.mobileA} / {CLINIC.mobileB}
                  </span>
                </span>
              </li>
              <li className="hidden sm:block">
                <Link to="/agenda?nueva=1" className="landing-btn landing-btn-primary landing-btn-sm">
                  <CalendarDays aria-hidden="true" />
                  Reservar cita
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2.5 border-t border-white/10 pt-5 text-[11px] text-brand-100/55 sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-6 sm:text-[11.5px]">
          <p>© {year} Clínica Corazón de Jesús S.A.C. Todos los derechos reservados.</p>
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>San Vicente de Cañete, Lima — Perú</span>
            <span className="hidden h-3 w-px bg-white/15 sm:block" aria-hidden="true" />
            <span className="tabular-nums">Emergencia 24 h: {CLINIC.centralLabel}</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
