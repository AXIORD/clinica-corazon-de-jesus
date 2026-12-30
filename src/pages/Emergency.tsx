import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity, ArrowRight, BedDouble, CheckCircle2, Clock, DoorOpen, FileHeart, Plus, Search, Siren, Stethoscope,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import { PatientSearchSelect } from '../components/SearchSelect'
import { PatientInline } from '../components/PatientInline'
import { Drawer, EmptyState, FormExtra, FormField, InfoRow, Modal, Pill, SearchField } from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { serviceErrorMessage, useServiceQuery } from '../services/hooks'
import {
  getServices, type EmergencyCase, type EmergencyNoteKind, type EmergencyStatus, type EmergencyVitals,
  type TriageLevel, type TriageLevelInfo,
} from '../services'
import {
  EMERGENCY_STATUSES, FALLBACK_TRIAGE_LEVELS, TRIAGE_NAMES, TRIAGE_ROMAN, emergencyStatusMeta, formatElapsed,
  isActiveEmergency, minutesSince, triageCard,
} from '../lib/triage'
import { ageLabel, cn, dateKey, formatDateTime, formatTime } from '../lib/utils'
import type { Tone } from '../lib/tone'

const TRIAGE_TEXT: Record<TriageLevel, string> = {
  1: 'text-red-700', 2: 'text-coral-700', 3: 'text-amber-700', 4: 'text-emerald-700', 5: 'text-sky-700',
}

const NOTE_TONE: Record<EmergencyNoteKind, Tone> = {
  Apertura: 'neutral', 'Evolución': 'brand', Procedimiento: 'violet', Indicación: 'amber', 'Cambio de estado': 'blue', Cierre: 'green',
}

const QUICK_NOTE_KINDS: EmergencyNoteKind[] = ['Evolución', 'Procedimiento', 'Indicación']

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const STATUS_ORDER: Record<EmergencyStatus, number> = { en_espera: 0, en_atencion: 1, observacion: 2, hospitalizado: 3, alta: 4 }

const sortCases = (a: EmergencyCase, b: EmergencyCase) => {
  const aActive = isActiveEmergency(a.status) ? 0 : 1
  const bActive = isActiveEmergency(b.status) ? 0 : 1
  if (aActive !== bActive) return aActive - bActive
  if (a.triageLevel !== b.triageLevel) return a.triageLevel - b.triageLevel
  if (a.status !== b.status) return STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
  return new Date(a.arrivedAt).getTime() - new Date(b.arrivedAt).getTime()
}

type StatusFilter = 'activos' | 'todos' | EmergencyStatus

interface ArrivalForm {
  patientId: string
  reason: string
  triageLevel: TriageLevel | 0
  pa: string
  fc: string
  fr: string
  temp: string
  spo2: string
  pain: string
  doctorId: string
  room: string
  glucose: string
}

const emptyArrival: ArrivalForm = {
  patientId: '', reason: '', triageLevel: 0, pa: '', fc: '80', fr: '18', temp: '36.5', spo2: '98', pain: '2',
  doctorId: '', room: '', glucose: '',
}

type ArrivalErrors = Partial<Record<keyof ArrivalForm, string>>

const validateArrival = (form: ArrivalForm): ArrivalErrors => {
  const errors: ArrivalErrors = {}
  if (!form.patientId) errors.patientId = 'Seleccione el paciente.'
  if (!form.reason.trim()) errors.reason = 'Indique el motivo de consulta.'
  if (!form.triageLevel) errors.triageLevel = 'Seleccione el nivel de triaje.'
  if (!/^\d{2,3}\/\d{2,3}$/.test(form.pa.trim())) errors.pa = 'Use el formato 120/80.'
  const fc = Number(form.fc)
  if (!Number.isFinite(fc) || fc < 20 || fc > 250) errors.fc = 'Entre 20 y 250 lpm.'
  const fr = Number(form.fr)
  if (!Number.isFinite(fr) || fr < 5 || fr > 60) errors.fr = 'Entre 5 y 60 rpm.'
  const temp = Number(form.temp)
  if (!Number.isFinite(temp) || temp < 30 || temp > 45) errors.temp = 'Entre 30 y 45 °C.'
  const spo2 = Number(form.spo2)
  if (!Number.isFinite(spo2) || spo2 < 50 || spo2 > 100) errors.spo2 = 'Entre 50 y 100%.'
  const pain = Number(form.pain)
  if (!Number.isFinite(pain) || pain < 0 || pain > 10) errors.pain = 'EVA de 0 a 10.'
  if (form.glucose.trim()) {
    const glucose = Number(form.glucose)
    if (!Number.isFinite(glucose) || glucose <= 0) errors.glucose = 'Valor inválido.'
  }
  return errors
}

