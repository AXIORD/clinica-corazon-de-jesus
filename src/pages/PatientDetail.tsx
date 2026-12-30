import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, BedDouble, CalendarDays, CheckCircle2, ChevronDown, ClipboardList, Clock, Eye,
  FileHeart, FileText, FlaskConical, Mail, Pencil, Pill as PillIcon, Plus, Printer,
  Stethoscope, UserRound,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { Insurer, Patient } from '../types'
import {
  ageLabel, cn, formatDate, formatDateTime, formatLongDay, formatTime, parseDateKey, plural, timeAgo,
} from '../lib/utils'
import {
  admissionStatusMeta, appointmentStatusMeta, evolutionTypeMeta, insurerTone, labFlagMeta, labStatusMeta, notifTypeTone,
  prescriptionStatusMeta, severityMeta, shiftTone,
} from '../lib/status'
import type { Tone } from '../lib/tone'
import {
  Avatar, EmptyState, FormField, FormExtra, InfoRow, Modal, Pill, Tabs, toneSoft,
} from '../components/ui'
import { ModulePage, ModuleWorkspace, Pagination } from '../components/Module'

type TabId = 'resumen' | 'evoluciones' | 'consultas' | 'hospitalizaciones' | 'laboratorio' | 'recetas' | 'documentos'
type DocKind = 'admission' | 'discharge' | 'lab' | 'rx' | 'evolution'

interface ClinicalDoc {
  id: string
  kind: DocKind
  refId: string
  title: string
  description: string
  date: string
  icon: typeof FileText
  tone: Tone
}

const INSURERS: Insurer[] = ['SIS', 'EsSalud', 'Particular', 'EPS', 'Sanidad']
const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']

