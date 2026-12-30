import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Activity, AlertTriangle, BedDouble, Check, CheckCircle2, ClipboardCheck, ClipboardList, Clock, HeartPulse, Plus,
  X,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useClinic } from '../store/ClinicContext'
import { cn, dateKey, formatDate, formatDateTime, formatTime, pct } from '../lib/utils'
import { severityMeta, shiftTone } from '../lib/status'
import type { Tone } from '../lib/tone'
import {
  Avatar, EmptyState, FormField, FormExtra, Modal, Pill, Progress, SearchField, Segmented, Tabs,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, Pagination, SlotList } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { PatientSearchSelect } from '../components/SearchSelect'

type VitalMetric = 'fc' | 'spo2' | 'temp' | 'pas'
type NoteFilter = 'todos' | 'seleccionado'
type NoteCategory = 'Evolución' | 'Procedimiento' | 'Observación' | 'Educación'
type Shift = 'Mañana' | 'Tarde' | 'Noche'
type NursingTab = 'medicamentos' | 'notas' | 'actividades'

const metricConfig: Record<VitalMetric, { label: string; unit: string; color: string }> = {
  fc: { label: 'Frecuencia cardíaca', unit: 'lpm', color: '#E85F43' },
  spo2: { label: 'Saturación de oxígeno', unit: '%', color: '#2D8476' },
  temp: { label: 'Temperatura corporal', unit: '°C', color: '#D99A2B' },
  pas: { label: 'Presión arterial sistólica', unit: 'mmHg', color: '#3B7FA0' },
}

const NURSES = ['Enf. Lucía Tapia', 'Enf. Rosa Paredes', 'Enf. Carlos Muñoz']
const TASK_CATEGORIES = ['Control', 'Cuidado', 'Procedimiento', 'Educación', 'Coordinación']

interface VitalDraft {
  patientId: string; pa: string; fc: string; fr: string; temp: string; spo2: string; pain: string; glucose: string; weight: string; by: string
}

const defaultVitalDraft = (patientId: string): VitalDraft => ({
  patientId, pa: '120/80', fc: '78', fr: '18', temp: '36.5', spo2: '98', pain: '0', glucose: '', weight: '', by: NURSES[0],
})

interface NursingNoteDraft { patientId: string; shift: Shift; category: NoteCategory; note: string; nurse: string }
const emptyNoteDraft = (patientId: string): NursingNoteDraft => ({ patientId, shift: 'Mañana', category: 'Evolución', note: '', nurse: NURSES[0] })

