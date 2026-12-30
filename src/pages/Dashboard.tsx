import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BedDouble, CalendarDays, CheckCircle2, FlaskConical, HeartPulse, Pill, Plus, Siren,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import { getClinicAlerts, getStockAlerts } from '../lib/alerts'
import { cn, dateKey, pct, plural, shortName } from '../lib/utils'
import { appointmentStatusMeta } from '../lib/status'
import { Pill as StatusPill, toneSoft } from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage } from '../components/Module'
import { EcgLine } from '../components/Logo'
import type { Tone } from '../lib/tone'

const AREAS = ['Hospitalización', 'UCI', 'Maternidad', 'Pediatría', 'Aislamiento'] as const

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Buenos días'
  if (hour < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

function OccupancyGauge({ value, size = 116 }: { value: number; size?: number }) {
  const radius = 50
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.max(0, Math.min(100, value)) / 100)
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="occGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5A58F" />
            <stop offset="55%" stopColor="#EF8064" />
            <stop offset="100%" stopColor="#F4C36A" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8.5" />
        <circle cx="60" cy="60" r={radius} fill="none" stroke="url(#occGradient)" strokeWidth="8.5" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[30px] font-bold leading-none tracking-[-0.05em] text-white">{value}%</span>
        <span className="mt-0.5 text-[8.5px] font-bold uppercase tracking-[0.13em] text-brand-100/60">ocupación</span>
      </div>
    </div>
  )
}