export function Emergency() {
  const { state } = useClinic()
  const navigate = useNavigate()
  const { data: cases, error: casesError, reload } = useServiceQuery((svc) => svc.emergency.listCases(), [] as EmergencyCase[])
  const { data: levels } = useServiceQuery((svc) => svc.emergency.getTriageLevels(), FALLBACK_TRIAGE_LEVELS as TriageLevelInfo[])
  const levelInfo = (level: TriageLevel) => levels.find((item) => item.level === level) ?? FALLBACK_TRIAGE_LEVELS[level - 1]

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('activos')
  const [levelFilter, setLevelFilter] = useState<'todos' | TriageLevel>('todos')
  const [query, setQuery] = useState('')
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null)
  const [arrivalOpen, setArrivalOpen] = useState(false)

  const todayKey = dateKey()
  const patientById = useMemo(() => new Map(state.patients.map((p) => [p.id, p])), [state.patients])
  const doctorById = useMemo(() => new Map(state.doctors.map((d) => [d.id, d])), [state.doctors])

  const todayCases = useMemo(() => cases.filter((item) => dateKey(item.arrivedAt) === todayKey), [cases, todayKey])
  const activeCases = todayCases.filter((item) => isActiveEmergency(item.status))
  const waiting = todayCases.filter((item) => item.status === 'en_espera')
  const attending = todayCases.filter((item) => item.status === 'en_atencion')
  const observing = todayCases.filter((item) => item.status === 'observacion')
  const closed = todayCases.filter((item) => item.status === 'hospitalizado' || item.status === 'alta')
  const criticalActive = activeCases.filter((item) => item.triageLevel <= 2).length

  const rows = useMemo(() => {
    const q = normalize(query.trim())
    return todayCases
      .filter((item) => {
        if (statusFilter === 'todos') return true
        if (statusFilter === 'activos') return isActiveEmergency(item.status)
        return item.status === statusFilter
      })
      .filter((item) => levelFilter === 'todos' || item.triageLevel === levelFilter)
      .filter((item) => {
        if (!q) return true
        const patient = patientById.get(item.patientId)
        const doctor = item.doctorId ? doctorById.get(item.doctorId) : undefined
        return normalize(`${item.code} ${item.reason} ${item.room ?? ''} ${patient?.name ?? ''} ${patient?.dni ?? ''} ${patient?.historyNumber ?? ''} ${doctor?.name ?? ''}`).includes(q)
      })
      .sort(sortCases)
  }, [todayCases, statusFilter, levelFilter, query, patientById, doctorById])

  const pager = usePagination(rows, 10, `${statusFilter}|${levelFilter}|${query}`)
  const selectedCase = selectedCaseId ? cases.find((item) => item.id === selectedCaseId) ?? null : null

  const openArrival = () => setArrivalOpen(true)

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('activos')
    setLevelFilter('todos')
  }

  return (
    <ModulePage>
      <ModuleHeader
        title="Emergencia y triaje"
        description="Llegadas, clasificación por prioridad y evolución de la atención."
        actions={
          <button className="btn-primary" onClick={openArrival}><Plus className="h-4 w-4" /> Registrar llegada</button>
        }
      />

      <KpiStrip
        items={[
          { icon: Siren, tone: 'brand', label: 'Atenciones de hoy', value: todayCases.length, hint: `${activeCases.length} activas` },
          { icon: Clock, tone: 'amber', label: 'En espera', value: waiting.length, hint: `${criticalActive} nivel I–II activos`, onClick: () => setStatusFilter('en_espera'), active: statusFilter === 'en_espera' },
          { icon: Stethoscope, tone: 'blue', label: 'En atención', value: attending.length, onClick: () => setStatusFilter('en_atencion'), active: statusFilter === 'en_atencion' },
          { icon: Activity, tone: 'violet', label: 'En observación', value: observing.length, onClick: () => setStatusFilter('observacion'), active: statusFilter === 'observacion' },
          { icon: CheckCircle2, tone: 'green', label: 'Resueltos hoy', value: closed.length, hint: `${todayCases.filter((c) => c.status === 'hospitalizado').length} hosp. · ${todayCases.filter((c) => c.status === 'alta').length} altas` },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <p className="hidden text-[11px] font-medium text-muted xl:block">
            Meta:{' '}
            {levels.map((item, index) => (
              <span key={item.level}>
                {index > 0 && <span className="mx-1.5 text-line">·</span>}
                <span className={cn('font-semibold', TRIAGE_TEXT[item.level])}>{TRIAGE_ROMAN[item.level]} {TRIAGE_NAMES[item.level]}</span>{' '}
                {item.targetMinutes === 0 ? '0′' : `${item.targetMinutes}′`}
              </span>
            ))}
          </p>
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
            <SearchField value={query} onChange={setQuery} placeholder="Buscar paciente o motivo…" className="w-full sm:w-52" inputClassName="!h-9 !text-[12px]" />
            <select
              value={levelFilter === 'todos' ? 'todos' : String(levelFilter)}
              onChange={(e) => setLevelFilter(e.target.value === 'todos' ? 'todos' : (Number(e.target.value) as TriageLevel))}
              className="field-select !h-9 w-full sm:w-[160px] !text-[12px]"
              aria-label="Filtrar por nivel de triaje"
            >
              <option value="todos">Todos los niveles</option>
              {levels.map((item) => (
                <option key={item.level} value={item.level}>{TRIAGE_ROMAN[item.level]} · {item.name}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="field-select !h-9 w-full sm:w-[170px] !text-[12px]"
              aria-label="Filtrar por estado"
            >
              <option value="activos">Cola activa</option>
              <option value="todos">Todos los estados</option>
              {EMERGENCY_STATUSES.map((status) => (
                <option key={status} value={status}>{emergencyStatusMeta[status].label}</option>
              ))}
            </select>
          </div>
        </div>

        {casesError && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-coral-100 bg-coral-50 px-4 py-2 text-[12px] font-semibold text-coral-700">
            <span>{casesError}</span>
            <button className="btn-secondary btn-sm" onClick={reload}>Reintentar</button>
          </div>
        )}

        <TableScroll>
          {rows.length === 0 ? (
            <EmptyState
              icon={Search}
              title={todayCases.length === 0 ? 'Aún no hay atenciones de emergencia' : 'Sin atenciones que coincidan'}
              description={todayCases.length === 0 ? 'Registre la llegada de un paciente para iniciar la clasificación de triaje.' : 'Ajuste el buscador, el nivel de triaje o el estado para ver otros casos.'}
              action={todayCases.length === 0
                ? <button className="btn-primary" onClick={openArrival}><Plus className="h-4 w-4" /> Registrar llegada</button>
                : <button className="btn-secondary" onClick={clearFilters}>Limpiar filtros</button>}
            />
          ) : (
            <table className="table-base table-compact table-dense w-full table-fixed min-w-[760px] lg:min-w-0">
              <thead>
                <tr>
                  <th className="w-[12%]">Prioridad</th>
                  <th className="w-[22%]">Paciente</th>
                  <th className="w-[27%]">Motivo y llegada</th>
                  <th className="w-[19%]">Signos vitales</th>
                  <th className="w-[14%]">Estado</th>
                  <th className="w-[6%] text-right">Acción</th>
                </tr>
              </thead>
              <tbody>
                {pager.items.map((item) => {
                  const patient = patientById.get(item.patientId)
                  const doctor = item.doctorId ? doctorById.get(item.doctorId) : undefined
                  const info = levelInfo(item.triageLevel)
                  const statusMeta = emergencyStatusMeta[item.status]
                  const active = isActiveEmergency(item.status)
                  const elapsed = minutesSince(item.arrivedAt)
                  const exceeded = active && item.status === 'en_espera' && elapsed > info.targetMinutes
                  return (
                    <tr key={item.id} className="cursor-pointer" onClick={() => setSelectedCaseId(item.id)}>
                      <td className="overflow-hidden">
                        <div className="flex items-center gap-2.5">
                          <span className={cn('w-[30px] shrink-0 text-center font-display text-[21px] font-bold leading-none tracking-[-0.03em]', TRIAGE_TEXT[item.triageLevel])}>
                            {TRIAGE_ROMAN[item.triageLevel]}
                          </span>
                          <div className="min-w-0">
                            <p className={cn('whitespace-nowrap text-[11.5px] font-extrabold leading-tight', TRIAGE_TEXT[item.triageLevel])}>
                              {TRIAGE_NAMES[item.triageLevel]}
                            </p>
                            <p className="mt-0.5 whitespace-nowrap text-[10px] font-semibold leading-tight text-muted">
                              {info.targetMinutes === 0 ? 'Inmediata' : `Meta ${info.targetMinutes} min`}
                              {exceeded && <span className="text-coral-700"> · vencida</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="overflow-hidden">
                        {patient ? (
                          <PatientInline
                            patient={patient}
                            size="sm"
                            className="max-w-full"
                            subtitle={`${patient.historyNumber} · ${ageLabel(patient.birthDate)} · ${patient.insurer}`}
                          />
                        ) : (
                          <span className="text-[12px] font-semibold text-muted">Paciente no disponible</span>
                        )}
                      </td>
                      <td className="overflow-hidden">
                        <p className="truncate text-[12px] font-semibold text-ink" title={item.reason}>{item.reason}</p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">
                          {item.code} · Llegó {formatTime(item.arrivedAt)} · {active ? formatElapsed(elapsed) : `Cerrado ${formatTime(item.closedAt ?? item.updatedAt)}`}
                        </p>
                      </td>
                      <td className="overflow-hidden">
                        <p className="truncate text-[11.5px] font-semibold text-ink-soft">PA {item.vitals.pa} · FC {item.vitals.fc} lpm</p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">
                          SpO₂ {item.vitals.spo2}% · T° {item.vitals.temp}° · FR {item.vitals.fr}
                        </p>
                      </td>
                      <td className="overflow-hidden">
                        <div className="flex flex-col items-start gap-1">
                          <Pill tone={statusMeta.tone}>{statusMeta.label}</Pill>
                          <p className="w-full truncate text-[10.5px] font-medium leading-tight text-muted">
                            {item.room ?? doctor?.name ?? 'Sin asignar'}
                          </p>
                        </div>
                      </td>
                      <td className="overflow-hidden">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={(event) => { event.stopPropagation(); setSelectedCaseId(item.id) }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800"
                            aria-label={`Abrir atención de ${patient?.name ?? item.code}`}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </TableScroll>

        {rows.length > 0 && (
          <Pagination
            page={pager.page}
            totalPages={pager.totalPages}
            total={pager.total}
            from={pager.from}
            to={pager.to}
            onPageChange={pager.setPage}
            label="atenciones"
          />
        )}
      </ModuleWorkspace>

      <ArrivalModal
        open={arrivalOpen}
        onClose={() => setArrivalOpen(false)}
        levels={levels}
        activePatientIds={new Set(activeCases.map((item) => item.patientId))}
        onCreated={(created) => {
          setArrivalOpen(false)
          setSelectedCaseId(created.id)
        }}
      />

      {selectedCase && (
        <EmergencyDrawer
          item={selectedCase}
          level={levelInfo(selectedCase.triageLevel)}
          onClose={() => setSelectedCaseId(null)}
          onOpenHistory={() => navigate(`/historias/${selectedCase.patientId}`)}
          onHospitalized={({ patientId }) => {
            setSelectedCaseId(null)
            navigate(`/hospitalizacion?nuevo=1&pacienteId=${encodeURIComponent(patientId)}`)
          }}
        />
      )}
    </ModulePage>
  )
}

/* -------------------------------------------------------------------------- */
/*                             Modal de registro                              */
/* -------------------------------------------------------------------------- */

function ArrivalModal({ open, onClose, levels, activePatientIds, onCreated }: {
  open: boolean
  onClose: () => void
  levels: TriageLevelInfo[]
  activePatientIds: Set<string>
  onCreated: (item: EmergencyCase) => void
}) {
  const { state, pushToast } = useClinic()
  const [form, setForm] = useState<ArrivalForm>(emptyArrival)
  const [attempted, setAttempted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [showMore, setShowMore] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(emptyArrival)
    setAttempted(false)
    setSubmitting(false)
    setFormError(null)
    setShowMore(false)
  }, [open])

  const errors = validateArrival(form)
  const visibleError = (key: keyof ArrivalForm) => (attempted ? errors[key] : undefined)
  const availablePatients = state.patients.filter((patient) => !activePatientIds.has(patient.id))
  const selectedLevel = form.triageLevel ? levels.find((item) => item.level === form.triageLevel) : undefined
  const set = <K extends keyof ArrivalForm>(key: K, value: ArrivalForm[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    setFormError(null)
    if (Object.keys(errors).length > 0 || !form.triageLevel) return
    setSubmitting(true)
    try {
      const vitals: EmergencyVitals = {
        pa: form.pa.trim(),
        fc: Number(form.fc),
        fr: Number(form.fr),
        temp: Number(form.temp),
        spo2: Number(form.spo2),
        pain: Number(form.pain),
        glucose: form.glucose.trim() ? Number(form.glucose) : undefined,
      }
      const created = await getServices().emergency.registerArrival({
        patientId: form.patientId,
        reason: form.reason.trim(),
        triageLevel: form.triageLevel,
        vitals,
        doctorId: form.doctorId || undefined,
        room: form.room.trim() || undefined,
      })
      const patient = state.patients.find((p) => p.id === form.patientId)
      pushToast({
        title: 'Llegada registrada en emergencia',
        description: `${patient?.name ?? 'Paciente'} · ${created.code} · Nivel ${TRIAGE_ROMAN[created.triageLevel]} ${TRIAGE_NAMES[created.triageLevel]}`,
        variant: 'success',
      })
      onCreated(created)
    } catch (reason) {
      setFormError(serviceErrorMessage(reason))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      icon={Siren}
      eyebrow="Emergencia y triaje"
      title="Registrar llegada de paciente"
      description="Clasifique al paciente según prioridad clínica y registre sus signos vitales iniciales."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="arrival-form" className="btn-primary" disabled={submitting}>
            <CheckCircle2 className="h-4 w-4" /> {submitting ? 'Registrando…' : 'Registrar llegada'}
          </button>
        </>
      }
    >
      <form id="arrival-form" onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Paciente" required error={visibleError('patientId')}>
            <PatientSearchSelect
              patients={availablePatients}
              value={form.patientId}
              onChange={(patientId) => set('patientId', patientId)}
              placeholder="Busque y seleccione el paciente…"
              invalid={attempted && !!errors.patientId}
            />
          </FormField>
          <FormField label="Motivo de consulta" required error={visibleError('reason')}>
            <input
              value={form.reason}
              onChange={(e) => set('reason', e.target.value)}
              className="field-input"
              placeholder="Ej. Dolor torácico de 40 minutos"
              aria-invalid={attempted && !!errors.reason}
            />
          </FormField>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="field-label !mb-0">Nivel de triaje <span className="text-coral-500">*</span></span>
            <span className="text-[10.5px] font-medium text-muted">Tiempo objetivo según prioridad clínica</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {levels.map((item) => {
              const active = form.triageLevel === item.level
              return (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => set('triageLevel', item.level)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-xl border px-2.5 py-2 text-left transition-colors duration-150',
                    active
                      ? 'border-brand-800 bg-brand-900 text-white shadow-[0_8px_18px_-12px_rgba(12,55,53,0.8)]'
                      : 'border-line bg-white hover:border-brand-200 hover:bg-brand-50/50',
                  )}
                >
                  <span className="flex items-baseline gap-1.5">
                    <span className={cn('font-display text-[19px] font-bold leading-none', active ? 'text-white' : TRIAGE_TEXT[item.level])}>
                      {TRIAGE_ROMAN[item.level]}
                    </span>
                    <span className={cn('text-[11.5px] font-extrabold leading-tight', active ? 'text-white' : 'text-ink')}>{item.name}</span>
                  </span>
                  <span className={cn('mt-1 block whitespace-nowrap text-[10px] font-semibold leading-tight', active ? 'text-brand-100/80' : 'text-muted')}>
                    {item.targetMinutes === 0 ? 'Atención inmediata' : `Meta ${item.targetMinutes} min`}
                  </span>
                </button>
              )
            })}
          </div>
          {attempted && errors.triageLevel ? (
            <p role="alert" className="mt-1 text-[11px] font-semibold text-coral-700">{errors.triageLevel}</p>
          ) : selectedLevel ? (
            <p className={cn('mt-2 rounded-xl border px-3 py-2 text-[11px] leading-snug text-ink-soft', triageCard[selectedLevel.level])}>
              <span className={cn('font-extrabold', TRIAGE_TEXT[selectedLevel.level])}>{selectedLevel.summary}:</span> {selectedLevel.criteria}
            </p>
          ) : null}
        </div>

        <div>
          <p className="field-label">Signos vitales al ingreso</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
            <FormField label="PA (mmHg)" required error={visibleError('pa')} className="col-span-1">
              <input value={form.pa} onChange={(e) => set('pa', e.target.value)} className="field-input" placeholder="120/80" inputMode="numeric" aria-invalid={attempted && !!errors.pa} />
            </FormField>
            <FormField label="FC (lpm)" required error={visibleError('fc')}>
              <input value={form.fc} onChange={(e) => set('fc', e.target.value)} className="field-input" type="number" min={20} max={250} aria-invalid={attempted && !!errors.fc} />
            </FormField>
            <FormField label="FR (rpm)" required error={visibleError('fr')}>
              <input value={form.fr} onChange={(e) => set('fr', e.target.value)} className="field-input" type="number" min={5} max={60} aria-invalid={attempted && !!errors.fr} />
            </FormField>
            <FormField label="T° (°C)" required error={visibleError('temp')}>
              <input value={form.temp} onChange={(e) => set('temp', e.target.value)} className="field-input" type="number" step="0.1" min={30} max={45} aria-invalid={attempted && !!errors.temp} />
            </FormField>
            <FormField label="SpO₂ (%)" required error={visibleError('spo2')}>
              <input value={form.spo2} onChange={(e) => set('spo2', e.target.value)} className="field-input" type="number" min={50} max={100} aria-invalid={attempted && !!errors.spo2} />
            </FormField>
            <FormField label="Dolor (EVA)" required error={visibleError('pain')}>
              <input value={form.pain} onChange={(e) => set('pain', e.target.value)} className="field-input" type="number" min={0} max={10} aria-invalid={attempted && !!errors.pain} />
            </FormField>
          </div>
        </div>

        <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más opciones (opcional)" hint="médico, box y glucosa">
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField label="Médico responsable">
              <select value={form.doctorId} onChange={(e) => set('doctorId', e.target.value)} className="field-select">
                <option value="">Por asignar</option>
                {state.doctors.slice(0, 6).map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>{doctor.name} · {doctor.specialty}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Box o ambiente">
              <input value={form.room} onChange={(e) => set('room', e.target.value)} className="field-input" placeholder="Ej. Box 3 · Emergencia" />
            </FormField>
            <FormField label="Glucosa (mg/dL)" error={visibleError('glucose')}>
              <input value={form.glucose} onChange={(e) => set('glucose', e.target.value)} className="field-input" type="number" min={1} placeholder="Opcional" aria-invalid={attempted && !!errors.glucose} />
            </FormField>
          </div>
        </FormExtra>

        {formError && (
          <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{formError}</p>
        )}
      </form>
    </Modal>
  )
}

/* -------------------------------------------------------------------------- */
/*                             Drawer de detalle                              */
/* -------------------------------------------------------------------------- */

function EmergencyDrawer({ item, level, onClose, onOpenHistory, onHospitalized }: {
  item: EmergencyCase
  level: TriageLevelInfo
  onClose: () => void
  onOpenHistory: () => void
  onHospitalized: (payload: { patientId: string }) => void
}) {
  const { state, pushToast } = useClinic()
  const [noteKind, setNoteKind] = useState<EmergencyNoteKind>('Evolución')
  const [noteText, setNoteText] = useState('')
  const [noteError, setNoteError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [flowError, setFlowError] = useState<string | null>(null)
  const [closingModal, setClosingModal] = useState<'hospitalizado' | 'alta' | null>(null)
  const [closingNote, setClosingNote] = useState('')
  const [closingError, setClosingError] = useState<string | null>(null)
  const [closingBusy, setClosingBusy] = useState(false)

  const patient = state.patients.find((p) => p.id === item.patientId)
  const doctor = item.doctorId ? state.doctors.find((d) => d.id === item.doctorId) : undefined
  const statusMeta = emergencyStatusMeta[item.status]
  const active = isActiveEmergency(item.status)
  const elapsed = minutesSince(item.arrivedAt)
  const exceeded = active && elapsed > level.targetMinutes
  const sortedNotes = [...item.notes].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const changeStatus = async (status: EmergencyStatus) => {
    setFlowError(null)
    setBusy(status)
    try {
      await getServices().emergency.updateStatus({ caseId: item.id, status })
      pushToast({
        title: 'Estado actualizado',
        description: `${patient?.name ?? 'Paciente'} · ${emergencyStatusMeta[status].label}`,
        variant: 'success',
      })
    } catch (reason) {
      const message = serviceErrorMessage(reason)
      setFlowError(message)
      pushToast({ title: 'No se pudo cambiar el estado', description: message, variant: 'error' })
    } finally {
      setBusy(null)
    }
  }

  const submitNote = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!noteText.trim()) {
      setNoteError('Escriba el contenido de la nota.')
      return
    }
    setNoteError(null)
    setBusy('note')
    try {
      await getServices().emergency.addNote({ caseId: item.id, kind: noteKind, text: noteText })
      setNoteText('')
      pushToast({ title: 'Nota registrada', description: `${noteKind} · ${patient?.name ?? item.code}`, variant: 'success' })
    } catch (reason) {
      setNoteError(serviceErrorMessage(reason))
    } finally {
      setBusy(null)
    }
  }

  const openClosing = (type: 'hospitalizado' | 'alta') => {
    setClosingNote('')
    setClosingError(null)
    setClosingModal(type)
  }

  const confirmClosing = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!closingModal) return
    setClosingBusy(true)
    setClosingError(null)
    try {
      await getServices().emergency.updateStatus({ caseId: item.id, status: closingModal, note: closingNote.trim() || undefined })
      const patientId = item.patientId
      const patientLabel = patient?.name ?? 'Paciente'
      setClosingModal(null)
      if (closingModal === 'hospitalizado') {
        pushToast({
          title: 'Traslado a hospitalización',
          description: `${patientLabel} · Complete el ingreso en el formulario.`,
          variant: 'success',
        })
        onHospitalized({ patientId })
      } else {
        pushToast({ title: 'Alta de emergencia registrada', description: `${patientLabel} · ${item.code}`, variant: 'success' })
      }
    } catch (reason) {
      setClosingError(serviceErrorMessage(reason))
    } finally {
      setClosingBusy(false)
    }
  }

  const footerNext = item.status === 'en_espera'
    ? { label: 'Iniciar atención', icon: Stethoscope, run: () => void changeStatus('en_atencion') }
    : item.status === 'en_atencion'
      ? { label: 'Enviar a observación', icon: Activity, run: () => void changeStatus('observacion') }
      : item.status === 'observacion'
        ? { label: 'Pasar a hospitalización', icon: BedDouble, run: () => openClosing('hospitalizado') }
        : null

  return (
    <>
      <Drawer
        open
        onClose={onClose}
        size="xl"
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow text-brand-600">Atención {item.code}</span>
            <Pill tone={statusMeta.tone}>{statusMeta.label}</Pill>
          </div>
        }
        title={patient?.name ?? 'Paciente'}
        subtitle={patient ? `${ageLabel(patient.birthDate)} · ${patient.sex} · DNI ${patient.dni} · ${patient.historyNumber} · ${patient.insurer}` : undefined}
        footer={
          <>
            <button className="btn-secondary" onClick={onOpenHistory} disabled={!patient}><FileHeart className="h-4 w-4" /> Historia clínica</button>
            {footerNext && (
              <button className="btn-primary" onClick={footerNext.run} disabled={busy !== null}>
                <footerNext.icon className="h-4 w-4" /> {footerNext.label}
              </button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          <div className={cn('rounded-2xl border p-4', triageCard[item.triageLevel])}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={cn('font-display text-[38px] font-bold leading-none tracking-[-0.04em]', TRIAGE_TEXT[item.triageLevel])}>
                  {TRIAGE_ROMAN[item.triageLevel]}
                </span>
                <div>
                  <p className={cn('text-[15px] font-extrabold leading-tight', TRIAGE_TEXT[item.triageLevel])}>
                    Nivel {TRIAGE_ROMAN[item.triageLevel]} · {level.name}
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-semibold text-ink-soft">
                    {level.summary}{level.targetMinutes > 0 ? ` · Meta ${level.targetMinutes} min` : ''}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">{active ? 'Tiempo transcurrido' : 'Cerrado'}</p>
                <p className={cn('mt-0.5 font-display text-[18px] font-bold leading-none', exceeded ? 'text-coral-700' : 'text-ink')}>
                  {active ? formatElapsed(elapsed) : formatTime(item.closedAt ?? item.updatedAt)}
                </p>
                {exceeded && <p className="mt-1 text-[10px] font-semibold text-coral-700">Meta excedida</p>}
              </div>
            </div>
            <p className="mt-3 border-t border-black/5 pt-2.5 text-[11.5px] leading-relaxed text-ink-soft">{level.criteria}</p>
          </div>

          <div className="rounded-2xl border border-line bg-[#fbfaf6] p-4">
            <p className="eyebrow">Motivo de consulta</p>
            <p className="mt-1.5 text-[13px] font-semibold leading-snug text-ink">{item.reason}</p>
            {patient && (patient.allergies.length > 0 || patient.antecedents.length > 0) && (
              <p className="mt-2 border-t border-line-soft pt-2 text-[11px] leading-relaxed text-muted">
                <span className="font-bold text-ink-soft">Alergias:</span> {patient.allergies.length > 0 ? patient.allergies.join(', ') : 'Ninguna registrada'}
                {patient.antecedents.length > 0 && (
                  <> · <span className="font-bold text-ink-soft">Antecedentes:</span> {patient.antecedents.slice(0, 2).map((a) => a.description).join('; ')}</>
                )}
              </p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-line p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="eyebrow">Signos vitales</p>
                <span className="text-[10.5px] font-semibold text-muted">{formatTime(item.arrivedAt)}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'PA', value: item.vitals.pa, unit: 'mmHg' },
                  { label: 'FC', value: item.vitals.fc, unit: 'lpm' },
                  { label: 'FR', value: item.vitals.fr, unit: 'rpm' },
                  { label: 'T°', value: item.vitals.temp, unit: '°C' },
                  { label: 'SpO₂', value: item.vitals.spo2, unit: '%' },
                  { label: 'EVA', value: item.vitals.pain, unit: '/10' },
                ].map((vital) => (
                  <div key={vital.label} className="rounded-xl bg-[#fbfaf6] px-3 py-2.5">
                    <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted">{vital.label}</p>
                    <p className="mt-1 text-[16px] font-extrabold leading-none text-ink">
                      {vital.value} <span className="text-[10px] font-semibold text-muted">{vital.unit}</span>
                    </p>
                  </div>
                ))}
              </div>
              {item.vitals.glucose !== undefined && (
                <p className="mt-2.5 text-[11px] font-semibold text-muted">Glucosa capilar: <span className="text-ink">{item.vitals.glucose} mg/dL</span></p>
              )}
            </div>

            <div className="rounded-2xl border border-line p-4">
              <p className="eyebrow mb-1.5">Datos de la atención</p>
              <div className="divide-y divide-line-soft">
                <InfoRow label="Llegada" value={formatDateTime(item.arrivedAt)} />
                <InfoRow label="Inicio de atención" value={item.startedAt ? formatDateTime(item.startedAt) : 'Pendiente'} />
                <InfoRow label="Observación" value={item.observationAt ? formatDateTime(item.observationAt) : '—'} />
                <InfoRow label="Cierre" value={item.closedAt ? formatDateTime(item.closedAt) : 'En curso'} />
                <InfoRow label="Ubicación" value={item.room ?? 'Por asignar'} />
                <InfoRow label="Médico" value={doctor?.name ?? 'Por asignar'} />
              </div>
            </div>
          </div>

          {active && (
            <div className="rounded-2xl border border-line p-4">
              <p className="eyebrow">Flujo de atención</p>
              <p className="mt-1 text-[11.5px] leading-snug text-muted">Actualice el estado del paciente. Cada cambio queda registrado en la bitácora de auditoría.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {item.status === 'en_espera' && (
                  <button className="btn-primary btn-sm" onClick={() => void changeStatus('en_atencion')} disabled={busy !== null}>
                    <Stethoscope className="h-3.5 w-3.5" /> {busy === 'en_atencion' ? 'Actualizando…' : 'Iniciar atención'}
                  </button>
                )}
                {(item.status === 'en_espera' || item.status === 'en_atencion') && (
                  <button className="btn-secondary btn-sm" onClick={() => void changeStatus('observacion')} disabled={busy !== null}>
                    <Activity className="h-3.5 w-3.5" /> {busy === 'observacion' ? 'Actualizando…' : 'Pasar a observación'}
                  </button>
                )}
                {(item.status === 'en_atencion' || item.status === 'observacion') && (
                  <>
                    <button className="btn-secondary btn-sm" onClick={() => openClosing('hospitalizado')} disabled={busy !== null}>
                      <BedDouble className="h-3.5 w-3.5" /> Pasar a hospitalización
                    </button>
                    <button className="btn-secondary btn-sm" onClick={() => openClosing('alta')} disabled={busy !== null}>
                      <DoorOpen className="h-3.5 w-3.5" /> Dar de alta
                    </button>
                  </>
                )}
              </div>
              {flowError && <p role="alert" className="mt-2 text-[11px] font-semibold text-coral-700">{flowError}</p>}
            </div>
          )}

          {active && (
            <form onSubmit={submitNote} className="rounded-2xl border border-line p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="eyebrow">Nota rápida</p>
                <select
                  value={noteKind}
                  onChange={(e) => setNoteKind(e.target.value as EmergencyNoteKind)}
                  className="field-select !h-8 !w-auto !pl-2.5 !pr-8 !text-[11px]"
                  aria-label="Tipo de nota"
                >
                  {QUICK_NOTE_KINDS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
                </select>
              </div>
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => { setNoteText(e.target.value); if (noteError) setNoteError(null) }}
                className="field-textarea mt-2 !py-2.5 !text-[12.5px]"
                placeholder="Evolución, procedimiento realizado o indicación…"
                aria-invalid={!!noteError}
              />
              {noteError && <p role="alert" className="mt-1 text-[11px] font-semibold text-coral-700">{noteError}</p>}
              <div className="mt-2 flex justify-end">
                <button type="submit" className="btn-primary btn-sm" disabled={busy !== null || !noteText.trim()}>
                  <Plus className="h-3.5 w-3.5" /> {busy === 'note' ? 'Guardando…' : 'Agregar nota'}
                </button>
              </div>
            </form>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[14px] font-extrabold text-ink">Notas y evolución</p>
              <span className="text-[11px] font-medium text-muted">{sortedNotes.length} {sortedNotes.length === 1 ? 'registro' : 'registros'}</span>
            </div>
            <div className="space-y-2.5">
              {sortedNotes.map((note) => (
                <div key={note.id} className="rounded-xl border border-line bg-[#fbfaf6] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Pill tone={NOTE_TONE[note.kind] ?? 'neutral'}>{note.kind}</Pill>
                    <span className="text-[10.5px] font-semibold text-muted">{formatDateTime(note.date)} · {note.author}</span>
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-ink-soft">{note.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Drawer>

      <Modal
        open={closingModal !== null}
        onClose={() => { if (!closingBusy) setClosingModal(null) }}
        size="md"
        icon={closingModal === 'hospitalizado' ? BedDouble : DoorOpen}
        eyebrow="Emergencia y triaje"
        title={closingModal === 'hospitalizado' ? 'Pasar a hospitalización' : 'Registrar alta de emergencia'}
        description={closingModal === 'hospitalizado'
          ? 'La atención de emergencia se cerrará como hospitalizada y se abrirá el formulario de ingreso con el paciente precargado.'
          : 'La atención de emergencia se cerrará como alta. El paciente quedará con su historia clínica disponible.'}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setClosingModal(null)} disabled={closingBusy}>Cancelar</button>
            <button type="submit" form="emergency-closing-form" className="btn-primary" disabled={closingBusy}>
              {closingModal === 'hospitalizado' ? <BedDouble className="h-4 w-4" /> : <DoorOpen className="h-4 w-4" />}
              {closingBusy ? 'Registrando…' : closingModal === 'hospitalizado' ? 'Continuar a hospitalización' : 'Registrar alta'}
            </button>
          </>
        }
      >
        <form id="emergency-closing-form" onSubmit={confirmClosing} className="space-y-3.5">
          <div className="rounded-xl border border-line bg-[#fbfaf6] px-3.5 py-3 text-[12px] font-semibold text-ink-soft">
            {patient?.name ?? 'Paciente'} · {item.code} · Nivel {TRIAGE_ROMAN[item.triageLevel]} {level.name}
          </div>
          <FormField
            label={closingModal === 'hospitalizado' ? 'Nota de traslado (opcional)' : 'Indicaciones o nota de cierre (opcional)'}
            hint={closingModal === 'hospitalizado' ? 'Se registrará como nota de cierre de la atención de emergencia.' : 'Se incluirá en la evolución del caso.'}
          >
            <textarea
              rows={3}
              value={closingNote}
              onChange={(e) => setClosingNote(e.target.value)}
              className="field-textarea"
              placeholder={closingModal === 'hospitalizado' ? 'Ej. Traslado solicitado por Cardiología para observación hospitalaria.' : 'Ej. Alta con indicaciones, control por consultorio en 48 horas.'}
            />
          </FormField>
          {closingError && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{closingError}</p>}
        </form>
      </Modal>
    </>
  )
}
