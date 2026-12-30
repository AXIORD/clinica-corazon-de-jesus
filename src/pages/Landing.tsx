import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { Header } from '../landing/Header'
import { Hero } from '../landing/Hero'
import { Stats } from '../landing/Stats'
import { Services } from '../landing/Services'
import { Specialties } from '../landing/Specialties'
import { Gallery } from '../landing/Gallery'
import { Team } from '../landing/Team'
import { Journey } from '../landing/Journey'
import { Location } from '../landing/Location'
import { FinalCta } from '../landing/FinalCta'
import { Footer } from '../landing/Footer'
import { CLINIC } from '../landing/data'
import { useReveal } from '../landing/hooks'
import '../landing/landing.css'

const PAGE_TITLE = 'Clínica Corazón de Jesús S.A.C. · San Vicente de Cañete'
const PAGE_DESCRIPTION =
  'Emergencia 24 horas, más de 25 especialidades y diagnóstico por imagen de última generación en San Vicente de Cañete. Reserva tu cita en línea.'

export function Landing() {
  useReveal()

  useEffect(() => {
    const previousTitle = document.title
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const previousDescription = meta?.content
    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const previousTheme = themeMeta?.content
    document.title = PAGE_TITLE
    if (meta) meta.content = PAGE_DESCRIPTION
    if (themeMeta) themeMeta.content = '#f4f8fc'

    // Datos estructurados (schema.org) con la información pública de la clínica.
    const ld = document.createElement('script')
    ld.type = 'application/ld+json'
    ld.id = 'landing-clinic-jsonld'
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'MedicalClinic',
      name: CLINIC.name,
      url: 'https://ccj.com.pe/',
      telephone: '+51 1 581 3115',
      foundingDate: '2002-06-07',
      address: {
        '@type': 'PostalAddress',
        streetAddress: CLINIC.address,
        addressLocality: CLINIC.city,
        addressRegion: 'Lima',
        addressCountry: 'PE',
      },
      openingHoursSpecification: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '00:00',
        closes: '23:59',
      },
      medicalSpecialty: ['Emergency', 'Ophthalmologic', 'Obstetric', 'Cardiovascular', 'Pediatric', 'Surgical', 'Radiology', 'ClinicalLaboratory'],
      availableService: [
        'Emergencia 24 horas',
        'Consulta externa',
        'Resonancia magnética 1.5 T',
        'Tomografía multicorte',
        'Mamografía tomosíntesis digital',
        'Oftalmología y óptica',
        'Laboratorio clínico',
        'Farmacia',
        'Hospitalización',
        'Salud ocupacional',
      ],
    })
    document.head.appendChild(ld)

    return () => {
      document.title = previousTitle
      if (meta && previousDescription !== undefined) meta.content = previousDescription
      if (themeMeta && previousTheme !== undefined) themeMeta.content = previousTheme
      ld.remove()
    }
  }, [])

  return (
    <div className="landing-root">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-brand-950 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-float"
      >
        Saltar al contenido
      </a>

      <Header />

      <main id="contenido" tabIndex={-1} className="outline-none">
        <Hero />
        <Stats />
        <Services />
        <Specialties />
        <Gallery />
        <Team />
        <Journey />
        <Location />
        <FinalCta />
      </main>

      <Footer />

      {/* Acciones fijas en móvil: dock de cristal */}
      <div className="landing-dock fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-[#f4f8fc] via-[#f4f8fc]/85 to-transparent"
          aria-hidden="true"
        />
        <div className="landing-glass-strong mx-auto flex max-w-md items-center gap-1.5 rounded-full p-1.5 shadow-[0_24px_50px_-22px_rgba(8,42,77,0.6)]">
          <a href={CLINIC.centralHref} className="landing-dock-btn">
            <span className="landing-pulse text-[#c00000]" aria-hidden="true" />
            Emergencia
          </a>
          <Link
            to="/agenda?nueva=1"
            className="landing-btn landing-btn-primary h-12 min-h-0 flex-[1.35] px-4 text-[13.5px]"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Reservar cita
          </Link>
        </div>
      </div>
    </div>
  )
}

export default Landing
