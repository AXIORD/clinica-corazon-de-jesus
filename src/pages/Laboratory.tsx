import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, Clock, FileText, FlaskConical, Microscope, Plus,
  Printer, Search, TestTube, UserRound,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { LabOrder, LabTest } from '../types'
import { dateKey, cn, formatDate, formatDateTime, formatTime, plural, relativeDay, shortName } from '../lib/utils'
import { labFlagMeta, labStatusMeta } from '../lib/status'
import { findCatalogTest, labCatalogGroups, labCatalog, sampleTypes } from '../data/labCatalog'
import {
  Avatar, Drawer, EmptyState, FormField, FormExtra, InfoRow, Modal, Pill, SearchField, Tabs, toneSoft,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { PatientInline } from '../components/PatientInline'
import { PatientSearchSelect } from '../components/SearchSelect'

type LabTab = 'tablero' | 'ordenes' | 'publicados'
type PriorityFilter = 'todas' | 'Urgente' | 'Rutinario'

const STATUS_FLOW: LabOrder['status'][] = ['solicitado', 'muestra', 'procesando', 'validando', 'publicado']

const quickActionLabel = (order: LabOrder) => {
  switch (order.status) {
    case 'solicitado': return 'Registrar muestra'
    case 'muestra': return 'Iniciar proceso'
    case 'procesando': return 'Ingresar resultados'
    case 'validando': return 'Revisar y validar'
    default: return 'Ver reporte'
  }
}

function NewLabOrderModal({ open, onClose, prefillPatientId }: { open: boolean; onClose: () => void; prefillPatientId?: string }) {
  const { state, createLabOrder } = useClinic()
  const [form, setForm] = useState({ patientId: '', doctorId: '', priority: 'Rutinario' as LabOrder['priority'], sampleType: 'Suero / Sangre total', observations: '' })
  const [selectedTests, setSelectedTests] = useState<string[]>([])
  const [testQuery, setTestQuery] = useState('')
  const [showMore, setShowMore] = useState(false)
  const hospitalizedIds = useMemo(
    () => new Set(state.admissions.filter((a) => a.status === 'hospitalizado').map((a) => a.patientId)),
    [state.admissions],
  )
  const filteredCatalogGroups = useMemo(() => {
    const q = testQuery.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (!q) return labCatalogGroups
    return labCatalogGroups.filter((group) => labCatalog.some((test) => test.group === group && test.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)))
  }, [testQuery])

  useEffect(() => {
    if (!open) return
    setForm({ patientId: prefillPatientId ?? '', doctorId: '', priority: 'Rutinario', sampleType: 'Suero / Sangre total', observations: '' })
    setSelectedTests([])
    setTestQuery('')
    setShowMore(false)
  }, [open, prefillPatientId])

  const toggleTest = (name: string) => setSelectedTests((prev) => (prev.includes(name) ? prev.filter((t) => t !== name) : [...prev, name]))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.patientId || !form.doctorId || selectedTests.length === 0) return
    createLabOrder({
      patientId: form.patientId, doctorId: form.doctorId, tests: selectedTests, priority: form.priority, sampleType: form.sampleType, observations: form.observations.trim() || undefined,
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      icon={FlaskConical}
      eyebrow="Laboratorio clínico"
      title="Nueva solicitud de exámenes"
      description="Seleccione los exámenes; la orden queda vinculada a la historia clínica del paciente."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="new-lab-form" className="btn-primary" disabled={selectedTests.length === 0 || !form.patientId || !form.doctorId}>
            <CheckCircle2 className="h-4 w-4" /> Crear solicitud {selectedTests.length > 0 ? `(${selectedTests.length})` : ''}
          </button>
        </>
      }
    >
      <form id="new-lab-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_180px]">
          <FormField label="Paciente" required>
            <PatientSearchSelect
              patients={state.patients}
              hospitalizedIds={hospitalizedIds}
              value={form.patientId}
              required
              placeholder="Seleccione un paciente…"
              onChange={(patientId) => {
                const admission = state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado')
                setForm({ ...form, patientId, doctorId: admission?.doctorId ?? form.doctorId })
              }}
            />
          </FormField>
          <FormField label="Médico solicitante" required>
            <select required value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })} className="field-select">
              <option value="">Seleccione un médico…</option>
              {state.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
            </select>
          </FormField>
          <FormField label="Prioridad" required>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as LabOrder['priority'] })} className="field-select">
              <option value="Rutinario">Rutinario</option>
              <option value="Urgente">Urgente</option>
            </select>
          </FormField>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="field-label !mb-0">Exámenes solicitados <span className="text-coral-500">*</span></span>
            <div className="flex items-center gap-2">
              {selectedTests.length > 0 && <button type="button" onClick={() => setSelectedTests([])} className="text-[11px] font-extrabold text-muted hover:text-coral-700">Limpiar selección</button>}
              <span className="text-[11px] font-semibold text-brand-700">{selectedTests.length} seleccionado{selectedTests.length === 1 ? '' : 's'}</span>
            </div>
          </div>
          <SearchField value={testQuery} onChange={setTestQuery} placeholder="Buscar examen (ej. hemograma, glucosa, orina)…" inputClassName="!h-9 !text-[12px]" />
          <div className="mt-2 rounded-2xl border border-line bg-[#fbfaf7] p-3">
            {filteredCatalogGroups.length === 0 && (
              <p className="py-3 text-center text-[11.5px] font-medium text-muted">Sin exámenes que coincidan con “{testQuery}”.</p>
            )}
            <div className="grid gap-x-5 gap-y-3 md:grid-cols-2">
              {filteredCatalogGroups.map((group) => (
                <div key={group}>
                  <p className="mb-1.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-muted">{group}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {labCatalog.filter((t) => t.group === group && (!testQuery.trim() || t.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(testQuery.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')))).map((test) => {
                      const active = selectedTests.includes(test.name)
                      return (
                        <button
                          key={test.name}
                          type="button"
                          onClick={() => toggleTest(test.name)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition',
                            active ? 'border-brand-700 bg-brand-900 text-white' : 'border-line bg-white text-ink-soft hover:border-brand-200 hover:bg-brand-50/60',
                          )}
                        >
                          <span className={cn('flex h-3 w-3 items-center justify-center rounded border', active ? 'border-white/50 bg-white/20' : 'border-[#c9c2b5]')}>
                            {active && <CheckCircle2 className="h-2.5 w-2.5" />}
                          </span>
                          {test.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más opciones (opcional)" hint="tipo de muestra y observaciones">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Tipo de muestra">
              <select value={form.sampleType} onChange={(e) => setForm({ ...form, sampleType: e.target.value })} className="field-select">
                {sampleTypes.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Observaciones clínicas" className="sm:col-span-2">
              <textarea rows={2} value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} className="field-textarea" placeholder="Ej. Paciente con sospecha de infección urinaria, en tratamiento antibiótico…" />
            </FormField>
          </div>
        </FormExtra>
      </form>
    </Modal>
  )
}

function LabResultsModal({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { state, saveLabResults, publishLabResults } = useClinic()
  const order = state.labOrders.find((o) => o.id === orderId)
  const [tests, setTests] = useState<LabTest[]>([])
  const [observations, setObservations] = useState('')

  useEffect(() => {
    if (!order) return
    setTests(order.tests.map((t) => {
      const cat = findCatalogTest(t.name)
      return {
        ...t,
        unit: t.unit || cat?.unit || '',
        reference: t.reference && t.reference !== 'Pendiente de procesamiento' ? t.reference : cat?.reference ?? 'Según valores de referencia del laboratorio',
        flag: t.flag === 'pendiente' ? 'normal' : t.flag,
      }
    }))
    setObservations(order.observations ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, order?.status])

  if (!order) return null
  const patient = state.patients.find((p) => p.id === order.patientId)
  const doctor = state.doctors.find((d) => d.id === order.doctorId)
  const readOnly = order.status === 'publicado'
  const canEdit = order.status === 'procesando' || order.status === 'validando'
  const status = labStatusMeta[order.status]

  const updateTest = (id: string, patch: Partial<LabTest>) => setTests((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault()
    saveLabResults(order.id, tests, observations.trim() || undefined)
    onClose()
  }

  const handleValidate = () => {
    publishLabResults(order.id, tests, observations.trim() || undefined)
    onClose()
  }

  return (
    <Modal
      open={!!orderId}
      onClose={onClose}
      size="xl"
      icon={FlaskConical}
      eyebrow={`${order.code} · ${patient?.name ?? 'Paciente'}`}
      title={readOnly ? 'Reporte de laboratorio' : order.status === 'validando' ? 'Revisión y validación de resultados' : 'Registro de resultados'}
      description={readOnly ? `Publicado el ${formatDateTime(order.publishedAt ?? order.date)} · Validado por ${order.validatedBy ?? 'Biólogo clínico'}` : order.status === 'validando' ? 'Verifique los valores antes de validar. Al publicar, el resultado queda disponible en la historia clínica.' : 'Ingrese los resultados obtenidos para cada examen. Luego la orden pasará a validación.'}
      footer={
        readOnly ? (
          <>
            <button className="btn-secondary" onClick={onClose}>Cerrar</button>
            <button className="btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Imprimir reporte</button>
          </>
        ) : order.status === 'validando' ? (
          <>
            <button className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn-secondary" onClick={() => { saveLabResults(order.id, tests, observations.trim() || undefined); onClose() }}>Guardar cambios</button>
            <button className="btn-primary" onClick={handleValidate}><CheckCircle2 className="h-4 w-4" /> Validar y publicar</button>
          </>
        ) : (
          <>
            <button className="btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" form="lab-results-form" className="btn-primary" disabled={!canEdit}><CheckCircle2 className="h-4 w-4" /> Guardar y enviar a validación</button>
          </>
        )
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-[#fbfaf7] px-4 py-3">
        <div className="flex items-center gap-3">
          {patient && <Avatar name={patient.name} tone={patient.avatarTone} size="sm" />}
          <div>
            <p className="text-[12.5px] font-extrabold text-ink">{patient?.name}</p>
            <p className="text-[10.5px] font-semibold text-muted">{patient?.historyNumber} · {doctor?.name} · {formatDateTime(order.date)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone={status.tone}>{status.label}</Pill>
          <Pill tone={order.priority === 'Urgente' ? 'coral' : 'neutral'}>{order.priority === 'Urgente' && <AlertTriangle className="h-3 w-3" />}{order.priority}</Pill>
          {order.publishedAt && <span className="text-[10.5px] font-semibold text-muted">{formatDate(order.publishedAt)}</span>}
        </div>
      </div>

      <form id="lab-results-form" onSubmit={handleSave} className="space-y-2.5">
        {tests.map((test) => {
          const flag = labFlagMeta[test.flag]
          return (
            <div key={test.id} className={cn('rounded-2xl border p-3.5', test.flag === 'crítico' ? 'border-red-200 bg-red-50/40' : 'border-line bg-white')}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-extrabold text-ink">{test.name}</p>
                  <p className="mt-0.5 text-[10.5px] font-semibold leading-relaxed text-muted">Referencia: {test.reference}</p>
                </div>
                {readOnly && (
                  <div className="flex items-center gap-2.5">
                    <span className={cn('text-[16px] font-extrabold', test.flag === 'crítico' ? 'text-red-700' : test.flag === 'alto' ? 'text-coral-600' : test.flag === 'bajo' ? 'text-amber-700' : 'text-ink')}>
                      {test.result} <span className="text-[10.5px] font-bold text-muted">{test.unit}</span>
                    </span>
                    <Pill tone={flag.tone}>{flag.label}</Pill>
                  </div>
                )}
              </div>
              {!readOnly && (
                <div className="mt-2.5 grid gap-2 sm:grid-cols-[1fr_120px_170px]">
                  <input required value={test.result} onChange={(e) => updateTest(test.id, { result: e.target.value })} className="field-input !h-9 !text-[12.5px]" placeholder="Resultado obtenido" aria-label={`Resultado de ${test.name}`} />
                  <input value={test.unit} onChange={(e) => updateTest(test.id, { unit: e.target.value })} className="field-input !h-9 !text-[12.5px]" placeholder="Unidad" aria-label={`Unidad de ${test.name}`} />
                  <select value={test.flag} onChange={(e) => updateTest(test.id, { flag: e.target.value as LabTest['flag'] })} className="field-select !h-9 !text-[12.5px]" aria-label={`Interpretación de ${test.name}`}>
                    <option value="normal">Normal</option>
                    <option value="alto">Alto</option>
                    <option value="bajo">Bajo</option>
                    <option value="crítico">Valor crítico</option>
                  </select>
                </div>
              )}
            </div>
          )
        })}
      </form>

      <div className="mt-4">
        <p className="field-label">Observaciones del laboratorio</p>
        {readOnly ? (
          <p className="rounded-2xl bg-[#fbfaf7] px-4 py-3 text-[12px] leading-relaxed text-ink-soft">{order.observations || 'Sin observaciones adicionales.'}</p>
        ) : (
          <textarea rows={2} value={observations} onChange={(e) => setObservations(e.target.value)} className="field-textarea" placeholder="Interpretación, notas técnicas o valores críticos comunicados…" />
        )}
      </div>

      {readOnly && (
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4 text-[11px] font-semibold text-muted">
          <div>
            <p className="font-extrabold text-ink">Clínica Corazón de Jesús S.A.C.</p>
            <p>Av. Mariscal Benavides N.º 565, San Vicente de Cañete</p>
            <p>Muestra: {order.sampleType} {order.sampleId ? `· ${order.sampleId}` : ''}</p>
          </div>
          <div className="text-right">
            <p className="font-extrabold text-ink">{order.validatedBy}</p>
            <p>Bacteriólogo clínico · Colegio de Biólogos del Perú</p>
          </div>
        </div>
      )}
    </Modal>
  )
}

function LabOrderDrawer({ orderId, onClose, onOpenResults }: { orderId: string | null; onClose: () => void; onOpenResults: (id: string) => void }) {
  const { state, collectLabSample, startLabProcessing } = useClinic()
  const navigate = useNavigate()
  const order = state.labOrders.find((o) => o.id === orderId)
  if (!order) return null
  const patient = state.patients.find((p) => p.id === order.patientId)
  const doctor = state.doctors.find((d) => d.id === order.doctorId)
  const status = labStatusMeta[order.status]
  const currentIndex = STATUS_FLOW.indexOf(order.status)
  const critical = order.tests.some((t) => t.flag === 'crítico')

  const stages = [
    { key: 'solicitado', label: 'Solicitado', date: order.date },
    { key: 'muestra', label: 'Muestra registrada', date: order.collectedAt },
    { key: 'procesando', label: 'En procesamiento', date: order.processingAt },
    { key: 'validando', label: 'En validación', date: order.validatingAt },
    { key: 'publicado', label: 'Publicado', date: order.publishedAt },
  ]

  return (
    <Drawer
      open={!!orderId}
      onClose={onClose}
      size="lg"
      eyebrow={<div className="flex flex-wrap items-center gap-2"><Pill tone={status.tone}>{status.label}</Pill><Pill tone={order.priority === 'Urgente' ? 'coral' : 'neutral'}>{order.priority === 'Urgente' && <AlertTriangle className="h-3 w-3" />}{order.priority}</Pill></div>}
      title={`Orden ${order.code}`}
      subtitle={patient ? `${patient.name} · ${patient.historyNumber} · ${formatDateTime(order.date)}` : undefined}
      footer={
        <>
          {patient && <button className="btn-ghost" onClick={() => { navigate(`/historias/${patient.id}`); onClose() }}><FileText className="h-4 w-4" /> Historia clínica</button>}
          {order.status === 'solicitado' && <button className="btn-primary" onClick={() => collectLabSample(order.id)}><TestTube className="h-4 w-4" /> Registrar muestra</button>}
          {order.status === 'muestra' && <button className="btn-primary" onClick={() => startLabProcessing(order.id)}><Microscope className="h-4 w-4" /> Iniciar procesamiento</button>}
          {(order.status === 'procesando' || order.status === 'validando' || order.status === 'publicado') && (
            <button className="btn-primary" onClick={() => onOpenResults(order.id)}><FlaskConical className="h-4 w-4" /> {order.status === 'procesando' ? 'Ingresar resultados' : order.status === 'validando' ? 'Revisar y validar' : 'Ver reporte'}</button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        {critical && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="text-[12.5px] font-extrabold text-red-800">Valor crítico detectado</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-red-700/85">Comunicar telefónicamente al médico tratante y registrar la hora de comunicación antes de publicar.</p>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-line p-4">
          <p className="eyebrow mb-3">Flujo de la orden</p>
          <div className="space-y-0">
            {stages.map((stage, index) => {
              const done = index <= currentIndex
              const active = index === currentIndex
              return (
                <div key={stage.key} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className={cn('flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-extrabold transition', done ? (active ? 'border-brand-700 bg-brand-900 text-white' : 'border-brand-200 bg-brand-50 text-brand-700') : 'border-line bg-white text-muted/50')}>
                      {done && !active ? <CheckCircle2 className="h-3.5 w-3.5" /> : index + 1}
                    </span>
                    {index < stages.length - 1 && <span className={cn('h-7 w-px', index < currentIndex ? 'bg-brand-300' : 'bg-line')} />}
                  </div>
                  <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pb-3">
                    <p className={cn('text-[12.5px] font-bold leading-tight', done ? 'text-ink' : 'text-muted')}>{stage.label}</p>
                    <span className="shrink-0 text-[10.5px] font-semibold text-muted">{stage.date && done ? formatDateTime(stage.date) : active ? 'En curso' : 'Pendiente'}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {patient && (
          <div className="rounded-2xl border border-line p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow">Paciente</p>
              <button onClick={() => { navigate(`/historias/${patient.id}`); onClose() }} className="btn-secondary btn-sm !h-7 !px-2.5 !py-1 !text-[10.5px]">Abrir historia <ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
            <PatientInline patient={patient} subtitle={`${patient.historyNumber} · DNI ${patient.dni} · ${patient.insurer} · ${patient.phone}`} />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line p-4">
            <p className="eyebrow mb-2">Datos de la orden</p>
            <div className="divide-y divide-line-soft">
              <InfoRow label="Médico solicitante" value={doctor?.name} />
              <InfoRow label="Especialidad" value={doctor?.specialty} />
              <InfoRow label="Tipo de muestra" value={order.sampleType} />
              <InfoRow label="Código de muestra" value={order.sampleId ?? 'Por asignar'} mono={!!order.sampleId} />
              <InfoRow label="Validado por" value={order.validatedBy ?? 'Pendiente'} />
            </div>
          </div>
          <div className="rounded-2xl border border-line p-4">
            <p className="eyebrow mb-2">Exámenes ({order.tests.length})</p>
            <div className="space-y-1.5">
              {order.tests.map((test) => {
                const flag = labFlagMeta[test.flag]
                return (
                  <div key={test.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#fbfaf7] px-3 py-2">
                    <span className="min-w-0 truncate text-[11.5px] font-bold text-ink-soft">{test.name}</span>
                    {test.result ? (
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className={cn('text-[12px] font-extrabold', test.flag === 'crítico' ? 'text-red-700' : test.flag === 'alto' ? 'text-coral-600' : 'text-ink')}>{test.result}</span>
                        <Pill tone={flag.tone}>{flag.label}</Pill>
                      </span>
                    ) : <span className="shrink-0 text-[10px] font-semibold text-muted">Pendiente</span>}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {order.observations && (
          <div className="rounded-2xl bg-[#fbfaf7] p-4">
            <p className="eyebrow mb-1.5">Observaciones</p>
            <p className="text-[12.5px] leading-relaxed text-ink-soft">{order.observations}</p>
          </div>
        )}
      </div>
    </Drawer>
  )
}

export function Laboratory() {
  const { state, collectLabSample, startLabProcessing } = useClinic()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<LabTab>('tablero')
  const [query, setQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('todas')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [resultsOrderId, setResultsOrderId] = useState<string | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [prefillPatient, setPrefillPatient] = useState<string | undefined>(undefined)

  const openNew = (patientId?: string) => {
    setPrefillPatient(patientId)
    setNewOpen(true)
  }

  useEffect(() => {
    if (searchParams.get('nueva') !== '1') return
    openNew(searchParams.get('pacienteId') ?? undefined)
    const next = new URLSearchParams(searchParams)
    ;['nueva', 'pacienteId'].forEach((key) => next.delete(key))
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const today = dateKey()
  const activeOrders = state.labOrders.filter((o) => o.status !== 'publicado')
  const validatingOrders = state.labOrders.filter((o) => o.status === 'validando')
  const publishedToday = state.labOrders.filter((o) => o.status === 'publicado' && o.publishedAt && dateKey(o.publishedAt) === today)
  const criticalActive = activeOrders.filter((o) => o.tests.some((t) => t.flag === 'crítico'))

  const filteredOrders = useMemo(() => {
    return state.labOrders
      .filter((order) => {
        const patient = state.patients.find((p) => p.id === order.patientId)
        const doctor = state.doctors.find((d) => d.id === order.doctorId)
        const q = query.trim().toLowerCase()
        const matchesQuery = !q || `${order.code} ${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${doctor?.name ?? ''} ${order.tests.map((t) => t.name).join(' ')}`.toLowerCase().includes(q)
        const matchesPriority = priorityFilter === 'todas' || order.priority === priorityFilter
        return matchesQuery && matchesPriority
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [state.labOrders, state.patients, state.doctors, query, priorityFilter])

  const publishedOrders = filteredOrders.filter((o) => o.status === 'publicado')
  const ordersPager = usePagination(filteredOrders, 10, `${query}|${priorityFilter}`)
  const publishedPager = usePagination(publishedOrders, 10, `${query}|${priorityFilter}`)

  const quickAction = (order: LabOrder) => {
    if (order.status === 'solicitado') collectLabSample(order.id)
    else if (order.status === 'muestra') startLabProcessing(order.id)
    else setResultsOrderId(order.id)
  }

  return (
    <ModulePage>
      <ModuleHeader
        title="Laboratorio clínico"
        description="Solicitudes, muestras, resultados y validación."
        actions={
          <>
            <button className="btn-secondary" onClick={() => setTab('publicados')}><FileText className="h-4 w-4" /> Reportes publicados</button>
            <button className="btn-primary" onClick={() => openNew()}><Plus className="h-4 w-4" /> Nueva solicitud</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: FlaskConical, tone: 'brand', label: 'Órdenes activas en laboratorio', value: activeOrders.length, hint: `${state.labOrders.filter((o) => o.status === 'solicitado').length} por tomar muestra`, onClick: () => setTab('tablero'), active: tab === 'tablero' },
          { icon: UserRound, tone: 'violet', label: 'Resultados por validar', value: validatingOrders.length, hint: `${validatingOrders.filter((o) => o.tests.some((t) => t.flag === 'crítico')).length} con valor crítico`, onClick: () => { setTab('tablero'); setPriorityFilter('todas') } },
          { icon: CheckCircle2, tone: 'green', label: 'Publicados hoy', value: publishedToday.length, hint: `${state.labOrders.filter((o) => o.status === 'publicado').length} reportes en historial`, onClick: () => setTab('publicados'), active: tab === 'publicados' },
          { icon: AlertTriangle, tone: 'coral', label: 'Valores críticos activos', value: criticalActive.length, hint: `${criticalActive[0]?.code ?? 'Sin alertas'} requiere comunicación` },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Tabs
            size="sm"
            active={tab}
            onChange={(value) => setTab(value as LabTab)}
            tabs={[
              { id: 'tablero', label: 'Tablero de proceso', count: activeOrders.length },
              { id: 'ordenes', label: 'Todas las órdenes', count: state.labOrders.length },
              { id: 'publicados', label: 'Publicados', count: state.labOrders.filter((o) => o.status === 'publicado').length },
            ]}
          />
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
            <SearchField value={query} onChange={setQuery} placeholder="Buscar orden, paciente o examen…" className="w-full sm:w-56" inputClassName="!h-9 !text-[12px]" />
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)} className="field-select !h-9 w-full sm:w-[140px] !text-[12px]">
              <option value="todas">Toda prioridad</option>
              <option value="Urgente">Urgente</option>
              <option value="Rutinario">Rutinario</option>
            </select>
          </div>
        </div>

        {tab === 'tablero' && (
          <div className="min-h-0 flex-1 overflow-x-auto bg-[#fbfaf7] p-2.5">
            <div className="grid h-full min-w-[1024px] grid-cols-5 gap-2">
              {STATUS_FLOW.map((statusKey) => {
                const meta = labStatusMeta[statusKey]
                const orders = filteredOrders.filter((o) => o.status === statusKey)
                return (
                  <div key={statusKey} className="flex min-h-0 flex-col rounded-[18px] border border-line bg-white/70">
                    <div className="flex shrink-0 items-center justify-between gap-2 px-3 pb-2 pt-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-semibold text-ink">{meta.label}</span>
                      </div>
                      <span className="text-[10px] font-semibold text-muted">{orders.length}</span>
                    </div>
                    <div className="scroll-area min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-2">
                      {orders.map((order) => {
                        const patient = state.patients.find((p) => p.id === order.patientId)
                        const doctor = state.doctors.find((d) => d.id === order.doctorId)
                        const critical = order.tests.some((t) => t.flag === 'crítico')
                        if (!patient) return null
                        return (
                          <div key={order.id} className={cn('rounded-xl border bg-white p-3 shadow-[0_1px_2px_rgba(12,55,53,0.03)] transition hover:border-brand-200 hover:shadow-card', critical && order.status !== 'publicado' ? 'border-red-200' : 'border-line')}>
                            <button onClick={() => setSelectedOrderId(order.id)} className="w-full text-left">
                              <div className="flex items-center justify-between gap-2">
                                <span className="whitespace-nowrap font-display text-[18px] font-bold leading-none tracking-[-0.035em] text-ink">{order.code}</span>
                                <Pill tone={order.priority === 'Urgente' ? 'coral' : 'neutral'}>
                                  {order.priority === 'Urgente' && <AlertTriangle className="h-2.5 w-2.5" />}{order.priority}
                                </Pill>
                              </div>
                              <div className="mt-3 flex items-center gap-2.5">
                                <Avatar name={patient.name} tone={patient.avatarTone} size="sm" />
                                <div className="min-w-0">
                                  <p className="truncate text-[12px] font-extrabold leading-tight text-ink">{patient.name}</p>
                                  <p className="mt-0.5 text-[10.5px] font-semibold text-muted">{patient.historyNumber} · {relativeDay(order.date)}</p>
                                </div>
                              </div>
                              <div className="mt-3 space-y-1">
                                {order.tests.slice(0, 2).map((test) => (
                                  <p key={test.id} className="truncate text-[11px] font-medium leading-relaxed text-ink-soft">{test.name}</p>
                                ))}
                                {order.tests.length > 2 && <p className="pl-2.5 text-[10px] font-semibold text-muted">+{plural(order.tests.length - 2, 'examen', 'exámenes')} más</p>}
                              </div>
                              {critical && order.status !== 'publicado' && (
                                <div className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] font-semibold text-red-700">
                                  <AlertTriangle className="h-3 w-3" /> Valor crítico
                                </div>
                              )}
                              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line-soft pt-2.5 text-[10px] font-semibold text-muted">
                                <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {formatTime(order.date)}</span>
                                <span className="truncate">{shortName(doctor?.name ?? '')}</span>
                              </div>
                            </button>
                            <button
                              onClick={() => quickAction(order)}
                              className={cn('btn btn-sm mt-3 w-full !gap-1 !px-2 !text-[11px]', order.status === 'publicado' ? 'btn-secondary' : order.status === 'validando' ? 'btn-coral' : 'btn-primary')}
                            >
                              {quickActionLabel(order)} <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )
                      })}
                      {orders.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-line px-3 py-7 text-center text-[11px] font-semibold text-muted">Sin órdenes en esta etapa</div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {tab === 'ordenes' && (
          <>
          <TableScroll>
            <table className="table-base table-compact table-dense min-w-[900px]">
              <thead>
                <tr>
                  <th>Orden</th>
                  <th>Paciente</th>
                  <th>Exámenes</th>
                  <th>Prioridad</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                  <th>Médico solicitante</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {ordersPager.items.map((order) => {
                  const patient = state.patients.find((p) => p.id === order.patientId)
                  const doctor = state.doctors.find((d) => d.id === order.doctorId)
                  const meta = labStatusMeta[order.status]
                  if (!patient) return null
                  return (
                    <tr key={order.id}>
                      <td>
                        <p className="font-display text-[21px] leading-none text-ink">{order.code}</p>
                        <p className="mt-1 text-[10.5px] font-semibold text-muted">{plural(order.tests.length, 'examen', 'exámenes')}</p>
                      </td>
                      <td><PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · ${patient.insurer}`} /></td>
                      <td>
                        <p className="max-w-[220px] truncate text-[12px] font-bold text-ink">{order.tests[0]?.name}</p>
                        <p className="text-[10.5px] font-semibold text-muted">{order.tests.length > 1 ? `+${order.tests.length - 1} más` : order.sampleType}</p>
                      </td>
                      <td><Pill tone={order.priority === 'Urgente' ? 'coral' : 'neutral'}>{order.priority === 'Urgente' && <AlertTriangle className="h-3 w-3" />}{order.priority}</Pill></td>
                      <td>
                        <div className="space-y-1">
                          <Pill tone={meta.tone}>{meta.label}</Pill>
                          {order.tests.some((t) => t.flag === 'crítico') && <p className="text-[10px] font-extrabold text-red-600">Valor crítico</p>}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[12px] font-semibold text-ink-soft">{formatDate(order.date)}<span className="block text-[10.5px] text-muted">{formatTime(order.date)}</span></td>
                      <td className="text-[12px] font-bold text-ink-soft">{doctor?.name}</td>
                      <td>
                        <button onClick={() => setSelectedOrderId(order.id)} className="btn-secondary btn-sm">Gestionar <ChevronRight className="h-3.5 w-3.5" /></button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {filteredOrders.length === 0 && <EmptyState icon={Search} title="Sin órdenes que coincidan" description="Ajuste el buscador o el filtro de prioridad." action={<button className="btn-secondary" onClick={() => { setQuery(''); setPriorityFilter('todas') }}>Limpiar filtros</button>} />}
          </TableScroll>
          {filteredOrders.length > 0 && <Pagination page={ordersPager.page} totalPages={ordersPager.totalPages} total={ordersPager.total} from={ordersPager.from} to={ordersPager.to} onPageChange={ordersPager.setPage} label="órdenes" />}
          </>
        )}

        {tab === 'publicados' && (
          <>
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto bg-[#fbfaf7] p-3">
            {publishedOrders.length === 0 ? (
              <div className="card"><EmptyState icon={FileText} title="Aún no hay reportes publicados" description="Los resultados validados y publicados aparecerán aquí y en la historia clínica del paciente." /></div>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {publishedPager.items.map((order) => {
                  const patient = state.patients.find((p) => p.id === order.patientId)
                  const doctor = state.doctors.find((d) => d.id === order.doctorId)
                  if (!patient) return null
                  return (
                    <article key={order.id} className="card overflow-hidden">
                      <div className="flex items-start justify-between gap-3 border-b border-line-soft px-5 py-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-[23px] leading-none text-ink">{order.code}</span>
                            <Pill tone="brand">Publicado</Pill>
                          </div>
                          <p className="mt-2 text-[10.5px] font-semibold text-muted">Publicado {formatDateTime(order.publishedAt ?? order.date)} · {order.validatedBy}</p>
                        </div>
                        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border', toneSoft.brand)}><FileText className="h-[18px] w-[18px]" /></span>
                      </div>
                      <div className="px-5 py-4">
                        <PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · Solicitado por ${doctor?.name}`} onClick={() => navigate(`/historias/${patient.id}`)} trailing={<ArrowRight className="h-3.5 w-3.5 text-muted" />} />
                        <div className="mt-4 space-y-1.5">
                          {order.tests.map((test) => {
                            const flag = labFlagMeta[test.flag]
                            return (
                              <div key={test.id} className={cn('flex items-center justify-between gap-3 rounded-xl px-3 py-2', test.flag === 'normal' ? 'bg-[#fbfaf7]' : test.flag === 'crítico' ? 'bg-red-50' : 'bg-coral-50/60')}>
                                <span className="min-w-0 truncate text-[11.5px] font-bold text-ink-soft">{test.name}</span>
                                <span className="flex shrink-0 items-center gap-2">
                                  <span className={cn('text-[12px] font-extrabold', test.flag === 'crítico' ? 'text-red-700' : test.flag === 'alto' ? 'text-coral-700' : test.flag === 'bajo' ? 'text-amber-700' : 'text-ink')}>{test.result} <span className="text-[10px] font-semibold text-muted">{test.unit}</span></span>
                                  <Pill tone={flag.tone}>{flag.label}</Pill>
                                </span>
                              </div>
                            )
                          })}
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                          <button onClick={() => navigate(`/historias/${patient.id}`)} className="btn-secondary btn-sm !px-2.5 !py-1 !text-[10.5px]"><FileText className="h-3.5 w-3.5" /> Ver en historia clínica</button>
                          <button onClick={() => setResultsOrderId(order.id)} className="btn-secondary btn-sm"><Printer className="h-3.5 w-3.5" /> Ver reporte</button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
          {publishedOrders.length > 0 && <Pagination page={publishedPager.page} totalPages={publishedPager.totalPages} total={publishedPager.total} from={publishedPager.from} to={publishedPager.to} onPageChange={publishedPager.setPage} label="reportes publicados" />}
          </>
        )}
      </ModuleWorkspace>

      <NewLabOrderModal open={newOpen} onClose={() => setNewOpen(false)} prefillPatientId={prefillPatient} />
      <LabOrderDrawer
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
        onOpenResults={(id) => setResultsOrderId(id)}
      />
      <LabResultsModal orderId={resultsOrderId} onClose={() => setResultsOrderId(null)} />
    </ModulePage>
  )
}