function SectionCard({ title, eyebrow, action, children, className }: {
  title: string; eyebrow?: string; action?: React.ReactNode; children: React.ReactNode; className?: string
}) {
  return (
    <section className={cn('card p-5', className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          {eyebrow && <p className="eyebrow text-brand-600">{eyebrow}</p>}
          <h2 className="mt-0.5 text-[16px] font-bold tracking-[-0.025em] text-ink">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function PatientDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { state, updatePatient } = useClinic()
  const [tab, setTab] = useState<TabId>('resumen')
  const [editOpen, setEditOpen] = useState(false)
  const [docPreview, setDocPreview] = useState<ClinicalDoc | null>(null)
  const [pages, setPages] = useState<Record<string, number>>({ evoluciones: 1, consultas: 1, hospitalizaciones: 1, laboratorio: 1, recetas: 1, documentos: 1 })

  const patient = state.patients.find((p) => p.id === id)

  const data = useMemo(() => {
    if (!patient) return null
    const admissions = state.admissions.filter((a) => a.patientId === patient.id).sort((a, b) => new Date(b.admittedAt).getTime() - new Date(a.admittedAt).getTime())
    const activeAdmission = admissions.find((a) => a.status === 'hospitalizado')
    const activeBed = activeAdmission ? state.beds.find((b) => b.id === activeAdmission.bedId) : undefined
    const activeDoctor = activeAdmission ? state.doctors.find((d) => d.id === activeAdmission.doctorId) : undefined
    const evolutions = state.evolutions.filter((e) => e.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    const appointments = state.appointments.filter((a) => a.patientId === patient.id).sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime())
    const labs = state.labOrders.filter((o) => o.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    const prescriptions = state.prescriptions.filter((r) => r.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    const indications = state.indications.filter((i) => i.patientId === patient.id)
    const activeIndications = indications.filter((i) => i.status === 'activa')
    const vitals = state.vitals.filter((v) => v.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    const discharges = state.discharges.filter((d) => d.patientId === patient.id)
    const notes = state.nursingNotes.filter((n) => n.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const docs: ClinicalDoc[] = []
    admissions.forEach((adm) => {
      docs.push({ id: `doc-adm-${adm.id}`, kind: 'admission', refId: adm.id, title: `Ficha de admisión · ${adm.service}`, description: `Ingreso hospitalario por ${adm.diagnosis}`, date: adm.admittedAt, icon: BedDouble, tone: 'blue' })
      const dis = discharges.find((d) => d.admissionId === adm.id)
      if (dis) docs.push({ id: `doc-dis-${dis.id}`, kind: 'discharge', refId: dis.id, title: 'Resumen de hospitalización (epicrisis)', description: `${dis.diagnosis} · Responsable: ${dis.responsible}`, date: dis.date, icon: FileHeart, tone: 'violet' })
    })
    labs.filter((l) => l.status === 'publicado').forEach((l) => {
      docs.push({ id: `doc-lab-${l.id}`, kind: 'lab', refId: l.id, title: `Reporte de laboratorio · ${l.code}`, description: `${l.tests.length} exámenes · Validado por ${l.validatedBy ?? 'Biólogo'}`, date: l.publishedAt ?? l.date, icon: FlaskConical, tone: 'brand' })
    })
    prescriptions.forEach((rx) => {
      docs.push({ id: `doc-rx-${rx.id}`, kind: 'rx', refId: rx.id, title: `Receta médica · ${rx.code}`, description: `${plural(rx.items.length, 'medicamento', 'medicamentos')} · ${rx.origin}`, date: rx.date, icon: PillIcon, tone: 'amber' })
    })
    evolutions.slice(0, 4).forEach((ev) => {
      docs.push({ id: `doc-ev-${ev.id}`, kind: 'evolution', refId: ev.id, title: `${evolutionTypeMeta[ev.type].label} · ${formatDate(ev.date, 'short')}`, description: ev.diagnosis, date: ev.date, icon: Stethoscope, tone: 'coral' })
    })
    docs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const abnormalLabs = labs
      .filter((l) => l.status === 'publicado' || l.status === 'validando')
      .flatMap((l) => l.tests.filter((t) => ['alto', 'bajo', 'crítico'].includes(t.flag)).map((t) => ({ ...t, code: l.code, date: l.date })))

    return {
      admissions, activeAdmission, activeBed, activeDoctor, evolutions, appointments, labs, prescriptions,
      activeIndications, indications, vitals, discharges, notes, docs, abnormalLabs,
    }
  }, [patient, state])

  if (!patient || !data) {
    return (
      <div className="card">
        <EmptyState icon={UserRound} title="Historia clínica no encontrada" description="El paciente solicitado no existe o no está disponible." action={<button className="btn-primary" onClick={() => navigate('/historias')}>Volver a historias clínicas</button>} />
      </div>
    )
  }

  const nextAppointment = data.appointments
    .filter((a) => ['programada', 'confirmada', 'reprogramada'].includes(a.status))
    .sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime())[0]

  const problemList: { label: string; source: string; tone: Tone }[] = []
  if (data.activeAdmission) problemList.push({ label: data.activeAdmission.diagnosis, source: `Hospitalización actual · ${data.activeAdmission.service}`, tone: 'coral' })
  if (data.evolutions[0] && data.evolutions[0].diagnosis !== data.activeAdmission?.diagnosis) {
    problemList.push({ label: data.evolutions[0].diagnosis, source: `Última evolución · ${formatDate(data.evolutions[0].date)}`, tone: 'brand' })
  }
  data.abnormalLabs.slice(0, 4).forEach((t) => {
    problemList.push({ label: `${t.name}: ${t.result} ${t.unit} (${labFlagMeta[t.flag].label.toLowerCase()})`, source: `Laboratorio ${t.code} · ${formatDate(t.date)}`, tone: t.flag === 'crítico' ? 'red' : t.flag === 'alto' ? 'amber' : 'blue' })
  })
  if (problemList.length === 0) problemList.push({ label: 'Sin problemas clínicos activos registrados', source: 'Paciente ambulatorio', tone: 'neutral' })

  const timeline: { id: string; date: string; title: string; detail: string; icon: typeof Activity; tone: Tone; tab: TabId }[] = []
  data.admissions.forEach((a) => {
    timeline.push({ id: `tl-adm-${a.id}`, date: a.admittedAt, title: 'Ingreso hospitalario', detail: `${a.service} · ${a.diagnosis}`, icon: BedDouble, tone: 'coral', tab: 'hospitalizaciones' })
  })
  data.discharges.forEach((d) => {
    timeline.push({ id: `tl-dis-${d.id}`, date: d.date, title: 'Alta médica y egreso', detail: `${d.diagnosis} · Responsable: ${d.responsible}`, icon: CheckCircle2, tone: 'green', tab: 'hospitalizaciones' })
  })
  data.evolutions.slice(0, 4).forEach((ev) => {
    const doctor = state.doctors.find((doc) => doc.id === ev.doctorId)
    timeline.push({ id: `tl-ev-${ev.id}`, date: ev.date, title: evolutionTypeMeta[ev.type].label, detail: `${doctor?.name ?? 'Médico'} · ${ev.diagnosis}`, icon: Stethoscope, tone: 'brand', tab: 'evoluciones' })
  })
  data.appointments.filter((a) => ['atendida', 'en_espera'].includes(a.status)).slice(0, 3).forEach((a) => {
    timeline.push({ id: `tl-ap-${a.id}`, date: a.attendedAt ?? `${a.date}T${a.time}:00`, title: `Consulta de ${a.specialty}`, detail: `${state.doctors.find((d) => d.id === a.doctorId)?.name ?? ''} · ${a.reason}`, icon: CalendarDays, tone: 'blue', tab: 'consultas' })
  })
  data.labs.slice(0, 3).forEach((l) => {
    timeline.push({ id: `tl-lab-${l.id}`, date: l.publishedAt ?? l.date, title: l.status === 'publicado' ? `Resultados publicados · ${l.code}` : `Solicitud de laboratorio · ${l.code}`, detail: `${plural(l.tests.length, 'examen', 'exámenes')} · ${labStatusMeta[l.status].label}`, icon: FlaskConical, tone: 'violet', tab: 'laboratorio' })
  })
  data.prescriptions.slice(0, 3).forEach((rx) => {
    timeline.push({ id: `tl-rx-${rx.id}`, date: rx.date, title: `Receta médica · ${rx.code}`, detail: `${plural(rx.items.length, 'medicamento', 'medicamentos')} · ${prescriptionStatusMeta[rx.status].label}`, icon: PillIcon, tone: 'amber', tab: 'recetas' })
  })
  timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const latestVital = data.vitals[0]
  const sev = data.activeAdmission ? severityMeta[data.activeAdmission.severity] : null
  const PAGE_SIZE = 10
  const slicePage = <T,>(items: T[], key: string) => {
    const p = pages[key] ?? 1
    return items.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE)
  }
  const pagerFor = (key: string, total: number, label: string) => {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
    if (total <= PAGE_SIZE) return null
    const page = Math.min(pages[key] ?? 1, totalPages)
    return (
      <Pagination
        page={page} totalPages={totalPages} total={total} from={(page - 1) * PAGE_SIZE + 1} to={Math.min(page * PAGE_SIZE, total)} label={label}
        onPageChange={(next) => setPages((prev) => ({ ...prev, [key]: next }))}
      />
    )
  }

  return (
    <ModulePage>
      <div className="flex shrink-0 flex-col gap-2">
        <button onClick={() => navigate('/historias')} className="inline-flex w-fit items-center gap-1.5 text-[11.5px] font-semibold text-muted transition hover:text-brand-800">
          <ArrowLeft className="h-3.5 w-3.5" /> Volver a historias clínicas
        </button>

        <section className="card relative shrink-0 overflow-hidden px-4 py-3">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-r from-brand-50 via-[#fbf6ed] to-coral-50/70" />
          <div className="relative flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar name={patient.name} tone={patient.avatarTone} size="lg" className="h-12 w-12 text-sm ring-2 ring-white shadow-card" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-bold text-brand-800">{patient.historyNumber}</span>
                  <span className="text-[11.5px] font-medium text-muted">DNI {patient.dni}</span>
                  <Pill tone={insurerTone[patient.insurer]}>{patient.insurer}</Pill>
                  {data.activeAdmission && sev ? <Pill tone={sev.tone}>Hospitalizado · {sev.label}</Pill> : <Pill tone="neutral">Ambulatorio</Pill>}
                </div>
                <h1 className="mt-1 truncate text-[21px] font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[24px]">{patient.name}</h1>
                <p className="mt-0.5 truncate text-[11.5px] font-medium text-muted">
                  {ageLabel(patient.birthDate)} · {patient.sex} · {patient.bloodType} · {patient.phone} · {patient.email} · {patient.address}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <button className="btn-secondary btn-sm !px-2.5 !py-1.5" onClick={() => setEditOpen(true)}><Pencil className="h-3.5 w-3.5" /> Editar datos</button>
              <button className="btn-secondary btn-sm !px-2.5 !py-1.5" onClick={() => navigate(`/evoluciones?nueva=1&pacienteId=${patient.id}`)}><Stethoscope className="h-3.5 w-3.5" /> Nueva evolución</button>
              <button className="btn-primary btn-sm !px-2.5 !py-1.5" onClick={() => navigate(`/agenda?nueva=1&pacienteId=${patient.id}`)}><CalendarDays className="h-3.5 w-3.5" /> Agendar cita</button>
            </div>
          </div>

          <div className="relative mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line-soft pt-2.5 text-[11.5px]">
            <span className={cn('inline-flex items-center gap-1.5 font-semibold', patient.allergies.length > 0 ? 'text-coral-700' : 'text-muted')}>
              <AlertTriangle className="h-3.5 w-3.5" /> Alergias: {patient.allergies.length > 0 ? patient.allergies.join(' · ') : 'ninguna conocida'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-soft">
              <BedDouble className="h-3.5 w-3.5 text-brand-600" />
              {data.activeAdmission && data.activeBed ? <>{data.activeBed.area} · {data.activeBed.code} <span className="text-muted">· {data.activeDoctor?.name}</span></> : 'Sin hospitalización activa'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-soft">
              <CalendarDays className="h-3.5 w-3.5 text-brand-600" />
              {nextAppointment ? <>Próxima cita: {formatDate(parseDateKey(nextAppointment.date), 'medium')} · {nextAppointment.time} <span className="text-muted">· {nextAppointment.specialty}</span></> : 'Sin citas programadas'}
            </span>
          </div>
        </section>
      </div>

      <ModuleWorkspace>
        <Tabs
          size="sm"
          active={tab}
          onChange={(value) => setTab(value as TabId)}
          className="shrink-0 flex-wrap px-3 py-1.5"
          tabs={[
            { id: 'resumen', label: 'Resumen', icon: FileHeart },
            { id: 'evoluciones', label: 'Evoluciones', count: data.evolutions.length },
            { id: 'consultas', label: 'Consultas', count: data.appointments.length },
            { id: 'hospitalizaciones', label: 'Hospitalizaciones', count: data.admissions.length },
            { id: 'laboratorio', label: 'Laboratorio', count: data.labs.length },
            { id: 'recetas', label: 'Recetas', count: data.prescriptions.length },
            { id: 'documentos', label: 'Documentos', count: data.docs.length },
          ]}
        />

        <div className="scroll-area min-h-0 flex-1 overflow-y-auto bg-[#fbfaf7] p-3.5">
          {tab === 'resumen' && (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="space-y-5 xl:col-span-8">
                <SectionCard title="Diagnósticos y problemas activos" eyebrow="Resumen clínico" action={<span className="text-[11px] font-semibold text-muted">{problemList.length}</span>}>
                  <div className="space-y-2">
                    {problemList.map((problem, index) => (
                      <div key={index} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-3.5">
                                                <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-extrabold leading-snug text-ink">{problem.label}</p>
                          <p className="mt-0.5 text-[11px] font-semibold text-muted">{problem.source}</p>
                        </div>
                        <Pill tone={problem.tone}>{problem.tone === 'red' ? 'Crítico' : problem.tone === 'amber' ? 'Alterado' : problem.tone === 'coral' ? 'Activo' : problem.tone === 'blue' ? 'Seguimiento' : problem.tone === 'brand' ? 'En tratamiento' : 'Sin hallazgos'}</Pill>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                <div className="grid gap-5 lg:grid-cols-2">
                  <SectionCard title="Signos vitales recientes" eyebrow="Enfermería">
                    {latestVital ? (
                      <>
                        <div className="grid grid-cols-2 gap-2.5">
                          {[
                            { label: 'Presión arterial', value: latestVital.pa, unit: 'mmHg' },
                            { label: 'Frec. cardíaca', value: latestVital.fc, unit: 'lpm' },
                            { label: 'Temperatura', value: latestVital.temp, unit: '°C' },
                            { label: 'SpO₂', value: latestVital.spo2, unit: '%' },
                          ].map((item) => (
                            <div key={item.label} className="rounded-2xl border border-line bg-[#fbfaf7] p-3">
                              <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-muted">{item.label}</p>
                              <p className="mt-1.5 text-[19px] font-extrabold leading-none text-ink">{item.value} <span className="text-[10px] font-bold text-muted">{item.unit}</span></p>
                            </div>
                          ))}
                        </div>
                        <p className="mt-3 text-[11px] font-semibold text-muted">Último control {formatDateTime(latestVital.date)} · {latestVital.by}</p>
                        <div className="mt-3 space-y-2 border-t border-line-soft pt-3">
                          {data.notes.slice(0, 2).map((note) => (
                            <div key={note.id} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-soft">
                              <Pill tone={shiftTone[note.shift]}>{note.shift}</Pill>
                              <span className="line-clamp-2">{note.note}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : <p className="rounded-2xl border border-dashed border-line bg-[#fbfaf7] px-4 py-6 text-center text-[12px] font-semibold text-muted">Sin controles de signos vitales registrados.</p>}
                  </SectionCard>

                  <SectionCard title="Tratamiento e indicaciones activas" eyebrow="Prescripción vigente" action={<span className="text-[11px] font-semibold text-muted">{data.activeIndications.length}</span>}>
                    <div className="space-y-2">
                      {data.activeIndications.map((ind) => (
                        <div key={ind.id} className="flex items-start gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><PillIcon className="h-3.5 w-3.5" /></span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[12.5px] font-extrabold leading-snug text-ink">{ind.medication}</p>
                            <p className="mt-0.5 text-[11px] font-semibold text-muted">{ind.dose} · {ind.route} · {ind.frequency}</p>
                          </div>
                        </div>
                      ))}
                      {data.activeIndications.length === 0 && <p className="rounded-2xl border border-dashed border-line bg-[#fbfaf7] px-4 py-6 text-center text-[12px] font-semibold text-muted">No hay indicaciones médicas activas.</p>}
                    </div>
                  </SectionCard>
                </div>

                <SectionCard title="Alergias y antecedentes" eyebrow="Información clínica relevante">
                  <div className="grid gap-5 md:grid-cols-[0.8fr_1.2fr]">
                    <div>
                      <p className="field-label">Alergias registradas</p>
                      {patient.allergies.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {patient.allergies.map((a) => <span key={a} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-coral-700"><AlertTriangle className="h-3 w-3" /> {a}</span>)}
                        </div>
                      ) : <p className="rounded-xl bg-[#fbfaf7] px-3 py-3 text-[12px] font-semibold text-muted">Niega alergias conocidas.</p>}
                    </div>
                    <div>
                      <p className="field-label">Antecedentes médicos</p>
                      {patient.antecedents.length > 0 ? (
                        <div className="space-y-2">
                          {patient.antecedents.map((ant) => (
                            <div key={ant.id} className="flex items-start justify-between gap-3 rounded-xl border border-line bg-white px-3.5 py-2.5">
                              <div>
                                <p className="text-[12px] font-bold leading-snug text-ink">{ant.description}</p>
                                <p className="mt-0.5 text-[10.5px] font-semibold text-muted">{ant.type}</p>
                              </div>
                              {ant.year && <span className="text-[11px] font-medium text-muted">{ant.year}</span>}
                            </div>
                          ))}
                        </div>
                      ) : <p className="rounded-xl bg-[#fbfaf7] px-3 py-3 text-[12px] font-semibold text-muted">Sin antecedentes médicos registrados.</p>}
                    </div>
                  </div>
                </SectionCard>
              </div>

              <aside className="space-y-5 xl:col-span-4">
                <SectionCard title="Datos del paciente" eyebrow="Ficha de identificación">
                  <div className="divide-y divide-line-soft">
                    <InfoRow label="Historia clínica" value={patient.historyNumber} />
                    <InfoRow label="DNI" value={patient.dni} />
                    <InfoRow label="Fecha de nacimiento" value={formatDate(patient.birthDate, 'long')} />
                    <InfoRow label="Edad" value={ageLabel(patient.birthDate)} />
                    <InfoRow label="Sexo" value={patient.sex} />
                    <InfoRow label="Grupo sanguíneo" value={patient.bloodType} />
                    <InfoRow label="Seguro" value={<Pill tone={insurerTone[patient.insurer]}>{patient.insurer}</Pill>} />
                    <InfoRow label="Teléfono" value={patient.phone} />
                    <InfoRow label="Correo" value={<span className="break-all">{patient.email || '—'}</span>} />
                    <InfoRow label="Dirección" value={<span className="block max-w-[200px]">{patient.address || '—'}</span>} />
                    <InfoRow label="Registrado" value={formatDate(patient.registeredAt, 'long')} />
                  </div>
                  <div className="mt-3 rounded-2xl bg-brand-50/70 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-700">Contacto de emergencia</p>
                    {patient.emergencyContact.name ? (
                      <>
                        <p className="mt-1.5 text-[12.5px] font-extrabold text-ink">{patient.emergencyContact.name}</p>
                        <p className="text-[11.5px] font-semibold text-muted">{patient.emergencyContact.relationship || 'Contacto'} · {patient.emergencyContact.phone || 'Sin teléfono'}</p>
                      </>
                    ) : (
                      <p className="mt-1.5 text-[11.5px] font-medium text-muted">No registrado. Puede agregarlo en “Más datos”.</p>
                    )}
                  </div>
                </SectionCard>

                <SectionCard title="Historial completo" eyebrow="Línea de tiempo clínica" action={<span className="text-[11px] font-semibold text-muted">{timeline.length}</span>}>
                  <div className="max-h-[430px] space-y-1 overflow-y-auto pr-1">
                    {timeline.slice(0, 10).map((event, index) => {
                      const Icon = event.icon
                      return (
                        <button key={event.id} onClick={() => setTab(event.tab)} className="group relative flex w-full gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-brand-50/50">
                          <div className="relative flex flex-col items-center">
                            <span className={cn('z-10 flex h-8 w-8 items-center justify-center rounded-xl border', toneSoft[event.tone])}><Icon className="h-3.5 w-3.5" /></span>
                            {index < Math.min(timeline.length, 10) - 1 && <span className="absolute top-8 h-[calc(100%-6px)] w-px bg-line" />}
                          </div>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[12px] font-extrabold leading-snug text-ink">{event.title}</p>
                              <span className="shrink-0 text-[10px] font-semibold text-muted">{timeAgo(event.date)}</span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">{event.detail}</p>
                          </div>
                        </button>
                      )
                    })}
                    {timeline.length === 0 && <p className="py-6 text-center text-[12px] font-semibold text-muted">Sin atenciones previas registradas.</p>}
                  </div>
                </SectionCard>
              </aside>
            </div>
          )}

          {tab === 'evoluciones' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Evoluciones y notas médicas</h2>
                  <p className="mt-0.5 text-[12px] text-muted">Historial cronológico de atenciones médicas, indicaciones y procedimientos.</p>
                </div>
                <button className="btn-primary btn-sm self-start sm:self-auto" onClick={() => navigate(`/evoluciones?nueva=1&pacienteId=${patient.id}`)}><Plus className="h-3.5 w-3.5" /> Nueva evolución</button>
              </div>
              {data.evolutions.length === 0 ? (
                <div className="card"><EmptyState icon={Stethoscope} title="Sin evoluciones médicas" description="Registre la primera evolución para este paciente." action={<button className="btn-primary" onClick={() => navigate(`/evoluciones?nueva=1&pacienteId=${patient.id}`)}><Plus className="h-4 w-4" /> Nueva evolución</button>} /></div>
              ) : slicePage(data.evolutions, 'evoluciones').map((ev) => {
                const doctor = state.doctors.find((d) => d.id === ev.doctorId)
                const meta = evolutionTypeMeta[ev.type]
                const admission = ev.admissionId ? state.admissions.find((a) => a.id === ev.admissionId) : undefined
                return (
                  <article key={ev.id} className="card overflow-hidden">
                    <div className="flex flex-col gap-3 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar name={doctor?.name ?? 'Médico'} size="md" style={{ backgroundColor: `${doctor?.color ?? '#2D8476'}1c`, color: doctor?.color ?? '#2D8476' }} />
                        <div>
                          <p className="text-[13px] font-extrabold text-ink">{doctor?.name}</p>
                          <p className="text-[11px] font-semibold text-muted">{doctor?.specialty} · {doctor?.cmp}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill tone={meta.tone}>{meta.label}</Pill>
                        {admission && <Pill tone="neutral">{admission.service}</Pill>}
                        <span className="text-[11px] font-bold text-muted">{formatDateTime(ev.date)}</span>
                      </div>
                    </div>
                    <div className="px-5 py-4">
                      <h3 className="text-[15px] font-extrabold leading-snug text-ink">{ev.diagnosis}</h3>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft"><span className="font-extrabold text-ink">Evaluación: </span>{ev.assessment}</p>
                      {ev.indications.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {ev.indications.map((ind, idx) => <span key={idx} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-800"><ClipboardList className="h-3 w-3 text-brand-500" /> {ind}</span>)}
                        </div>
                      )}
                      <details className="group mt-4 rounded-2xl border border-line bg-[#fbfaf7]">
                        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[11.5px] font-extrabold text-brand-800">
                          Ver nota SOAP completa
                          <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                        </summary>
                        <div className="grid gap-3 border-t border-line-soft p-4 sm:grid-cols-2">
                          {[
                            { letter: 'S', title: 'Subjetivo', text: ev.subjective },
                            { letter: 'O', title: 'Objetivo', text: ev.objective },
                            { letter: 'A', title: 'Análisis', text: ev.assessment },
                            { letter: 'P', title: 'Plan', text: ev.plan },
                          ].map((block) => (
                            <div key={block.letter} className="flex gap-2.5">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-900 text-[10px] font-extrabold text-white">{block.letter}</span>
                              <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">{block.title}</p>
                                <p className="mt-0.5 text-[12px] leading-relaxed text-ink-soft">{block.text}</p>
                              </div>
                            </div>
                          ))}
                          {ev.procedures.length > 0 && (
                            <div className="border-t border-line-soft pt-3 sm:col-span-2">
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted">Procedimientos</p>
                              <div className="mt-1.5 flex flex-wrap gap-1.5">{ev.procedures.map((p, idx) => <span key={idx} className="text-[11px] font-medium text-ink-soft">{p}{idx < ev.procedures.length - 1 ? ' ·' : ''}</span>)}</div>
                            </div>
                          )}
                        </div>
                      </details>
                    </div>
                  </article>
                )
              })}
              {pagerFor('evoluciones', data.evolutions.length, 'evoluciones')}
            </div>
          )}

          {tab === 'consultas' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Consultas externas</h2>
                  <p className="mt-0.5 text-[12px] text-muted">Citas programadas, atenciones previas, cancelaciones e inasistencias.</p>
                </div>
                <button className="btn-primary btn-sm self-start sm:self-auto" onClick={() => navigate(`/agenda?nueva=1&pacienteId=${patient.id}`)}><Plus className="h-3.5 w-3.5" /> Agendar cita</button>
              </div>
              {data.appointments.length === 0 ? (
                <div className="card"><EmptyState icon={CalendarDays} title="Sin consultas registradas" description="Este paciente aún no tiene citas en la agenda de la clínica." action={<button className="btn-primary" onClick={() => navigate(`/agenda?nueva=1&pacienteId=${patient.id}`)}><Plus className="h-4 w-4" /> Agendar primera cita</button>} /></div>
              ) : (
                <div className="card overflow-hidden">
                  <div className="divide-y divide-line-soft">
                    {slicePage(data.appointments, 'consultas').map((appt) => {
                      const doctor = state.doctors.find((d) => d.id === appt.doctorId)
                      const meta = appointmentStatusMeta[appt.status]
                      const date = parseDateKey(appt.date)
                      return (
                        <div key={appt.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                          <div className="flex h-[62px] w-[62px] shrink-0 flex-col items-center justify-center rounded-2xl border border-line bg-[#fbfaf7]">
                            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-coral-600">{formatDate(date, 'short').split(' ')[1]}</span>
                            <span className="font-display text-[26px] leading-none text-ink">{date.getDate()}</span>
                            <span className="text-[9.5px] font-bold text-muted">{formatTime(`${appt.date}T${appt.time}:00`)}</span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[13.5px] font-extrabold text-ink">{appt.specialty}</p>
                              <Pill tone={meta.tone}>{meta.label}</Pill>
                              <Pill tone={appt.channel === 'Telemedicina' ? 'violet' : 'neutral'}>{appt.channel}</Pill>
                            </div>
                            <p className="mt-1 text-[12.5px] font-semibold text-ink-soft">{appt.reason}</p>
                            <p className="mt-1.5 text-[11.5px] font-semibold text-muted">{doctor?.name} · {doctor?.room} · {formatLongDay(date)} · {appt.durationMin} min</p>
                          </div>
                          <div className="flex shrink-0 flex-col gap-1 text-[10.5px] font-semibold text-muted sm:items-end">
                            {appt.attendedAt && <span className="inline-flex items-center gap-1 text-brand-700"><CheckCircle2 className="h-3 w-3" /> Atendida {formatTime(appt.attendedAt)}</span>}
                            {appt.reminderSent && <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> Recordatorio enviado</span>}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
              {pagerFor('consultas', data.appointments.length, 'consultas')}
            </div>
          )}

          {tab === 'hospitalizaciones' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Hospitalizaciones</h2>
                <p className="mt-0.5 text-[12px] text-muted">Estancias hospitalarias, camas asignadas, médicos tratantes y resúmenes de alta.</p>
              </div>
              {data.admissions.length === 0 ? (
                <div className="card"><EmptyState icon={BedDouble} title="Sin hospitalizaciones" description="El paciente no registra ingresos hospitalarios en la clínica." /></div>
              ) : slicePage(data.admissions, 'hospitalizaciones').map((adm) => {
                const bed = state.beds.find((b) => b.id === adm.bedId)
                const doctor = state.doctors.find((d) => d.id === adm.doctorId)
                const sev = severityMeta[adm.severity]
                const discharge = data.discharges.find((d) => d.admissionId === adm.id)
                return (
                  <article key={adm.id} className="card overflow-hidden">
                    <div className="flex flex-col gap-3 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill tone={admissionStatusMeta[adm.status].tone}>{admissionStatusMeta[adm.status].label}</Pill>
                          <Pill tone={sev.tone}>{sev.label}</Pill>
                          <span className="text-[11px] font-bold text-muted">{adm.service} · {bed?.area} {bed?.code}</span>
                        </div>
                        <h3 className="mt-2 text-[15px] font-extrabold leading-snug text-ink">{adm.diagnosis} <span className="text-[11.5px] font-bold text-muted">· CIE-10 {adm.cie10}</span></h3>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-[12px] font-extrabold text-ink">{formatDate(adm.admittedAt)} → {adm.dischargedAt ? formatDate(adm.dischargedAt) : 'Actual'}</p>
                        <p className="mt-0.5 text-[11px] font-semibold text-muted">{doctor?.name}</p>
                      </div>
                    </div>
                    <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
                      <div>
                        <p className="eyebrow mb-1.5">Motivo de ingreso</p>
                        <p className="text-[12.5px] leading-relaxed text-ink-soft">{adm.reason}</p>
                        <p className="mt-2 text-[11.5px] font-semibold text-muted">Dieta: {adm.diet}</p>
                      </div>
                      {discharge ? (
                        <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
                          <p className="eyebrow text-brand-700">Resumen de alta · {formatDate(discharge.date)}</p>
                          <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-ink-soft">{discharge.summary}</p>
                          <p className="mt-2 text-[11px] font-bold text-brand-800">Cuenta {discharge.accountClosed ? 'cerrada' : 'pendiente'} · {discharge.responsible} ({discharge.relationship})</p>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-line bg-[#fbfaf7] p-4">
                          <p className="eyebrow">Continuidad</p>
                          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">Hospitalización activa. La evolución médica, la hoja de enfermería y la cuenta están disponibles en sus módulos.</p>
                          <button className="btn-secondary btn-sm mt-3" onClick={() => navigate('/hospitalizacion')}>Abrir hospitalización <ArrowRight className="h-3.5 w-3.5" /></button>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
              {pagerFor('hospitalizaciones', data.admissions.length, 'hospitalizaciones')}
            </div>
          )}

          {tab === 'laboratorio' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Resultados de laboratorio</h2>
                  <p className="mt-0.5 text-[12px] text-muted">Solicitudes, muestras, resultados validados y publicados en la historia clínica.</p>
                </div>
                <button className="btn-primary btn-sm self-start sm:self-auto" onClick={() => navigate(`/laboratorio?nueva=1&pacienteId=${patient.id}`)}><Plus className="h-3.5 w-3.5" /> Solicitar examen</button>
              </div>
              {data.labs.length === 0 ? (
                <div className="card"><EmptyState icon={FlaskConical} title="Sin exámenes de laboratorio" description="Solicite un examen para este paciente; los resultados validados aparecerán aquí." action={<button className="btn-primary" onClick={() => navigate(`/laboratorio?nueva=1&pacienteId=${patient.id}`)}><Plus className="h-4 w-4" /> Solicitar examen</button>} /></div>
              ) : slicePage(data.labs, 'laboratorio').map((order) => {
                const doctor = state.doctors.find((d) => d.id === order.doctorId)
                const status = labStatusMeta[order.status]
                return (
                  <article key={order.id} className="card overflow-hidden">
                    <div className="flex flex-col gap-2 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[22px] leading-none text-ink">{order.code}</span>
                        <Pill tone={status.tone}>{status.label}</Pill>
                        <Pill tone={order.priority === 'Urgente' ? 'coral' : 'neutral'}>{order.priority}</Pill>
                        {order.tests.some((t) => t.flag === 'crítico') && <Pill tone="red"><AlertTriangle className="h-3 w-3" /> Valor crítico</Pill>}
                      </div>
                      <span className="text-[11.5px] font-semibold text-muted">{formatDateTime(order.date)} · {doctor?.name}</span>
                    </div>
                    <div className="px-5 py-4">
                      {order.status === 'publicado' || order.status === 'validando' ? (
                        <div className="overflow-x-auto rounded-2xl border border-line">
                          <table className="table-base min-w-[560px]">
                            <thead><tr><th>Examen</th><th>Resultado</th><th>Unidad</th><th>Referencia</th><th>Interpretación</th></tr></thead>
                            <tbody>
                              {order.tests.map((t) => (
                                <tr key={t.id}>
                                  <td className="text-[12.5px] font-bold text-ink">{t.name}</td>
                                  <td className={cn('text-[13px] font-extrabold', t.flag === 'crítico' ? 'text-red-700' : t.flag === 'alto' ? 'text-coral-600' : t.flag === 'bajo' ? 'text-amber-700' : 'text-ink')}>{t.result || '—'}</td>
                                  <td className="text-[11.5px] font-semibold text-muted">{t.unit}</td>
                                  <td className="text-[11.5px] font-semibold text-muted">{t.reference}</td>
                                  <td><Pill tone={labFlagMeta[t.flag].tone}>{labFlagMeta[t.flag].label}</Pill></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {order.tests.map((t) => <span key={t.id} className="text-[11px] font-medium text-ink-soft">{t.name} <span className="text-muted">· pendiente</span></span>)}
                        </div>
                      )}
                      {order.observations && <p className="mt-3 rounded-xl bg-[#fbfaf7] px-3.5 py-3 text-[12px] leading-relaxed text-ink-soft"><span className="font-extrabold text-ink">Observaciones: </span>{order.observations}</p>}
                      <p className="mt-3 text-[11px] font-semibold text-muted">
                        Muestra: {order.sampleType}{order.sampleId ? ` · ${order.sampleId}` : ''}{order.validatedBy ? ` · Validado por ${order.validatedBy}` : ''}
                      </p>
                    </div>
                  </article>
                )
              })}
              {pagerFor('laboratorio', data.labs.length, 'órdenes de laboratorio')}
            </div>
          )}

          {tab === 'recetas' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Recetas médicas</h2>
                  <p className="mt-0.5 text-[12px] text-muted">Prescripciones emitidas en consulta, hospitalización y alta; su estado en farmacia.</p>
                </div>
                <button className="btn-secondary btn-sm self-start sm:self-auto" onClick={() => navigate('/farmacia')}><PillIcon className="h-3.5 w-3.5" /> Ir a farmacia</button>
              </div>
              {data.prescriptions.length === 0 ? (
                <div className="card"><EmptyState icon={PillIcon} title="Sin recetas registradas" description="Las recetas emitidas durante una consulta, hospitalización o alta aparecerán en esta sección." /></div>
              ) : slicePage(data.prescriptions, 'recetas').map((rx) => {
                const doctor = state.doctors.find((d) => d.id === rx.doctorId)
                const status = prescriptionStatusMeta[rx.status]
                return (
                  <article key={rx.id} className="card overflow-hidden">
                    <div className="flex flex-col gap-2 border-b border-line-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[22px] leading-none text-ink">{rx.code}</span>
                        <Pill tone={status.tone}>{status.label}</Pill>
                        <Pill tone={notifTypeTone[rx.origin === 'Alta hospitalaria' ? 'Confirmación' : 'Recordatorio']}>{rx.origin}</Pill>
                      </div>
                      <span className="text-[11.5px] font-semibold text-muted">{formatDateTime(rx.date)} · {doctor?.name}</span>
                    </div>
                    <div className="px-5 py-4">
                      <div className="overflow-x-auto rounded-2xl border border-line">
                        <table className="table-base min-w-[560px]">
                          <thead><tr><th>Medicamento</th><th>Presentación</th><th>Dosis</th><th>Frecuencia</th><th>Duración</th><th>Cant.</th></tr></thead>
                          <tbody>
                            {rx.items.map((item) => (
                              <tr key={item.id}>
                                <td className="text-[12.5px] font-extrabold text-ink">{item.medication}</td>
                                <td className="text-[12px] text-muted">{item.presentation}</td>
                                <td className="text-[12px] font-semibold text-ink-soft">{item.dose}</td>
                                <td className="text-[12px] font-semibold text-ink-soft">{item.frequency}</td>
                                <td className="text-[12px] font-semibold text-ink-soft">{item.duration}</td>
                                <td className="text-[12px] font-extrabold text-ink">{item.quantity}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {rx.notes && <p className="mt-3 text-[12px] leading-relaxed text-muted"><span className="font-extrabold text-ink-soft">Indicaciones: </span>{rx.notes}</p>}
                    </div>
                  </article>
                )
              })}
              {pagerFor('recetas', data.prescriptions.length, 'recetas')}
            </div>
          )}

          {tab === 'documentos' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Documentación clínica</h2>
                <p className="mt-0.5 text-[12px] text-muted">Fichas de admisión, epicrisis, reportes de laboratorio, recetas y notas firmadas listas para consulta.</p>
              </div>
              {data.docs.length === 0 ? (
                <div className="card"><EmptyState icon={FileText} title="Sin documentos clínicos" description="Los documentos se generan automáticamente conforme avanza la atención del paciente." /></div>
              ) : (
                <div className="card overflow-hidden">
                  <div className="divide-y divide-line-soft">
                    {slicePage(data.docs, 'documentos').map((doc) => {
                      const Icon = doc.icon
                      return (
                        <div key={doc.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                          <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border', toneSoft[doc.tone])}><Icon className="h-5 w-5" /></span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[13.5px] font-extrabold text-ink">{doc.title}</p>
                              <Pill tone="green"><CheckCircle2 className="h-3 w-3" /> Disponible</Pill>
                            </div>
                            <p className="mt-1 text-[12px] text-muted">{doc.description}</p>
                            <p className="mt-1 text-[10.5px] font-semibold text-muted/80">{formatDateTime(doc.date)}</p>
                          </div>
                          <button className="btn-secondary btn-sm self-start sm:self-auto" onClick={() => setDocPreview(doc)}><Eye className="h-3.5 w-3.5" /> Ver documento</button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
              {pagerFor('documentos', data.docs.length, 'documentos')}
            </div>
          )}
        </div>
      </ModuleWorkspace>

      {/* Editar datos del paciente */}
      <EditPatientModal
        key={`${patient.id}-${editOpen}`}
        open={editOpen}
        patient={patient}
        onClose={() => setEditOpen(false)}
        onSave={(patch) => { updatePatient(patient.id, patch); setEditOpen(false) }}
      />

      {/* Vista previa de documento clínico */}
      <DocumentPreviewModal
        doc={docPreview}
        onClose={() => setDocPreview(null)}
        onPrint={() => window.print()}
      />
    </ModulePage>
  )
}

function EditPatientModal({ open, patient, onClose, onSave }: {
  open: boolean; patient: Patient; onClose: () => void; onSave: (patch: Partial<Patient>) => void
}) {
  const [showMore, setShowMore] = useState(false)
  const [form, setForm] = useState({
    name: patient.name, phone: patient.phone, email: patient.email, address: patient.address, insurer: patient.insurer, bloodType: patient.bloodType,
    emergencyName: patient.emergencyContact.name, emergencyPhone: patient.emergencyContact.phone, emergencyRelationship: patient.emergencyContact.relationship,
    allergies: patient.allergies.join(', '),
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={Pencil}
      eyebrow={`${patient.historyNumber} · DNI ${patient.dni}`}
      title="Editar datos del paciente"
      description="Actualice los datos principales. El resto puede editarse en Más datos."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button
            type="submit"
            form="edit-patient-form"
            className="btn-primary"
          >
            <CheckCircle2 className="h-4 w-4" /> Guardar cambios
          </button>
        </>
      }
    >
      <form
        id="edit-patient-form"
        onSubmit={(e) => {
          e.preventDefault()
          onSave({
            name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), address: form.address.trim(), insurer: form.insurer, bloodType: form.bloodType,
            emergencyContact: { name: form.emergencyName.trim(), phone: form.emergencyPhone.trim(), relationship: form.emergencyRelationship.trim() },
            allergies: form.allergies.split(',').map((a) => a.trim()).filter(Boolean),
          })
        }}
        className="space-y-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Nombres y apellidos" required className="sm:col-span-2">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field-input" />
          </FormField>
          <FormField label="Teléfono" required>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field-input" />
          </FormField>
          <FormField label="Seguro / financiador">
            <select value={form.insurer} onChange={(e) => setForm({ ...form, insurer: e.target.value as Insurer })} className="field-select">
              {INSURERS.map((ins) => <option key={ins} value={ins}>{ins}</option>)}
            </select>
          </FormField>
          <FormField label="Alergias" hint="Sepárelas con comas." className="sm:col-span-2">
            <input value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} className="field-input" placeholder="Ej. Penicilina, AINEs" />
          </FormField>
        </div>
        <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más datos (opcional)" hint="correo, dirección, grupo sanguíneo y contacto de emergencia">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Correo electrónico">
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Grupo sanguíneo">
              <select value={form.bloodType} onChange={(e) => setForm({ ...form, bloodType: e.target.value })} className="field-select">
                {BLOOD_TYPES.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
              </select>
            </FormField>
            <FormField label="Dirección" className="sm:col-span-2">
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Contacto de emergencia">
              <input value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Teléfono de emergencia">
              <input value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Parentesco" className="sm:col-span-2">
              <input value={form.emergencyRelationship} onChange={(e) => setForm({ ...form, emergencyRelationship: e.target.value })} className="field-input" />
            </FormField>
          </div>
        </FormExtra>
      </form>
    </Modal>
  )
}

function DocumentPreviewModal({ doc, onClose, onPrint }: { doc: ClinicalDoc | null; onClose: () => void; onPrint: () => void }) {
  const { state } = useClinic()
  if (!doc) return null
  const patient = state.patients.find((p) => p.id === (state.labOrders.find((l) => l.id === doc.refId)?.patientId ?? state.prescriptions.find((r) => r.id === doc.refId)?.patientId ?? state.evolutions.find((e) => e.id === doc.refId)?.patientId ?? state.admissions.find((a) => a.id === doc.refId)?.patientId ?? state.discharges.find((d) => d.id === doc.refId)?.patientId))
  const patientHeader = patient && (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbfaf7] px-4 py-3">
      <div>
        <p className="text-[13px] font-extrabold text-ink">{patient.name}</p>
        <p className="text-[11px] font-semibold text-muted">{patient.historyNumber} · DNI {patient.dni} · {ageLabel(patient.birthDate)} · {patient.sex}</p>
      </div>
      <span className="text-[10.5px] font-bold text-muted">Clínica Corazón de Jesús S.A.C.</span>
    </div>
  )

  let body: React.ReactNode = null
  if (doc.kind === 'lab') {
    const order = state.labOrders.find((l) => l.id === doc.refId)
    if (order) {
      body = (
        <>
          {patientHeader}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="font-display text-[22px] text-ink">{order.code}</span>
            <Pill tone={labStatusMeta[order.status].tone}>{labStatusMeta[order.status].label}</Pill>
            <Pill tone={order.priority === 'Urgente' ? 'coral' : 'neutral'}>{order.priority}</Pill>
            <span className="text-[11px] font-semibold text-muted">{formatDateTime(order.publishedAt ?? order.date)}</span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="table-base min-w-[520px]">
              <thead><tr><th>Examen</th><th>Resultado</th><th>Unidad</th><th>Referencia</th><th>Estado</th></tr></thead>
              <tbody>
                {order.tests.map((t) => (
                  <tr key={t.id}>
                    <td className="text-[12.5px] font-bold text-ink">{t.name}</td>
                    <td className={cn('text-[13px] font-extrabold', t.flag === 'crítico' ? 'text-red-700' : t.flag === 'alto' ? 'text-coral-600' : 'text-ink')}>{t.result}</td>
                    <td className="text-[11.5px] text-muted">{t.unit}</td>
                    <td className="text-[11.5px] text-muted">{t.reference}</td>
                    <td><Pill tone={labFlagMeta[t.flag].tone}>{labFlagMeta[t.flag].label}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {order.observations && <p className="mt-3 text-[12px] leading-relaxed text-ink-soft"><span className="font-extrabold">Observaciones: </span>{order.observations}</p>}
          <div className="mt-5 flex items-end justify-between border-t border-line pt-4 text-[11.5px] font-semibold text-muted">
            <span>Muestra: {order.sampleType} {order.sampleId ? `· ${order.sampleId}` : ''}</span>
            <span className="text-right"><span className="block font-extrabold text-ink">{order.validatedBy ?? 'Pendiente de validación'}</span>Bacteriólogo clínico</span>
          </div>
        </>
      )
    }
  } else if (doc.kind === 'rx') {
    const rx = state.prescriptions.find((r) => r.id === doc.refId)
    const doctor = state.doctors.find((d) => d.id === rx?.doctorId)
    if (rx) {
      body = (
        <>
          {patientHeader}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="font-display text-[22px] text-ink">{rx.code}</span>
            <Pill tone={prescriptionStatusMeta[rx.status].tone}>{prescriptionStatusMeta[rx.status].label}</Pill>
            <span className="text-[11px] font-semibold text-muted">{formatDateTime(rx.date)} · {doctor?.name}</span>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="table-base min-w-[520px]">
              <thead><tr><th>Medicamento</th><th>Dosis</th><th>Frecuencia</th><th>Duración</th><th>Cant.</th></tr></thead>
              <tbody>
                {rx.items.map((item) => (
                  <tr key={item.id}>
                    <td className="text-[12.5px] font-extrabold text-ink">{item.medication}</td>
                    <td className="text-[12px] text-ink-soft">{item.dose}</td>
                    <td className="text-[12px] text-ink-soft">{item.frequency}</td>
                    <td className="text-[12px] text-ink-soft">{item.duration}</td>
                    <td className="text-[12px] font-extrabold text-ink">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rx.notes && <p className="mt-3 text-[12px] leading-relaxed text-ink-soft"><span className="font-extrabold">Indicaciones: </span>{rx.notes}</p>}
          <div className="mt-6 flex justify-end border-t border-line pt-4 text-right text-[11.5px]">
            <div><p className="font-extrabold text-ink">{doctor?.name}</p><p className="font-semibold text-muted">{doctor?.cmp} · {doctor?.specialty}</p></div>
          </div>
        </>
      )
    }
  } else if (doc.kind === 'discharge') {
    const dis = state.discharges.find((d) => d.id === doc.refId)
    const doctor = state.doctors.find((d) => d.id === dis?.doctorId)
    if (dis) {
      body = (
        <>
          {patientHeader}
          <p className="eyebrow text-brand-600">Resumen de hospitalización</p>
          <h3 className="mt-1.5 text-[16px] font-extrabold text-ink">{dis.diagnosis} <span className="text-[11.5px] font-bold text-muted">· CIE-10 {dis.cie10}</span></h3>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">{dis.summary}</p>
          <div className="mt-4">
            <p className="field-label">Indicaciones posteriores al alta</p>
            <ul className="space-y-2">
              {dis.indications.map((ind, idx) => (
                <li key={idx} className="flex items-start gap-2.5 rounded-xl bg-[#fbfaf7] px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-soft">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-extrabold text-brand-800">{idx + 1}</span>{ind}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-5 grid gap-3 border-t border-line pt-4 text-[11.5px] sm:grid-cols-2">
            <div><p className="font-semibold text-muted">Médico responsable del alta</p><p className="mt-0.5 font-extrabold text-ink">{doctor?.name} · {doctor?.cmp}</p></div>
            <div><p className="font-semibold text-muted">Responsable del paciente</p><p className="mt-0.5 font-extrabold text-ink">{dis.responsible} ({dis.relationship})</p></div>
          </div>
        </>
      )
    }
  } else if (doc.kind === 'admission') {
    const adm = state.admissions.find((a) => a.id === doc.refId)
    const doctor = state.doctors.find((d) => d.id === adm?.doctorId)
    const bed = state.beds.find((b) => b.id === adm?.bedId)
    if (adm) {
      body = (
        <>
          {patientHeader}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#fbfaf7] p-4 sm:col-span-2">
              <p className="eyebrow">Diagnóstico de ingreso</p>
              <p className="mt-1.5 text-[15px] font-extrabold text-ink">{adm.diagnosis} <span className="text-[11.5px] font-bold text-muted">· CIE-10 {adm.cie10}</span></p>
              <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">{adm.reason}</p>
            </div>
            <InfoRow label="Servicio" value={adm.service} />
            <InfoRow label="Cama" value={`${bed?.area} · ${bed?.code}`} />
            <InfoRow label="Médico tratante" value={doctor?.name} />
            <InfoRow label="Fecha de ingreso" value={formatDateTime(adm.admittedAt)} />
            <InfoRow label="Estado" value={admissionStatusMeta[adm.status].label} />
            <InfoRow label="Dieta" value={adm.diet} />
          </div>
        </>
      )
    }
  } else {
    const ev = state.evolutions.find((e) => e.id === doc.refId)
    const doctor = state.doctors.find((d) => d.id === ev?.doctorId)
    if (ev) {
      body = (
        <>
          {patientHeader}
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={evolutionTypeMeta[ev.type].tone}>{evolutionTypeMeta[ev.type].label}</Pill>
            <span className="text-[11.5px] font-semibold text-muted">{formatDateTime(ev.date)} · {doctor?.name}</span>
          </div>
          <h3 className="mt-2 text-[15.5px] font-extrabold text-ink">{ev.diagnosis}</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              { l: 'S', t: 'Subjetivo', x: ev.subjective }, { l: 'O', t: 'Objetivo', x: ev.objective },
              { l: 'A', t: 'Análisis', x: ev.assessment }, { l: 'P', t: 'Plan', x: ev.plan },
            ].map((b) => (
              <div key={b.l} className="rounded-2xl border border-line p-3.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700">{b.l} · {b.t}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{b.x}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-end border-t border-line pt-4 text-right text-[11.5px]">
            <div><p className="font-extrabold text-ink">{doctor?.name}</p><p className="font-semibold text-muted">{doctor?.cmp} · {doctor?.specialty}</p></div>
          </div>
        </>
      )
    }
  }

  return (
    <Modal
      open={!!doc}
      onClose={onClose}
      size="xl"
      icon={doc.icon}
      eyebrow="Documento clínico"
      title={doc.title}
      description={formatDateTime(doc.date)}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cerrar</button>
          <button className="btn-primary" onClick={onPrint}><Printer className="h-4 w-4" /> Imprimir documento</button>
        </>
      }
    >
      <div className="rounded-3xl border border-line bg-white p-4 sm:p-5">{body ?? <p className="text-[12.5px] text-muted">El documento no está disponible.</p>}</div>
      <div className="mt-4 flex items-center justify-between gap-3 text-[11px] font-semibold text-muted">
        <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Documento generado desde la historia clínica</span>
        <span>Av. Mariscal Benavides N.º 565, San Vicente de Cañete</span>
      </div>
    </Modal>
  )
}
