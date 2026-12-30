import { Fragment, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, BedDouble, CalendarDays, CheckCircle2, DoorOpen, FileHeart, FlaskConical, HeartPulse,
  Hospital, Pill as PillIcon, ReceiptText, Stethoscope, type LucideIcon,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import { accountTotals } from '../data/operations'
import { cn, currency, dateKey, formatDate, formatDateTime, formatTime, plural } from '../lib/utils'
import type { Tone } from '../lib/tone'
import { PatientInline } from '../components/PatientInline'
import { PatientSearchSelect } from '../components/SearchSelect'
import { Pill, toneSolid, toneSoft } from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage } from '../components/Module'

interface FlowStep {
  label: string
  hint: string
  to: string
}

interface FlowDef {
  id: string
  title: string
  description: string
  icon: LucideIcon
  tone: Tone
  moduleTo: string
  steps: FlowStep[]
}

const toneBorder: Record<Tone, string> = {
  brand: 'border-t-brand-500', coral: 'border-t-coral-500', amber: 'border-t-amber-500', blue: 'border-t-sky-500',
  red: 'border-t-red-500', neutral: 'border-t-ink-soft', violet: 'border-t-violet-500', green: 'border-t-emerald-500', teal: 'border-t-teal-500',
}

export function Flows() {
  const { state } = useClinic()
  const navigate = useNavigate()
  const today = dateKey()
  const inpatients = state.admissions.filter((a) => a.status === 'hospitalizado')
  const [casePatientId, setCasePatientId] = useState(inpatients[0]?.patientId ?? state.patients[0]?.id ?? '')

  const flows = useMemo<FlowDef[]>(() => {
    const activeIndications = state.indications.filter((i) => i.status === 'activa').length
    const vitalsToday = state.vitals.filter((v) => dateKey(v.date) === today).length
    const now = new Date()
    const month = now.getMonth()
    const year = now.getFullYear()
    const dischargesMonth = state.discharges.filter((d) => {
      const date = new Date(d.date)
      return date.getMonth() === month && date.getFullYear() === year
    }).length
    const appointmentsToday = state.appointments.filter((a) => a.date === today && a.status !== 'cancelada').length
    const attendedToday = state.appointments.filter((a) => a.date === today && a.status === 'atendida').length
    const labs = state.labOrders
    const rxPending = state.prescriptions.filter((r) => ['pendiente', 'parcial'].includes(r.status)).length
    const rxDispensed = state.prescriptions.filter((r) => r.status === 'dispensada').length
    const cleanBeds = state.beds.filter((b) => b.status === 'limpieza').length

    return [
      {
        id: 'hospitalizacion', title: 'Flujo de hospitalización', icon: BedDouble, tone: 'coral', moduleTo: '/hospitalizacion',
        description: 'Del ingreso del paciente al egreso administrativo: cada etapa se registra en su módulo y alimenta a la siguiente.',
        steps: [
          { label: 'Ingreso del paciente', hint: `${inpatients.length} en estancia`, to: '/hospitalizacion' },
          { label: 'Asignación de cama', hint: `${state.beds.filter((b) => b.status === 'ocupada').length}/${state.beds.length} camas ocupadas`, to: '/hospitalizacion?tab=camas' },
          { label: 'Evolución médica', hint: `${state.evolutions.filter((e) => e.type !== 'Alta').length} notas clínicas`, to: '/evoluciones' },
          { label: 'Indicaciones médicas', hint: `${activeIndications} activas`, to: '/evoluciones' },
          { label: 'Atención de enfermería', hint: `${vitalsToday} controles hoy`, to: '/enfermeria' },
          { label: 'Servicios y consumos', hint: `${inpatients.length} cuentas abiertas`, to: '/cuentas' },
          { label: 'Alta médica', hint: `${state.discharges.length} altas · ${dischargesMonth} este mes`, to: '/altas' },
          { label: 'Egreso y cama libre', hint: plural(cleanBeds, 'cama en limpieza', 'camas en limpieza'), to: '/altas' },
        ],
      },
      {
        id: 'consulta', title: 'Flujo de consulta externa', icon: CalendarDays, tone: 'brand', moduleTo: '/agenda',
        description: 'La cita se convierte en atención, la atención en historia y receta, y la receta en dispensación en farmacia.',
        steps: [
          { label: 'Registro del paciente', hint: `${state.patients.length} historias`, to: '/historias' },
          { label: 'Programación de cita', hint: `${appointmentsToday} citas hoy`, to: '/agenda' },
          { label: 'Atención médica', hint: `${attendedToday} atendidas hoy`, to: '/agenda' },
          { label: 'Actualización de historia', hint: plural(state.evolutions.filter((e) => !e.admissionId).length, 'nota ambulatoria', 'notas ambulatorias'), to: '/evoluciones' },
          { label: 'Solicitud de exámenes', hint: `${labs.filter((o) => o.status !== 'publicado').length} órdenes activas`, to: '/laboratorio' },
          { label: 'Resultados', hint: `${labs.filter((o) => o.status === 'publicado').length} publicados`, to: '/laboratorio' },
          { label: 'Receta médica', hint: `${rxPending} por dispensar`, to: '/farmacia' },
          { label: 'Dispensación en farmacia', hint: `${rxDispensed} dispensadas`, to: '/farmacia' },
        ],
      },
      {
        id: 'laboratorio', title: 'Flujo de laboratorio clínico', icon: FlaskConical, tone: 'blue', moduleTo: '/laboratorio',
        description: 'Cada muestra recorre un circuito trazable hasta que el resultado validado se publica en la historia clínica y se avisa al paciente.',
        steps: [
          { label: 'Solicitud de examen', hint: `${labs.filter((o) => o.status === 'solicitado').length} solicitadas`, to: '/laboratorio' },
          { label: 'Registro de muestra', hint: `${labs.filter((o) => o.status === 'muestra').length} tomadas`, to: '/laboratorio' },
          { label: 'Procesamiento', hint: `${labs.filter((o) => o.status === 'procesando').length} en proceso`, to: '/laboratorio' },
          { label: 'Validación', hint: `${labs.filter((o) => o.status === 'validando').length} por validar`, to: '/laboratorio' },
          { label: 'Publicación de resultados', hint: `${labs.filter((o) => o.status === 'publicado').length} publicados`, to: '/laboratorio' },
          { label: 'Actualización de historia', hint: `${state.patients.filter((p) => labs.some((o) => o.patientId === p.id && o.status === 'publicado')).length} pacientes vinculados`, to: '/historias' },
          { label: 'Aviso al paciente', hint: `${state.notificationLogs.filter((n) => n.type === 'Resultado listo').length} correos enviados`, to: '/recordatorios' },
        ],
      },
      {
        id: 'farmacia', title: 'Flujo de farmacia', icon: PillIcon, tone: 'amber', moduleTo: '/farmacia',
        description: 'La prescripción médica se valida, se dispensa descontando stock real y deja trazabilidad completa en el kardex de movimientos.',
        steps: [
          { label: 'Prescripción médica', hint: `${state.prescriptions.length} recetas emitidas`, to: '/historias' },
          { label: 'Validación de receta', hint: `${rxPending} en espera`, to: '/farmacia' },
          { label: 'Dispensación', hint: `${rxDispensed} completadas`, to: '/farmacia' },
          { label: 'Actualización de inventario', hint: `${state.medications.length} productos`, to: '/farmacia' },
          { label: 'Registro de movimientos', hint: `${state.inventoryMovements.length} movimientos`, to: '/farmacia' },
        ],
      },
    ]
  }, [state, inpatients.length, today])

  const caseData = useMemo(() => {
    const patient = state.patients.find((p) => p.id === casePatientId)
    if (!patient) return null
    const admission = state.admissions.find((a) => a.patientId === patient.id && a.status === 'hospitalizado') ?? state.admissions.find((a) => a.patientId === patient.id)
    const bed = admission ? state.beds.find((b) => b.id === admission.bedId) : undefined
    const doctor = admission ? state.doctors.find((d) => d.id === admission.doctorId) : undefined
    const evolution = state.evolutions.filter((e) => e.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
    const evolutionDoctor = evolution ? state.doctors.find((d) => d.id === evolution.doctorId) : undefined
    const indications = state.indications.filter((i) => i.patientId === patient.id && i.status === 'activa')
    const vital = state.vitals.filter((v) => v.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
    const totals = admission ? accountTotals(state.accountMovements, admission.id) : null
    const discharge = admission ? state.discharges.find((d) => d.admissionId === admission.id) : undefined
    const rx = state.prescriptions.filter((r) => r.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
    const lab = state.labOrders.filter((o) => o.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
    return { patient, admission, bed, doctor, evolution, evolutionDoctor, indications, vital, totals, discharge, rx, lab }
  }, [state, casePatientId])

  const activeInpatients = state.admissions.filter((a) => a.status === 'hospitalizado')

  const activeTodayCount = state.appointments.filter((a) => a.date === today && a.status !== 'cancelada').length
  const activeLabCount = state.labOrders.filter((o) => o.status !== 'publicado').length
  const pendingRxCount = state.prescriptions.filter((r) => ['pendiente', 'parcial'].includes(r.status)).length

  return (
    <ModulePage>
      <ModuleHeader
        title="Flujos integrados"
        description="Cómo se conectan los módulos de la clínica."
        actions={
          <>
            <Link to="/historias" className="btn-secondary"><FileHeart className="h-4 w-4" /> Historias clínicas</Link>
            <Link to="/agenda" className="btn-primary"><CalendarDays className="h-4 w-4" /> Abrir agenda</Link>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: BedDouble, tone: 'coral', label: 'Pacientes en estancia', value: inpatients.length, hint: 'hospitalización activa', onClick: () => navigate('/hospitalizacion') },
          { icon: CalendarDays, tone: 'brand', label: 'Citas activas hoy', value: activeTodayCount, hint: 'agenda médica', onClick: () => navigate('/agenda') },
          { icon: FlaskConical, tone: 'blue', label: 'Órdenes de laboratorio activas', value: activeLabCount, hint: 'en proceso', onClick: () => navigate('/laboratorio') },
          { icon: PillIcon, tone: 'amber', label: 'Recetas por dispensar', value: pendingRxCount, hint: 'farmacia', onClick: () => navigate('/farmacia') },
        ]}
      />

      <div className="scroll-area min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {flows.map((flow) => {
          const Icon = flow.icon
          return (
            <article key={flow.id} className={cn('card overflow-hidden border-t-[3px]', toneBorder[flow.tone])}>
              <div className="flex flex-col gap-3 border-b border-line-soft p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border', toneSoft[flow.tone])}><Icon className="h-5 w-5" /></span>
                  <div>
                    <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">{flow.title}</h2>
                    <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-muted">{flow.description}</p>
                  </div>
                </div>
                <Link to={flow.moduleTo} className="btn-secondary btn-sm shrink-0 self-start sm:self-auto">Abrir módulo <ArrowUpRight className="h-3.5 w-3.5" /></Link>
              </div>
              <div className="scrollbar-thin overflow-x-auto p-4 sm:p-5">
                <div className="flex w-full min-w-[860px] items-stretch">
                  {flow.steps.map((step, index) => (
                    <Fragment key={`${flow.id}-${step.label}`}>
                      <Link
                        to={step.to}
                        className="group relative flex min-w-0 flex-1 flex-col rounded-2xl border border-line bg-[#fbfaf7] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:bg-white hover:shadow-card"
                      >
                        <div className="flex items-center justify-between">
                          <span className={cn('flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-extrabold', toneSolid[flow.tone])}>{index + 1}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-muted/35 transition group-hover:text-brand-700" />
                        </div>
                        <p className="mt-3 text-[11.5px] font-extrabold leading-snug text-ink">{step.label}</p>
                        <p className="mt-1 text-[10px] font-semibold leading-snug text-muted">{step.hint}</p>
                      </Link>
                      {index < flow.steps.length - 1 && (
                        <div className="flex w-6 shrink-0 items-center justify-center">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line bg-white text-muted/55"><ArrowRight className="h-2.5 w-2.5" /></span>
                        </div>
                      )}
                    </Fragment>
                  ))}
                </div>
              </div>
            </article>
          )
        })}

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow text-brand-600">Caso integrado</p>
            <h2 className="mt-1 text-[18px] font-bold tracking-[-0.03em] text-ink">Un paciente a través de todos los módulos</h2>
            <p className="mt-1 text-[12.5px] text-muted">Seleccione un paciente hospitalizado para ver cómo su información fluye entre las áreas.</p>
          </div>
          <PatientSearchSelect
            patients={activeInpatients.flatMap((adm) => {
              const p = state.patients.find((item) => item.id === adm.patientId)
              return p ? [p] : []
            })}
            value={casePatientId}
            onChange={setCasePatientId}
            placeholder="Seleccione un paciente hospitalizado…"
            className="w-full lg:w-[330px]"
            ariaLabel="Paciente del caso integrado"
          />
        </div>

        {caseData && caseData.patient && (
          <div className="bg-[#fbfaf7] p-4 sm:p-6">
            <div className="mb-5 flex flex-col gap-4 rounded-[24px] border border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <PatientInline patient={caseData.patient} size="lg" subtitle={`${caseData.patient.historyNumber} · ${caseData.patient.insurer} · ${caseData.patient.allergies.length > 0 ? `Alergias: ${caseData.patient.allergies.join(', ')}` : 'Sin alergias conocidas'}`} />
              <div className="flex flex-wrap items-center gap-2">
                {caseData.bed && <Pill tone="coral">{caseData.bed.area} · {caseData.bed.code}</Pill>}
                {caseData.doctor && <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted"><Stethoscope className="h-3 w-3" /> {caseData.doctor.name}</span>}
                <Link to={`/historias/${caseData.patient.id}`} className="btn-secondary btn-sm">Abrir historia clínica <ArrowRight className="h-3.5 w-3.5" /></Link>
              </div>
            </div>

            <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
              <button onClick={() => navigate('/hospitalizacion')} className="card group flex flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-float">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-coral-100 bg-coral-50 text-coral-700"><BedDouble className="h-4 w-4" /></span><span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Paso 01</span></div>
                <p className="mt-3 text-[12.5px] font-extrabold text-ink">Ingreso y cama</p>
                {caseData.admission ? (
                  <>
                    <p className="mt-1.5 text-[11.5px] font-bold leading-snug text-ink-soft">{caseData.admission.diagnosis}</p>
                    <p className="mt-2 text-[10.5px] font-semibold text-muted">{formatDateTime(caseData.admission.admittedAt)} · {caseData.bed?.code}</p>
                    <span className="mt-2.5 inline-flex w-fit items-center gap-1 text-[10px] font-extrabold text-coral-700">Ver hospitalización <ArrowUpRight className="h-3 w-3" /></span>
                  </>
                ) : <p className="mt-2 text-[11px] text-muted">Sin hospitalización activa.</p>}
              </button>

              <button onClick={() => navigate('/evoluciones')} className="card group flex flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-float">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700"><Stethoscope className="h-4 w-4" /></span><span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Paso 02</span></div>
                <p className="mt-3 text-[12.5px] font-extrabold text-ink">Evolución médica</p>
                {caseData.evolution ? (
                  <>
                    <p className="mt-1.5 line-clamp-2 text-[11.5px] font-bold leading-snug text-ink-soft">{caseData.evolution.assessment}</p>
                    <p className="mt-2 text-[10.5px] font-semibold text-muted">{caseData.evolutionDoctor?.name} · {formatDate(caseData.evolution.date, 'short')} {formatTime(caseData.evolution.date)}</p>
                    <span className="mt-2.5 inline-flex w-fit items-center gap-1 text-[10px] font-extrabold text-brand-700">Ver evolución <ArrowUpRight className="h-3 w-3" /></span>
                  </>
                ) : <p className="mt-2 text-[11px] text-muted">Sin notas de evolución.</p>}
              </button>

              <button onClick={() => navigate('/evoluciones')} className="card group flex flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-float">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-100 bg-amber-50 text-amber-700"><PillIcon className="h-4 w-4" /></span><span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Paso 03</span></div>
                <p className="mt-3 text-[12.5px] font-extrabold text-ink">Indicaciones vigentes</p>
                {caseData.indications.length > 0 ? (
                  <>
                    <p className="mt-1.5 line-clamp-2 text-[11.5px] font-bold leading-snug text-ink-soft">{caseData.indications[0].medication}</p>
                    <p className="mt-2 text-[10.5px] font-semibold text-muted">{plural(caseData.indications.length, 'indicación activa', 'indicaciones activas')} para enfermería</p>
                    <span className="mt-2.5 inline-flex w-fit items-center gap-1 text-[10px] font-extrabold text-amber-700">Ver tratamiento <ArrowUpRight className="h-3 w-3" /></span>
                  </>
                ) : <p className="mt-2 text-[11px] text-muted">Sin indicaciones activas.</p>}
              </button>

              <button onClick={() => navigate('/enfermeria')} className="card group flex flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-float">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-sky-700"><HeartPulse className="h-4 w-4" /></span><span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Paso 04</span></div>
                <p className="mt-3 text-[12.5px] font-extrabold text-ink">Control de enfermería</p>
                {caseData.vital ? (
                  <>
                    <p className="mt-1.5 text-[11.5px] font-bold leading-snug text-ink-soft">PA {caseData.vital.pa} · FC {caseData.vital.fc} lpm</p>
                    <p className="mt-1 text-[11px] font-semibold text-ink-soft">T° {caseData.vital.temp} °C · SpO₂ {caseData.vital.spo2}%</p>
                    <span className="mt-2.5 inline-flex w-fit items-center gap-1 text-[10px] font-extrabold text-sky-700">Ver hoja de enfermería <ArrowUpRight className="h-3 w-3" /></span>
                  </>
                ) : <p className="mt-2 text-[11px] text-muted">Sin controles registrados.</p>}
              </button>

              <button onClick={() => navigate('/cuentas')} className="card group flex flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-float">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-100 bg-violet-50 text-violet-700"><ReceiptText className="h-4 w-4" /></span><span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Paso 05</span></div>
                <p className="mt-3 text-[12.5px] font-extrabold text-ink">Cuenta y resultados</p>
                {caseData.totals ? (
                  <>
                    <p className="mt-1.5 text-[12.5px] font-extrabold leading-snug text-ink">Saldo {currency(caseData.totals.balance)}</p>
                    <p className="mt-1 text-[10.5px] font-semibold text-muted">Cargos {currency(caseData.totals.charges - caseData.totals.discounts)} · Abonos {currency(caseData.totals.paid)}</p>
                    {caseData.lab && <p className="mt-1.5 text-[10px] font-semibold text-muted">Laboratorio {caseData.lab.code} · {caseData.lab.status === 'publicado' ? 'publicado' : 'en proceso'}</p>}
                    <span className="mt-2.5 inline-flex w-fit items-center gap-1 text-[10px] font-extrabold text-violet-700">Ver cuenta <ArrowUpRight className="h-3 w-3" /></span>
                  </>
                ) : <p className="mt-2 text-[11px] text-muted">Sin cuenta hospitalaria.</p>}
              </button>

              <button onClick={() => navigate('/altas')} className="card group flex flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-float">
                <div className="flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-700"><DoorOpen className="h-4 w-4" /></span><span className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Paso 06</span></div>
                <p className="mt-3 text-[12.5px] font-extrabold text-ink">Alta y receta</p>
                {caseData.discharge ? (
                  <>
                    <p className="mt-1.5 text-[11.5px] font-bold leading-snug text-brand-700">Alta registrada {formatDate(caseData.discharge.date, 'short')}</p>
                    <p className="mt-1 text-[10.5px] font-semibold text-muted">{caseData.discharge.diagnosis}</p>
                    <span className="mt-2.5 inline-flex w-fit items-center gap-1 text-[10px] font-extrabold text-emerald-700">Ver resumen de alta <ArrowUpRight className="h-3 w-3" /></span>
                  </>
                ) : (
                  <>
                    <p className="mt-1.5 text-[11.5px] font-bold leading-snug text-ink-soft">Pendiente de alta médica</p>
                    {caseData.rx ? <p className="mt-1 text-[10.5px] font-semibold text-muted">Receta {caseData.rx.code} · {caseData.rx.status === 'pendiente' ? 'lista para dispensar' : caseData.rx.status}</p> : <p className="mt-1 text-[10.5px] font-semibold text-muted">Sin receta reciente vinculada</p>}
                    <span className="mt-2.5 inline-flex w-fit items-center gap-1 text-[10px] font-extrabold text-emerald-700">Gestionar alta <ArrowUpRight className="h-3 w-3" /></span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
              <p className="text-[12px] leading-relaxed text-brand-900/80">
                <span className="font-semibold">Así se conecta la clínica:</span> al registrar un ingreso se ocupa la cama y se abre la cuenta; una evolución agrega indicaciones para enfermería; una solicitud de laboratorio publicada actualiza la historia y notifica al paciente; y un alta libera la cama, genera la epicrisis y envía la receta a farmacia.
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="mt-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: FileHeart, title: 'Historia clínica como núcleo', text: 'Pacientes, alergias, antecedentes y todos los eventos asistenciales en un solo lugar.', tone: 'brand' as Tone },
          { icon: Hospital, title: 'Operación conectada', text: 'Camas, evoluciones y enfermería comparten el mismo episodio de hospitalización.', tone: 'coral' as Tone },
          { icon: FlaskConical, title: 'Resultados trazables', text: 'Cada muestra tiene responsable, tiempos y validación antes de publicarse.', tone: 'blue' as Tone },
          { icon: ReceiptText, title: 'Cierre administrativo', text: 'Cargos, consumos, pagos, alta y receta se concilian antes del egreso.', tone: 'amber' as Tone },
        ].map((item) => {
          const Icon = item.icon
          return (
            <div key={item.title} className="card flex items-start gap-3.5 p-5">
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border', toneSoft[item.tone])}><Icon className="h-[18px] w-[18px]" /></span>
              <div>
                <p className="text-[13px] font-extrabold text-ink">{item.title}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{item.text}</p>
              </div>
            </div>
          )
        })}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line px-4 py-2.5 text-[11px] font-medium text-muted">
        <span>Haga clic en cualquier etapa o caso para abrir el módulo donde ocurre el proceso.</span>
        <span>Flujos conectados de la clínica</span>
      </div>
      </div>
    </ModulePage>
  )
}