export function Dashboard() {
  const { state } = useClinic()
  const navigate = useNavigate()
  const today = dateKey()

  const inpatients = state.admissions.filter((a) => a.status === 'hospitalizado')
  const beds = state.beds
  const occupied = beds.filter((b) => b.status === 'ocupada')
  const freeBeds = beds.filter((b) => b.status === 'disponible').length
  const occupancy = pct(occupied.length, beds.length)
  const todayAppts = state.appointments.filter((a) => a.date === today)
  const activeToday = todayAppts.filter((a) => a.status !== 'cancelada')
  const waiting = todayAppts.filter((a) => a.status === 'en_espera')
  const attended = todayAppts.filter((a) => a.status === 'atendida')
  const pendingLabs = state.labOrders.filter((o) => o.status !== 'publicado')
  const validatingLabs = state.labOrders.filter((o) => o.status === 'validando')
  const publishedLabs = state.labOrders.filter((o) => o.status === 'publicado')
  const pendingRx = state.prescriptions.filter((r) => r.status === 'pendiente' || r.status === 'parcial')
  const { outOfStock, lowStock, expiring } = getStockAlerts(state)
  const stockAlerts = outOfStock.length + lowStock.length + expiring.length
  const alerts = getClinicAlerts(state)
  const admissionsToday = state.admissions.filter((a) => dateKey(a.admittedAt) === today).length

  const upcoming = [...todayAppts]
    .filter((a) => !['atendida', 'cancelada', 'no_asistió'].includes(a.status))
    .sort((a, b) => a.time.localeCompare(b.time))

  const areaStats = AREAS.map((area) => {
    const areaBeds = beds.filter((b) => b.area === area)
    return { area, occupied: areaBeds.filter((b) => b.status === 'ocupada').length, total: areaBeds.length }
  })

  const flows = [
    {
      to: '/hospitalizacion', title: 'Hospitalización', icon: BedDouble, tone: 'coral' as Tone, value: inpatients.length, unit: 'pacientes en estancia',
      detail: `${freeBeds} camas disponibles · ${plural(admissionsToday, 'ingreso', 'ingresos')} hoy`,
      bars: [inpatients.length, state.evolutions.filter((e) => e.admissionId && e.type !== 'Alta').length, beds.length - freeBeds - occupied.length + 4, state.discharges.length + 1],
      barClass: 'bg-coral-300',
    },
    {
      to: '/agenda', title: 'Consulta externa', icon: CalendarDays, tone: 'brand' as Tone, value: activeToday.length, unit: 'citas para hoy',
      detail: `${attended.length} atendidas · ${waiting.length} en sala de espera`,
      bars: [activeToday.filter((a) => ['programada', 'confirmada'].includes(a.status)).length, waiting.length, attended.length, activeToday.length],
      barClass: 'bg-brand-300',
    },
    {
      to: '/laboratorio', title: 'Laboratorio clínico', icon: FlaskConical, tone: 'blue' as Tone, value: pendingLabs.length, unit: 'órdenes en proceso',
      detail: `${validatingLabs.length} por validar · ${publishedLabs.length} publicadas`,
      bars: [
        state.labOrders.filter((o) => o.status === 'solicitado').length, state.labOrders.filter((o) => o.status === 'muestra').length,
        state.labOrders.filter((o) => o.status === 'procesando').length, state.labOrders.filter((o) => o.status === 'validando').length, publishedLabs.length,
      ],
      barClass: 'bg-sky-300',
    },
    {
      to: '/farmacia', title: 'Farmacia', icon: Pill, tone: 'amber' as Tone, value: pendingRx.length, unit: 'recetas por dispensar',
      detail: `${stockAlerts} alertas de stock y vencimiento`,
      bars: [state.medications.filter((m) => m.stock > m.minStock).length, lowStock.length, outOfStock.length, pendingRx.length],
      barClass: 'bg-amber-300',
    },
  ]

  return (
    <ModulePage>
      <ModuleHeader
        title={<>{greeting()}, <span className="text-brand-600">Dra. Valeria</span></>}
        description="Resumen operativo de hoy"
        actions={
          <>
            <button className="btn-secondary" onClick={() => navigate('/agenda?nueva=1')}><CalendarDays className="h-4 w-4" /> Agendar cita</button>
            <button className="btn-primary" onClick={() => navigate('/hospitalizacion?nuevo=1')}><Plus className="h-4 w-4" /> Nuevo ingreso</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: BedDouble, tone: 'coral', label: 'Pacientes hospitalizados', value: inpatients.length, hint: `${occupied.length}/${beds.length} camas`, onClick: () => navigate('/hospitalizacion') },
          { icon: CalendarDays, tone: 'brand', label: 'Citas médicas para hoy', value: activeToday.length, hint: `${waiting.length} en espera · ${attended.length} atendidas`, onClick: () => navigate('/agenda') },
          { icon: FlaskConical, tone: 'blue', label: 'Órdenes de laboratorio activas', value: pendingLabs.length, hint: `${validatingLabs.length} por validar`, onClick: () => navigate('/laboratorio') },
          { icon: Pill, tone: 'amber', label: 'Recetas por dispensar', value: pendingRx.length, hint: `${stockAlerts} alertas de stock`, onClick: () => navigate('/farmacia') },
        ]}
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col gap-3">
          <section className="hero-pattern relative shrink-0 overflow-hidden rounded-[24px] p-4 text-white shadow-card sm:p-5">
            <div className="bg-dots-soft pointer-events-none absolute inset-0 opacity-50" />
            <EcgLine className="pointer-events-none absolute -bottom-1 left-0 h-12 w-full text-coral-300/25" />
            <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.15em] text-brand-100/75">Pulso de la clínica</span>
                </div>
                <h2 className="mt-2 font-display text-[25px] font-bold leading-[1.1] tracking-[-0.04em] sm:text-[29px]">
                  Cuidado que fluye, <span className="text-coral-300">turno a turno.</span>
                </h2>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-brand-100/80"><BedDouble className="h-3 w-3 text-coral-300" /> {plural(admissionsToday, 'ingreso', 'ingresos')} hoy</span>
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-brand-100/80"><CheckCircle2 className="h-3 w-3 text-brand-300" /> {plural(state.discharges.length, 'alta registrada', 'altas registradas')}</span>
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-brand-100/80"><FlaskConical className="h-3 w-3 text-amber-300" /> {plural(publishedLabs.length, 'resultado publicado', 'resultados publicados')}</span>
                  <Link to="/flujos" className="ml-1 inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 text-[10.5px] font-semibold text-white transition hover:border-white/35 hover:bg-white/15">Ver flujos <ArrowRight className="h-3 w-3" /></Link>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3">
                <OccupancyGauge value={occupancy} />
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-brand-100/55">Ocupación hospitalaria</p>
                  <p className="mt-1 font-display text-[22px] font-bold leading-none tracking-[-0.04em] text-white">{occupied.length} <span className="text-[13px] font-medium text-brand-100/55">de {beds.length} camas</span></p>
                  <p className="mt-1.5 max-w-[150px] text-[10.5px] leading-relaxed text-brand-100/65">{freeBeds} disponibles · {beds.filter((b) => b.status === 'limpieza').length} en limpieza · {beds.filter((b) => b.status === 'reservada').length} reservada</p>
                  <Link to="/hospitalizacion" className="mt-2.5 inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 text-[10.5px] font-semibold text-white transition hover:border-white/35 hover:bg-white/15">Ver camas <ArrowUpRight className="h-3 w-3" /></Link>
                </div>
              </div>
            </div>
            <div className="relative mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-white/10 pt-3 sm:grid-cols-5">
              {areaStats.map((item) => (
                <div key={item.area}>
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="truncate font-medium text-brand-100/75">{item.area}</span>
                    <span className="font-semibold text-white">{item.occupied}/{item.total}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-coral-400" style={{ width: `${pct(item.occupied, item.total)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card flex min-h-0 flex-1 flex-col overflow-hidden px-4 pb-3.5 pt-3.5">
            <div className="mb-2.5 flex shrink-0 items-center justify-between gap-3">
              <div>
                <p className="eyebrow text-brand-600">Ecosistema clínico</p>
                <h2 className="mt-0.5 text-[15.5px] font-bold tracking-[-0.025em] text-ink">Flujos que conectan la clínica</h2>
              </div>
              <Link to="/flujos" className="btn-secondary btn-sm shrink-0">Explorar flujos <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
              {flows.map((flow) => {
                const Icon = flow.icon
                const max = Math.max(1, ...flow.bars)
                return (
                  <Link
                    key={flow.title}
                    to={flow.to}
                    className="group flex min-h-[64px] flex-1 basis-0 items-center gap-3.5 rounded-2xl border border-line bg-[#fcfbf8] px-3.5 py-2.5 transition-all duration-200 hover:border-brand-200 hover:bg-white hover:shadow-card"
                  >
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', toneSoft[flow.tone])}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink">{flow.title}</span>
                      <span className="mt-0.5 block truncate text-[11px] font-medium text-muted">{flow.detail}</span>
                    </span>
                    <span className="flex shrink-0 items-baseline gap-1.5">
                      <span className="font-display text-[24px] font-bold leading-none tracking-[-0.045em] text-ink">{flow.value}</span>
                      <span className="text-[10.5px] font-medium text-muted">{flow.unit}</span>
                    </span>
                    <span className="hidden h-9 shrink-0 items-end gap-1 sm:flex" aria-hidden="true">
                      {flow.bars.map((bar, index) => (
                        <span key={index} className={cn('w-[6px] rounded-full transition-all duration-500', flow.barClass)} style={{ height: `${Math.max(18, (bar / max) * 100)}%` }} />
                      ))}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-white text-muted transition group-hover:border-brand-300 group-hover:bg-brand-900 group-hover:text-white">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                )
              })}
            </div>
          </section>
        </div>

        <div className="flex min-h-0 flex-col gap-3">
          <section className="card flex min-h-0 flex-[1.08] flex-col overflow-hidden">
            <div className="flex shrink-0 items-start justify-between gap-3 px-4 pb-2.5 pt-4">
              <div>
                <p className="eyebrow text-brand-600">Agenda de hoy</p>
                <h2 className="mt-0.5 text-[15.5px] font-bold tracking-[-0.025em] text-ink">{activeToday.length} citas programadas</h2>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-[10px] font-semibold text-amber-700">{waiting.length} en espera</span>
                <span className="text-[10px] font-medium text-muted">{attended.length} atendidas</span>
              </div>
            </div>
            <div className="scroll-area min-h-0 flex-1 overflow-y-auto px-2">
              {upcoming.map((appt, index) => {
                const patient = state.patients.find((p) => p.id === appt.patientId)
                const doctor = state.doctors.find((d) => d.id === appt.doctorId)
                const status = appointmentStatusMeta[appt.status]
                return (
                  <button key={appt.id} onClick={() => navigate('/agenda')} className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition hover:bg-brand-50/60">
                    <div className="w-[46px] shrink-0">
                      <p className="text-[12.5px] font-semibold leading-none text-ink">{appt.time}</p>
                      <p className="mt-1 text-[10px] font-medium text-muted">{appt.durationMin} min</p>
                    </div>
                    <div className={cn('h-9 w-[3px] shrink-0 rounded-full', index === 0 ? 'bg-coral-400' : 'bg-brand-200')} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{patient?.name}</p>
                      <p className="mt-0.5 truncate text-[11px] font-medium text-muted">{appt.specialty} · {doctor ? shortName(doctor.name) : ''}</p>
                    </div>
                    <StatusPill tone={status.tone} className="shrink-0 whitespace-nowrap !text-[10.5px]">{appt.status === 'en_espera' ? 'En espera' : appt.status === 'programada' ? 'Programada' : appt.status === 'reprogramada' ? 'Reprogramada' : status.label}</StatusPill>
                  </button>
                )
              })}
              {upcoming.length === 0 && (
                <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
                  <CheckCircle2 className="h-5 w-5 text-brand-500" />
                  <p className="mt-2 text-[12px] font-semibold text-ink">Agenda del día completada</p>
                </div>
              )}
            </div>
            <Link to="/agenda" className="btn-secondary btn-sm mx-3 mb-3 shrink-0 !justify-between">
              Ver agenda completa <span className="flex items-center gap-1 font-medium text-muted">{activeToday.length} citas <ArrowRight className="h-3.5 w-3.5" /></span>
            </Link>
          </section>

          <section className="card flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex shrink-0 items-start justify-between gap-3 px-4 pb-2.5 pt-4">
              <div>
                <p className="eyebrow text-coral-600">Atención inmediata</p>
                <h2 className="mt-0.5 text-[15.5px] font-bold tracking-[-0.025em] text-ink">Alertas operativas</h2>
              </div>
              <span className="text-[12px] font-semibold text-coral-600">{alerts.length}</span>
            </div>
            <div className="scroll-area min-h-0 flex-1 overflow-y-auto px-2">
              {alerts.map((alert) => {
                const Icon = alert.icon
                return (
                  <Link key={alert.id} to={alert.to} className="group flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-[#fbfaf6]">
                    <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', toneSoft[alert.tone])}><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-semibold leading-snug text-ink">{alert.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-muted">{alert.description}</span>
                    </span>
                    <ArrowRight className="mt-2 h-3.5 w-3.5 shrink-0 text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
                  </Link>
                )
              })}
            </div>
            <Link to="/recordatorios" className="btn-secondary btn-sm mx-3 mb-3 shrink-0 !justify-between">
              Historial de notificaciones <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted"><HeartPulse className="h-4 w-4 text-coral-500" /><Siren className="h-3.5 w-3.5" /> Emergencia 24 h</span>
            </Link>
          </section>
        </div>
      </div>
    </ModulePage>
  )
}