export function Nursing() {
  const { state, addVital, administerMedication, omitMedication, addNursingNote, toggleNursingTask, addNursingTask } = useClinic()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const inpatients = useMemo(() => state.admissions.filter((a) => a.status === 'hospitalizado'), [state.admissions])
  const [selectedPatientId, setSelectedPatientId] = useState<string>(inpatients[0]?.patientId ?? state.patients[0]?.id ?? '')
  const [patientQuery, setPatientQuery] = useState('')
  const [metric, setMetric] = useState<VitalMetric>('fc')
  const [nursingTab, setNursingTab] = useState<NursingTab>('medicamentos')
  const [noteFilter, setNoteFilter] = useState<NoteFilter>('seleccionado')
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [taskDraft, setTaskDraft] = useState({ time: '15:00', title: '', patientId: '', category: 'Cuidado' })
  const [vitalOpen, setVitalOpen] = useState(false)
  const [vitalDraft, setVitalDraft] = useState<VitalDraft>(() => defaultVitalDraft(inpatients[0]?.patientId ?? ''))
  const [vitalMore, setVitalMore] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [noteDraft, setNoteDraft] = useState<NursingNoteDraft>(() => emptyNoteDraft(inpatients[0]?.patientId ?? ''))

  useEffect(() => {
    const wantsNote = searchParams.get('nota') === '1'
    const patientId = searchParams.get('pacienteId')
    if (patientId && state.patients.some((p) => p.id === patientId)) setSelectedPatientId(patientId)
    if (wantsNote) {
      setNoteDraft(emptyNoteDraft(patientId ?? selectedPatientId))
      setNoteOpen(true)
    }
    if (wantsNote || patientId) {
      const next = new URLSearchParams(searchParams)
      ;['nota', 'pacienteId'].forEach((key) => next.delete(key))
      setSearchParams(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const patientRows = useMemo(() => {
    const q = patientQuery.trim().toLowerCase()
    return inpatients
      .map((admission) => {
        const patient = state.patients.find((p) => p.id === admission.patientId)
        const bed = state.beds.find((b) => b.id === admission.bedId)
        if (!patient) return null
        return { admission, patient, bed, sev: severityMeta[admission.severity] }
      })
      .filter((row): row is NonNullable<typeof row> => {
        if (!row) return false
        if (!q) return true
        const haystack = `${row.patient.name} ${row.patient.historyNumber} ${row.bed?.code ?? ''} ${row.bed?.area ?? ''} ${row.admission.service} ${row.sev.label}`.toLowerCase()
        return haystack.includes(q)
      })
  }, [inpatients, state.patients, state.beds, patientQuery])
  const patientPager = usePagination(patientRows, 10, patientQuery)

  const today = dateKey()
  const selectedPatient = state.patients.find((p) => p.id === selectedPatientId) ?? state.patients[0]
  const selectedAdmission = inpatients.find((a) => a.patientId === selectedPatient?.id)
  const selectedBed = selectedAdmission ? state.beds.find((b) => b.id === selectedAdmission.bedId) : undefined

  const todaysVitals = state.vitals.filter((v) => dateKey(v.date) === today)
  const pendingMeds = state.medAdministrations.filter((m) => m.status === 'pendiente')
  const administeredMeds = state.medAdministrations.filter((m) => m.status === 'administrado')

  const patientVitals = useMemo(
    () => state.vitals.filter((v) => v.patientId === selectedPatient?.id).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [state.vitals, selectedPatient?.id],
  )
  const latestVital = patientVitals[patientVitals.length - 1]
  const patientMeds = state.medAdministrations
    .filter((m) => m.patientId === selectedPatient?.id && dateKey(m.scheduledAt) === today)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  const patientIndications = state.indications.filter((i) => i.patientId === selectedPatient?.id && i.status === 'activa')

  const chartData = patientVitals.map((v) => ({
    label: `${formatDate(v.date, 'short')} · ${formatTime(v.date)}`,
    value: metric === 'fc' ? v.fc : metric === 'spo2' ? v.spo2 : metric === 'temp' ? v.temp : Number(v.pa.split('/')[0]),
  }))
  const values = chartData.map((d) => d.value)
  const pad = metric === 'spo2' ? 2 : metric === 'temp' ? 0.5 : 8
  const domain: [number, number] = values.length > 0 ? [Math.floor(Math.min(...values) - pad), Math.ceil(Math.max(...values) + pad)] : [0, 100]

  const notes = useMemo(() => {
    return [...state.nursingNotes]
      .filter((n) => noteFilter === 'todos' || n.patientId === selectedPatient?.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [state.nursingNotes, noteFilter, selectedPatient?.id])

  const tasks = state.nursingTasks
  const doneTasks = tasks.filter((t) => t.done).length

  const openTaskForm = () => {
    setTaskDraft({ time: formatTime(new Date()), title: '', patientId: selectedPatient?.id ?? inpatients[0]?.patientId ?? '', category: 'Cuidado' })
    setTaskFormOpen(true)
  }

  const openVitalModal = () => {
    setVitalDraft(defaultVitalDraft(selectedPatient?.id ?? ''))
    setVitalMore(false)
    setVitalOpen(true)
  }

  const openNoteModal = () => {
    setNoteDraft(emptyNoteDraft(selectedPatient?.id ?? ''))
    setNoteOpen(true)
  }

  const submitVital = (event: React.FormEvent) => {
    event.preventDefault()
    if (!vitalDraft.patientId) return
    addVital({
      patientId: vitalDraft.patientId, pa: vitalDraft.pa.trim(), fc: Number(vitalDraft.fc), fr: Number(vitalDraft.fr), temp: Number(vitalDraft.temp),
      spo2: Number(vitalDraft.spo2), pain: Number(vitalDraft.pain), glucose: vitalDraft.glucose ? Number(vitalDraft.glucose) : undefined,
      weight: vitalDraft.weight ? Number(vitalDraft.weight) : undefined, by: vitalDraft.by,
    })
    setSelectedPatientId(vitalDraft.patientId)
    setVitalOpen(false)
  }

  const submitNote = (event: React.FormEvent) => {
    event.preventDefault()
    if (!noteDraft.patientId) return
    addNursingNote({ patientId: noteDraft.patientId, shift: noteDraft.shift, category: noteDraft.category, note: noteDraft.note.trim(), nurse: noteDraft.nurse })
    setNoteOpen(false)
  }

  const submitTask = (event: React.FormEvent) => {
    event.preventDefault()
    if (!taskDraft.title.trim() || !taskDraft.patientId) return
    addNursingTask({ time: taskDraft.time || '15:00', title: taskDraft.title.trim(), patientId: taskDraft.patientId, category: taskDraft.category })
    setTaskFormOpen(false)
  }

  const latestCards = latestVital ? [
    { label: 'Presión arterial', value: latestVital.pa, unit: 'mmHg', tone: 'blue' as Tone },
    { label: 'Frec. cardíaca', value: latestVital.fc, unit: 'lpm', tone: latestVital.fc > 100 ? 'coral' as Tone : 'brand' as Tone },
    { label: 'Frec. respiratoria', value: latestVital.fr, unit: 'rpm', tone: latestVital.fr > 24 ? 'amber' as Tone : 'brand' as Tone },
    { label: 'Temperatura', value: latestVital.temp, unit: '°C', tone: latestVital.temp >= 38 ? 'coral' as Tone : 'brand' as Tone },
    { label: 'SpO₂', value: latestVital.spo2, unit: '%', tone: latestVital.spo2 < 92 ? 'coral' as Tone : 'brand' as Tone },
    { label: 'Dolor', value: `${latestVital.pain}/10`, unit: 'EVA', tone: latestVital.pain >= 6 ? 'amber' as Tone : 'neutral' as Tone },
  ] : []

  const categoryTones: Record<NoteCategory, Tone> = { 'Evolución': 'brand', 'Procedimiento': 'blue', 'Observación': 'amber', 'Educación': 'violet' }

  return (
    <ModulePage>
      <ModuleHeader
        title="Enfermería"
        description="Signos vitales, medicamentos y notas del turno."
        actions={
          <>
            <button className="btn-secondary" onClick={openVitalModal}><Activity className="h-4 w-4" /> Registrar signos vitales</button>
            <button className="btn-primary" onClick={openNoteModal}><Plus className="h-4 w-4" /> Nueva nota de enfermería</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: BedDouble, tone: 'brand', label: 'Pacientes a cargo', value: inpatients.length, hint: `${inpatients.filter((a) => a.severity === 'crítico').length} en estado crítico` },
          { icon: Activity, tone: 'blue', label: 'Controles de signos vitales hoy', value: todaysVitals.length, hint: 'registrados en el turno' },
          { icon: Clock, tone: 'amber', label: 'Medicamentos pendientes', value: pendingMeds.length, hint: 'por administrar en el turno' },
          { icon: CheckCircle2, tone: 'green', label: 'Medicamentos administrados', value: administeredMeds.length, hint: 'registrados hoy con hora' },
        ]}
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[180px_minmax(0,1.4fr)_230px] xl:grid-cols-[240px_minmax(0,1fr)_270px] 2xl:grid-cols-[260px_minmax(0,1fr)_300px]">
        <section className="card flex min-h-0 flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-3 py-2">
            <p className="eyebrow text-brand-600">Pacientes</p>
            <span className="text-[10px] font-medium text-muted">{inpatients.length} en estancia</span>
          </div>
          <div className="shrink-0 px-2.5 pb-2 pt-2.5">
            <SearchField value={patientQuery} onChange={setPatientQuery} placeholder="Buscar paciente o cama…" inputClassName="!h-8 !pl-8 !text-[11px]" />
          </div>
          {patientRows.length === 0 ? (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-3 text-center">
              <p className="text-[11.5px] font-semibold text-ink">Sin pacientes</p>
              <p className="text-[10.5px] leading-relaxed text-muted">Pruebe con otro nombre, cama o servicio.</p>
              <button className="btn-secondary btn-sm" onClick={() => setPatientQuery('')}>Limpiar búsqueda</button>
            </div>
          ) : (
            <>
              <SlotList className="px-2 pb-1" count={10} gap={6}>
                {patientPager.items.map(({ admission, patient, bed, sev }) => {
                  const active = patient.id === selectedPatient?.id
                  return (
                    <button
                      key={admission.id}
                      onClick={() => setSelectedPatientId(patient.id)}
                      title={`${patient.name}${bed ? ` · ${bed.area} ${bed.code}` : ''}`}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition',
                        active ? 'border-brand-900 bg-brand-900 text-white' : 'border-line bg-white hover:border-brand-200 hover:bg-brand-50/40',
                      )}
                    >
                      <Avatar name={patient.name} tone={active ? 'teal' : patient.avatarTone} size="xs" />
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate text-[11.5px] font-semibold leading-tight', active ? 'text-white' : 'text-ink')}>{patient.name.split(' ').slice(0, 2).join(' ')}</span>
                        <span className={cn('mt-0.5 flex items-center gap-1 truncate text-[9.5px] font-medium leading-tight', active ? 'text-brand-100/75' : 'text-muted')}>
                          {bed?.code ?? '—'} · <span className={active ? 'text-coral-300' : sev.tone === 'red' ? 'text-red-600' : sev.tone === 'amber' ? 'text-amber-600' : 'text-brand-600'}>{sev.label}</span>
                        </span>
                      </span>
                    </button>
                  )
                })}
              </SlotList>
              <Pagination compact page={patientPager.page} totalPages={patientPager.totalPages} total={patientPager.total} from={patientPager.from} to={patientPager.to} onPageChange={patientPager.setPage} label="pacientes" />
            </>
          )}
        </section>

        {selectedPatient && (
          <>
            <section className="card flex min-h-0 flex-col overflow-hidden">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={selectedPatient.name} tone={selectedPatient.avatarTone} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold leading-tight text-ink">{selectedPatient.name}</p>
                    <p className="truncate text-[10.5px] font-medium text-muted">{selectedPatient.historyNumber} · {selectedBed ? `${selectedBed.area} ${selectedBed.code}` : 'Ambulatorio'}{selectedAdmission ? ` · ${selectedAdmission.service}` : ''}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button className="btn-secondary btn-sm !px-2 !py-1.5 !text-[10.5px]" onClick={() => navigate(`/historias/${selectedPatient.id}`)}><ClipboardList className="h-3.5 w-3.5" /> Historia</button>
                  <button className="btn-primary btn-sm !px-2 !py-1.5 !text-[10.5px]" onClick={openVitalModal}><Plus className="h-3.5 w-3.5" /> Registrar control</button>
                </div>
              </div>

              <div className="scroll-area flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
                {latestVital ? (
                  <>
                    <div className="grid shrink-0 grid-cols-2 gap-2 xl:grid-cols-3">
                      {latestCards.map((card) => (
                        <div key={card.label} className="rounded-xl border border-line bg-[#fbfaf7] px-2.5 py-2">
                          <p className="truncate text-[9px] font-bold uppercase tracking-[0.07em] text-muted">{card.label}</p>
                          <p className="mt-1 truncate text-[16px] font-semibold leading-none tracking-[-0.02em] text-ink">{card.value} <span className="text-[9px] font-medium text-muted">{card.unit}</span></p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[10.5px] font-medium text-muted">
                      Último control {formatDateTime(latestVital.date)} · {latestVital.by}
                      {latestVital.glucose !== undefined && ` · Glucosa ${latestVital.glucose} mg/dL`}
                      {latestVital.weight !== undefined && ` · Peso ${latestVital.weight} kg`}
                    </p>

                    <div className="mt-2.5 flex min-h-[150px] flex-1 flex-col rounded-2xl border border-line p-3">
                      <div className="mb-1.5 flex shrink-0 flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] font-semibold text-ink">Tendencia de signos vitales <span className="font-medium text-muted">· {chartData.length} controles</span></p>
                        <Segmented
                          value={metric}
                          onChange={setMetric}
                          options={[
                            { value: 'fc', label: 'FC' }, { value: 'spo2', label: 'SpO₂' }, { value: 'temp', label: 'T°' }, { value: 'pas', label: 'PA sist.' },
                          ]}
                        />
                      </div>
                      <div className="min-h-0 flex-1">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 4, right: 8, left: -6, bottom: 0 }}>
                            <defs>
                              <linearGradient id={`vitalGrad-${metric}`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={metricConfig[metric].color} stopOpacity={0.26} />
                                <stop offset="100%" stopColor={metricConfig[metric].color} stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ece7dd" />
                            <XAxis dataKey="label" tick={{ fontSize: 9.5, fill: '#72817e', fontWeight: 500 }} axisLine={false} tickLine={false} />
                            <YAxis domain={domain} tick={{ fontSize: 9.5, fill: '#72817e', fontWeight: 500 }} axisLine={false} tickLine={false} width={40} />
                            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e2d7', fontSize: 11, fontWeight: 500 }} formatter={(value) => [`${value} ${metricConfig[metric].unit}`, metricConfig[metric].label]} />
                            <Area type="monotone" dataKey="value" stroke={metricConfig[metric].color} strokeWidth={2.2} fill={`url(#vitalGrad-${metric})`} dot={{ r: 3, fill: '#fff', stroke: metricConfig[metric].color, strokeWidth: 2 }} activeDot={{ r: 4.5 }} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="mt-2.5 shrink-0 overflow-hidden rounded-2xl border border-line">
                      <table className="table-base table-compact table-dense min-w-[430px] [&_th]:!px-2 [&_td]:!px-2 [&_tbody_td]:!py-1.5">
                        <thead>
                          <tr><th>Fecha y hora</th><th>PA</th><th>FC</th><th>FR</th><th>T°</th><th>SpO₂</th><th>Dolor</th><th>Registró</th></tr>
                        </thead>
                        <tbody>
                          {[...patientVitals].reverse().slice(0, 5).map((v) => (
                            <tr key={v.id}>
                              <td className="whitespace-nowrap text-[11px] font-semibold text-ink">{formatDate(v.date, 'short')} · {formatTime(v.date)}</td>
                              <td className="text-[11px] font-semibold text-ink-soft">{v.pa}</td>
                              <td className={cn('text-[11px] font-semibold', v.fc > 100 ? 'text-coral-600' : 'text-ink-soft')}>{v.fc}</td>
                              <td className="text-[11px] font-semibold text-ink-soft">{v.fr}</td>
                              <td className={cn('text-[11px] font-semibold', v.temp >= 38 ? 'text-coral-600' : 'text-ink-soft')}>{v.temp}°</td>
                              <td className={cn('text-[11px] font-semibold', v.spo2 < 92 ? 'text-coral-600' : 'text-ink-soft')}>{v.spo2}%</td>
                              <td className="text-[11px] font-semibold text-ink-soft">{v.pain}/10</td>
                              <td className="whitespace-nowrap text-[10.5px] font-medium text-muted">{v.by}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <EmptyState icon={HeartPulse} title="Sin signos vitales registrados" description="Registre el primer control de este paciente para visualizar su tendencia." action={<button className="btn-primary" onClick={openVitalModal}><Plus className="h-4 w-4" /> Registrar control</button>} />
                )}
              </div>
            </section>

            <section className="card flex min-h-0 flex-col overflow-hidden">
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-2 py-1.5">
                <Tabs
                  size="sm"
                  className="[&>button]:!px-2 [&>button]:!text-[11.5px]"
                  active={nursingTab}
                  onChange={(id) => setNursingTab(id as NursingTab)}
                  tabs={[
                    { id: 'medicamentos', label: 'Medicamentos', count: patientMeds.length },
                    { id: 'notas', label: 'Notas', count: state.nursingNotes.filter((n) => n.patientId === selectedPatient.id).length },
                    { id: 'actividades', label: 'Actividades', count: tasks.filter((t) => !t.done).length },
                  ]}
                />
                {nursingTab === 'notas' && <button className="btn-primary btn-sm mr-1 shrink-0 !px-2 !py-1.5 !text-[10.5px]" onClick={openNoteModal}><Plus className="h-3.5 w-3.5" /> Nueva nota</button>}
                {nursingTab === 'actividades' && !taskFormOpen && <button className="btn-secondary btn-sm mr-1 shrink-0 !px-2 !py-1.5 !text-[10.5px]" onClick={openTaskForm}><Plus className="h-3.5 w-3.5" /> Agregar</button>}
              </div>

              {nursingTab === 'medicamentos' && (
                <div className="scroll-area min-h-0 flex-1 overflow-y-auto p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="eyebrow text-brand-600">Medicamentos</p>
                    <span className="shrink-0 text-[10px] font-semibold text-amber-700">{patientMeds.filter((m) => m.status === 'pendiente').length} {patientMeds.filter((m) => m.status === 'pendiente').length === 1 ? 'pendiente' : 'pendientes'}</span>
                  </div>
                  <div className="space-y-2">
                    {patientMeds.map((med) => (
                      <div key={med.id} className="flex items-start gap-2.5 rounded-xl border border-line bg-white px-3 py-2.5">
                        <div className={cn('flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border text-center', med.status === 'administrado' ? 'border-brand-100 bg-brand-50 text-brand-800' : med.status === 'omitido' ? 'border-red-100 bg-red-50 text-red-700' : 'border-amber-100 bg-amber-50 text-amber-800')}>
                          <span className="text-[10px] font-semibold leading-none">{formatTime(med.scheduledAt)}</span>
                          <span className="mt-0.5 text-[8px] font-medium uppercase tracking-wide opacity-65">{med.route}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold leading-snug text-ink">{med.medication}</p>
                          <p className="mt-0.5 text-[10.5px] font-medium text-muted">{med.dose} · {med.route}</p>
                          {med.status === 'administrado' && med.administeredAt && <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-700"><CheckCircle2 className="h-3 w-3" /> Administrado {formatTime(med.administeredAt)} · {med.nurse}</p>}
                          {med.status === 'omitido' && <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-red-600"><AlertTriangle className="h-3 w-3" /> Omitido · requiere revisión</p>}
                          {med.status === 'pendiente' && (
                            <div className="mt-1.5 flex items-center gap-1.5">
                              <button onClick={() => administerMedication(med.id)} className="btn-primary btn-sm !px-2.5 !py-1.5"><Check className="h-3 w-3" /> Administrar</button>
                              <button onClick={() => omitMedication(med.id)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2 py-1.5 text-[10.5px] font-semibold text-muted transition hover:border-coral-200 hover:bg-coral-50 hover:text-coral-700"><X className="h-3 w-3" /> Omitir</button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {patientMeds.length === 0 && <div className="rounded-xl bg-[#fbfaf7] px-4 py-6 text-center text-[12px] font-medium text-muted">No hay medicamentos programados para hoy.</div>}
                  </div>

                  <div className="mt-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <p className="eyebrow text-brand-600">Indicaciones médicas activas</p>
                      <span className="text-[10px] font-semibold text-brand-700">{patientIndications.length}</span>
                    </div>
                    <div className="space-y-1.5">
                      {patientIndications.map((ind) => (
                        <div key={ind.id} className="flex items-start gap-2 rounded-lg bg-[#fbfaf7] px-2.5 py-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-[11.5px] font-semibold leading-snug text-ink">{ind.medication}</p>
                            <p className="text-[10px] font-medium text-muted">{ind.dose} · {ind.route} · {ind.frequency} · {ind.duration}</p>
                          </div>
                        </div>
                      ))}
                      {patientIndications.length === 0 && <p className="text-[11.5px] font-medium text-muted">Sin indicaciones activas.</p>}
                    </div>
                  </div>
                </div>
              )}

              {nursingTab === 'notas' && (
                <>
                  <div className="flex shrink-0 items-center gap-1.5 border-b border-line-soft px-3.5 py-2">
                    <span className="text-[10px] font-medium text-muted">Mostrar:</span>
                    {([['seleccionado', 'De este paciente'], ['todos', 'Todas']] as [NoteFilter, string][]).map(([value, label]) => (
                      <button key={value} onClick={() => setNoteFilter(value)} className={cn('rounded-lg px-2 py-1 text-[10.5px] font-semibold transition', noteFilter === value ? 'bg-brand-900 text-white' : 'bg-[#f4f1ea] text-muted hover:text-ink')}>{label}</button>
                    ))}
                  </div>
                  <div className="scroll-area min-h-0 flex-1 overflow-y-auto p-3">
                    <div className="space-y-2">
                      {notes.map((note) => {
                        const patient = state.patients.find((p) => p.id === note.patientId)
                        return (
                          <article key={note.id} className="rounded-xl border border-line bg-white p-3">
                            <div className="flex flex-wrap items-start justify-between gap-1.5">
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><ClipboardCheck className="h-3.5 w-3.5" /></span>
                                <div className="min-w-0">
                                  <p className="truncate text-[11.5px] font-semibold leading-tight text-ink">{patient?.name ?? 'Paciente'}</p>
                                  <p className="truncate text-[10px] font-medium text-muted">{note.nurse} · {formatDateTime(note.date)}</p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <Pill tone={shiftTone[note.shift]}>{note.shift}</Pill>
                                <Pill tone={categoryTones[note.category]}>{note.category}</Pill>
                              </div>
                            </div>
                            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft">{note.note}</p>
                          </article>
                        )
                      })}
                      {notes.length === 0 && <EmptyState icon={ClipboardList} title="Sin notas de enfermería" description="Registre la primera nota del turno para este paciente." action={<button className="btn-primary" onClick={openNoteModal}><Plus className="h-4 w-4" /> Nueva nota</button>} />}
                    </div>
                  </div>
                </>
              )}

              {nursingTab === 'actividades' && (
                <>
                  <div className="shrink-0 px-3.5 pb-2 pt-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[11px] font-medium text-muted">{pct(doneTasks, tasks.length || 1)}% de las actividades asistenciales completadas</p>
                      <span className="font-display text-[20px] font-bold leading-none tracking-[-0.04em] text-ink">{doneTasks}<span className="text-[12px] font-medium text-muted">/{tasks.length}</span></span>
                    </div>
                    <Progress value={pct(doneTasks, tasks.length || 1)} tone={doneTasks === tasks.length ? 'brand' : 'amber'} className="mt-1.5 h-1.5" />
                  </div>
                  {taskFormOpen && (
                    <form onSubmit={submitTask} className="mx-3.5 mb-2 shrink-0 rounded-xl border border-line bg-[#fbfaf7] p-3 animate-fade-in">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-[9.5px] font-bold uppercase tracking-[0.11em] text-muted">Nueva actividad del turno</p>
                        <button type="button" onClick={() => setTaskFormOpen(false)} className="flex h-5 w-5 items-center justify-center rounded text-muted hover:bg-white hover:text-ink" aria-label="Cerrar formulario"><X className="h-3 w-3" /></button>
                      </div>
                      <input required autoFocus value={taskDraft.title} onChange={(e) => setTaskDraft({ ...taskDraft, title: e.target.value })} className="field-input !h-9 !text-[12px]" placeholder="Ej. Control de saturación post nebulización…" />
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <input type="time" value={taskDraft.time} onChange={(e) => setTaskDraft({ ...taskDraft, time: e.target.value })} className="field-input w-full min-w-0 !h-9 !px-2.5 !text-[11.5px]" aria-label="Hora" />
                        <select value={taskDraft.category} onChange={(e) => setTaskDraft({ ...taskDraft, category: e.target.value })} className="field-select w-full min-w-0 !h-9 !pl-2.5 !pr-8 !text-[11.5px]" aria-label="Categoría">
                          {TASK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <PatientSearchSelect
                          patients={inpatients.flatMap((adm) => {
                            const p = state.patients.find((item) => item.id === adm.patientId)
                            return p ? [p] : []
                          })}
                          value={taskDraft.patientId}
                          onChange={(patientId) => setTaskDraft({ ...taskDraft, patientId })}
                          required
                          size="sm"
                          className="col-span-2"
                          placeholder="Seleccione paciente…"
                          ariaLabel="Paciente de la actividad"
                        />
                      </div>
                      <div className="mt-2 flex justify-end gap-1.5">
                        <button type="button" className="btn-ghost btn-sm !py-1.5" onClick={() => setTaskFormOpen(false)}>Cancelar</button>
                        <button type="submit" className="btn-primary btn-sm !py-1.5" disabled={!taskDraft.title.trim() || !taskDraft.patientId}><Plus className="h-3 w-3" /> Agregar</button>
                      </div>
                    </form>
                  )}
                  <div className="scroll-area min-h-0 flex-1 overflow-y-auto px-2">
                    {tasks.map((task) => {
                      const patient = state.patients.find((p) => p.id === task.patientId)
                      const bed = state.beds.find((b) => b.patientId === task.patientId && b.status === 'ocupada')
                      return (
                        <button key={task.id} onClick={() => toggleNursingTask(task.id)} className="flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-[#fbfaf7]">
                          <span className={cn('mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition', task.done ? 'border-brand-700 bg-brand-700 text-white' : 'border-[#d5cfc3] bg-white text-transparent')}>
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cn('block text-[11.5px] font-semibold leading-snug', task.done ? 'text-muted line-through' : 'text-ink')}>{task.title}</span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10px] font-medium text-muted">
                              <span className="inline-flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> {task.time}</span>
                              <span>· {patient?.name.split(' ').slice(0, 2).join(' ')} {bed ? `(${bed.code})` : ''}</span>
                              <span className="text-[9px] font-medium text-muted">{task.category}</span>
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </>
              )}

              <div className="shrink-0 border-t border-line-soft bg-[#fbfaf7] p-3">
                <p className="eyebrow text-brand-600">Contexto clínico</p>
                <p className="mt-1 truncate text-[11px] font-semibold leading-snug text-ink" title={selectedAdmission?.diagnosis}>{selectedAdmission?.diagnosis ?? 'Paciente ambulatorio'}</p>
                <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] font-medium text-muted">
                  <span className="truncate">Dieta: <span className="text-ink-soft">{selectedAdmission?.diet ?? 'Libre'}</span></span>
                  <span className="truncate">Cama: <span className="text-ink-soft">{selectedBed ? `${selectedBed.area} ${selectedBed.code}` : '—'}</span></span>
                  <span className="col-span-2 truncate">Alergias: <span className={selectedPatient.allergies.length ? 'font-semibold text-coral-700' : 'text-ink-soft'}>{selectedPatient.allergies.length ? selectedPatient.allergies.join(', ') : 'Ninguna'}</span></span>
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      <Modal
        open={vitalOpen}
        onClose={() => setVitalOpen(false)}
        size="lg"
        icon={HeartPulse}
        eyebrow="Enfermería"
        title="Registrar signos vitales"
        description="El control se agrega a la hoja de enfermería y actualiza la tendencia del paciente."
        footer={
          <>
            <button className="btn-secondary" onClick={() => setVitalOpen(false)}>Cancelar</button>
            <button type="submit" form="vital-form" className="btn-primary"><CheckCircle2 className="h-4 w-4" /> Guardar control</button>
          </>
        }
      >
        <form id="vital-form" onSubmit={submitVital} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Paciente" required className="sm:col-span-2">
              <PatientSearchSelect
                patients={state.patients}
                value={vitalDraft.patientId}
                onChange={(patientId) => setVitalDraft({ ...vitalDraft, patientId })}
                required
                placeholder="Seleccione un paciente…"
              />
            </FormField>
            <FormField label="Presión arterial (mmHg)" required>
              <input required value={vitalDraft.pa} onChange={(e) => setVitalDraft({ ...vitalDraft, pa: e.target.value })} className="field-input" placeholder="120/80" pattern="\d{2,3}/\d{2,3}" title="Formato: 120/80" />
            </FormField>
            <FormField label="Frecuencia cardíaca (lpm)" required>
              <input required type="number" min={30} max={220} value={vitalDraft.fc} onChange={(e) => setVitalDraft({ ...vitalDraft, fc: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Frecuencia respiratoria (rpm)" required>
              <input required type="number" min={8} max={60} value={vitalDraft.fr} onChange={(e) => setVitalDraft({ ...vitalDraft, fr: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Temperatura (°C)" required>
              <input required type="number" step="0.1" min={34} max={43} value={vitalDraft.temp} onChange={(e) => setVitalDraft({ ...vitalDraft, temp: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Saturación de oxígeno (%)" required>
              <input required type="number" min={50} max={100} value={vitalDraft.spo2} onChange={(e) => setVitalDraft({ ...vitalDraft, spo2: e.target.value })} className="field-input" />
            </FormField>
            <FormField label="Dolor (escala EVA 0–10)" required>
              <select value={vitalDraft.pain} onChange={(e) => setVitalDraft({ ...vitalDraft, pain: e.target.value })} className="field-select">
                {Array.from({ length: 11 }, (_, i) => <option key={i} value={i}>{i} · {i === 0 ? 'Sin dolor' : i <= 3 ? 'Leve' : i <= 6 ? 'Moderado' : 'Severo'}</option>)}
              </select>
            </FormField>
            <FormField label="Registrado por" required className="sm:col-span-2">
              <select value={vitalDraft.by} onChange={(e) => setVitalDraft({ ...vitalDraft, by: e.target.value })} className="field-select">
                {NURSES.map((nurse) => <option key={nurse} value={nurse}>{nurse}</option>)}
              </select>
            </FormField>
          </div>
          <FormExtra open={vitalMore} onToggle={() => setVitalMore((prev) => !prev)} label="Más datos (opcional)" hint="glucosa capilar y peso">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Glucosa capilar (mg/dL)">
                <input type="number" min={30} max={600} value={vitalDraft.glucose} onChange={(e) => setVitalDraft({ ...vitalDraft, glucose: e.target.value })} className="field-input" placeholder="Ej. 110" />
              </FormField>
              <FormField label="Peso (kg)">
                <input type="number" step="0.1" min={1} max={300} value={vitalDraft.weight} onChange={(e) => setVitalDraft({ ...vitalDraft, weight: e.target.value })} className="field-input" placeholder="Ej. 70.5" />
              </FormField>
            </div>
          </FormExtra>
        </form>
      </Modal>

      <Modal
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        size="lg"
        icon={ClipboardList}
        eyebrow="Enfermería"
        title="Nueva nota de enfermería"
        description="Registre la evolución, el procedimiento o la observación del turno."
        footer={
          <>
            <button className="btn-secondary" onClick={() => setNoteOpen(false)}>Cancelar</button>
            <button type="submit" form="nursing-note-form" className="btn-primary"><CheckCircle2 className="h-4 w-4" /> Guardar nota</button>
          </>
        }
      >
        <form id="nursing-note-form" onSubmit={submitNote} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Paciente" required className="sm:col-span-2">
              <PatientSearchSelect
                patients={state.patients}
                value={noteDraft.patientId}
                onChange={(patientId) => setNoteDraft({ ...noteDraft, patientId })}
                required
                placeholder="Seleccione un paciente…"
              />
            </FormField>
            <FormField label="Turno" required>
              <select value={noteDraft.shift} onChange={(e) => setNoteDraft({ ...noteDraft, shift: e.target.value as Shift })} className="field-select">
                {(['Mañana', 'Tarde', 'Noche'] as Shift[]).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Categoría" required>
              <select value={noteDraft.category} onChange={(e) => setNoteDraft({ ...noteDraft, category: e.target.value as NoteCategory })} className="field-select">
                {(['Evolución', 'Procedimiento', 'Observación', 'Educación'] as NoteCategory[]).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Enfermera(o) responsable" required className="sm:col-span-2">
              <select value={noteDraft.nurse} onChange={(e) => setNoteDraft({ ...noteDraft, nurse: e.target.value })} className="field-select">
                {NURSES.map((nurse) => <option key={nurse} value={nurse}>{nurse}</option>)}
              </select>
            </FormField>
            <FormField label="Nota de enfermería" required className="sm:col-span-2">
              <textarea required rows={5} value={noteDraft.note} onChange={(e) => setNoteDraft({ ...noteDraft, note: e.target.value })} className="field-textarea" placeholder="Describa estado general, cuidados realizados, respuesta del paciente y observaciones relevantes…" />
            </FormField>
          </div>
          <div className="flex items-start gap-2.5 rounded-2xl bg-brand-50/70 px-4 py-3 text-[11.5px] leading-relaxed text-brand-900/80">
            <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            La nota queda disponible en la hoja de enfermería, en la historia clínica y en la línea de tiempo del paciente.
          </div>
        </form>
      </Modal>
    </ModulePage>
  )
}
