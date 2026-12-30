import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Ban, Check, CheckCircle2, ClipboardList, Eye, FileText, FileHeart, Plus, RotateCcw, Stethoscope, UserRound,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { EvolutionType } from '../types'
import { cn, dateKey, formatDate, formatDateTime, formatTime, plural } from '../lib/utils'
import { evolutionTypeMeta, severityMeta } from '../lib/status'
import {
  Avatar, Drawer, EmptyState, FormField, FormExtra, InfoRow, Modal, Pill, SearchField, Tabs,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { PatientInline } from '../components/PatientInline'
import { PatientSearchSelect } from '../components/SearchSelect'

type MainTab = 'evoluciones' | 'indicaciones'
type IndicationView = 'activa' | 'suspendida' | 'cumplida'
type EvolutionFilter = 'todas' | EvolutionType

const EVOLUTION_TYPES: EvolutionFilter[] = ['todas', 'Evolución', 'Ingreso', 'Interconsulta', 'Procedimiento', 'Alta']

interface EvolutionDraft {
  patientId: string; doctorId: string; type: EvolutionType; diagnosis: string
  subjective: string; objective: string; assessment: string; plan: string; indicationsText: string; proceduresText: string
}

const emptyDraft: EvolutionDraft = {
  patientId: '', doctorId: '', type: 'Evolución', diagnosis: '', subjective: '', objective: '', assessment: '', plan: '', indicationsText: '', proceduresText: '',
}

export function Evolutions() {
  const { state, addEvolution, updateIndicationStatus } = useClinic()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<MainTab>('evoluciones')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<EvolutionFilter>('todas')
  const [doctorFilter, setDoctorFilter] = useState('todos')
  const [indicationView, setIndicationView] = useState<IndicationView>('activa')
  const [indicationQuery, setIndicationQuery] = useState('')
  const [selectedEvolutionId, setSelectedEvolutionId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState<EvolutionDraft>(emptyDraft)
  const [showMore, setShowMore] = useState(false)
  const hospitalizedIds = useMemo(
    () => new Set(state.admissions.filter((a) => a.status === 'hospitalizado').map((a) => a.patientId)),
    [state.admissions],
  )

  const openModal = (patientId?: string) => {
    const admission = patientId ? state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado') : undefined
    setDraft({ ...emptyDraft, patientId: patientId ?? '', doctorId: admission?.doctorId ?? '' })
    setShowMore(false)
    setModalOpen(true)
  }

  useEffect(() => {
    if (searchParams.get('nueva') !== '1') return
    openModal(searchParams.get('pacienteId') ?? undefined)
    const next = new URLSearchParams(searchParams)
    ;['nueva', 'pacienteId'].forEach((key) => next.delete(key))
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const today = dateKey()
  const activeIndications = state.indications.filter((i) => i.status === 'activa')
  const todaysEvolutions = state.evolutions.filter((e) => dateKey(e.date) === today)
  const proceduresCount = state.evolutions.reduce((sum, e) => sum + e.procedures.length, 0)
  const doctorsWithNotes = new Set(state.evolutions.map((e) => e.doctorId)).size

  const evolutionRows = [...state.evolutions]
    .filter((ev) => {
      const patient = state.patients.find((p) => p.id === ev.patientId)
      const doctor = state.doctors.find((d) => d.id === ev.doctorId)
      const q = query.trim().toLowerCase()
      const matchesQuery = !q || `${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${ev.diagnosis} ${doctor?.name ?? ''} ${ev.assessment}`.toLowerCase().includes(q)
      return matchesQuery && (typeFilter === 'todas' || ev.type === typeFilter) && (doctorFilter === 'todos' || ev.doctorId === doctorFilter)
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const indicationCounts: Record<IndicationView, number> = {
    activa: activeIndications.length,
    suspendida: state.indications.filter((i) => i.status === 'suspendida').length,
    cumplida: state.indications.filter((i) => i.status === 'cumplida').length,
  }
  const indicationRows = state.indications
    .filter((ind) => {
      if (ind.status !== indicationView) return false
      const patient = state.patients.find((p) => p.id === ind.patientId)
      const doctor = state.doctors.find((d) => d.id === ind.doctorId)
      const q = indicationQuery.trim().toLowerCase()
      return !q || `${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${ind.medication} ${doctor?.name ?? ''}`.toLowerCase().includes(q)
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const evoPager = usePagination(evolutionRows, 10, `${tab}|${query}|${typeFilter}|${doctorFilter}`)
  const indPager = usePagination(indicationRows, 10, `${indicationView}|${indicationQuery}`)

  const selectedEvolution = state.evolutions.find((ev) => ev.id === selectedEvolutionId) ?? null
  const selectedPatient = selectedEvolution ? state.patients.find((p) => p.id === selectedEvolution.patientId) : null
  const selectedDoctor = selectedEvolution ? state.doctors.find((d) => d.id === selectedEvolution.doctorId) : null
  const selectedAdmission = selectedEvolution?.admissionId ? state.admissions.find((a) => a.id === selectedEvolution.admissionId) : null

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.patientId || !draft.doctorId) return
    const admission = state.admissions.find((a) => a.patientId === draft.patientId && a.status === 'hospitalizado')
    addEvolution({
      patientId: draft.patientId, admissionId: admission?.id, doctorId: draft.doctorId, type: draft.type, diagnosis: draft.diagnosis.trim(),
      subjective: draft.subjective.trim(), objective: draft.objective.trim(), assessment: draft.assessment.trim(), plan: draft.plan.trim(),
      indications: draft.indicationsText.split('\n').map((l) => l.trim()).filter(Boolean),
      procedures: draft.proceduresText.split('\n').map((l) => l.trim()).filter(Boolean),
    })
    setModalOpen(false)
    setDraft(emptyDraft)
  }

  return (
    <ModulePage>
      <ModuleHeader
        title="Evoluciones médicas"
        description="Notas SOAP, indicaciones y procedimientos."
        actions={
          <>
            <button className="btn-secondary" onClick={() => navigate('/historias')}><FileHeart className="h-4 w-4" /> Historias clínicas</button>
            <button className="btn-primary" onClick={() => openModal()}><Plus className="h-4 w-4" /> Nueva evolución</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: Stethoscope, tone: 'brand', label: 'Evoluciones registradas hoy', value: todaysEvolutions.length, hint: `de ${state.evolutions.length} notas` },
          { icon: ClipboardList, tone: 'amber', label: 'Indicaciones médicas activas', value: activeIndications.length, hint: `${indicationCounts.suspendida} suspendidas · ${indicationCounts.cumplida} cumplidas`, onClick: () => setTab('indicaciones') },
          { icon: FileText, tone: 'blue', label: 'Procedimientos documentados', value: proceduresCount, hint: 'en notas clínicas' },
          { icon: UserRound, tone: 'coral', label: 'Médicos con actividad', value: doctorsWithNotes, hint: 'equipo multiespecialidad' },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Tabs
            size="sm"
            active={tab}
            onChange={(id) => setTab(id as MainTab)}
            tabs={[
              { id: 'evoluciones', label: 'Historial de evoluciones', count: state.evolutions.length, icon: Stethoscope },
              { id: 'indicaciones', label: 'Indicaciones médicas', count: state.indications.length, icon: ClipboardList },
            ]}
          />
          {tab === 'evoluciones' ? (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <SearchField value={query} onChange={setQuery} placeholder="Buscar paciente, diagnóstico o médico…" className="w-full sm:w-60" inputClassName="!h-9 !text-[12px]" />
              <select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)} className="field-select !h-9 w-full sm:w-[155px] !text-[12px]">
                <option value="todos">Todos los médicos</option>
                {state.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as EvolutionFilter)} className="field-select !h-9 w-full sm:w-[150px] !text-[12px]">
                {EVOLUTION_TYPES.map((t) => <option key={t} value={t}>{t === 'todas' ? 'Todos los tipos' : evolutionTypeMeta[t].label}</option>)}
              </select>
            </div>
          ) : (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <div className="flex items-center gap-1 rounded-xl border border-line bg-[#f4f1ea] p-1">
                {([['activa', 'Activas'], ['suspendida', 'Suspendidas'], ['cumplida', 'Cumplidas']] as [IndicationView, string][]).map(([value, label]) => (
                  <button
                    key={value}
                    onClick={() => setIndicationView(value)}
                    className={cn('flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition', indicationView === value ? 'bg-white text-brand-900 shadow-sm' : 'text-muted hover:text-ink')}
                  >
                    {label}
                    <span className={cn('text-[9.5px] font-semibold leading-none', indicationView === value ? 'text-brand-700' : 'text-muted/70')}>{indicationCounts[value]}</span>
                  </button>
                ))}
              </div>
              <SearchField value={indicationQuery} onChange={setIndicationQuery} placeholder="Buscar medicamento o paciente…" className="w-full sm:w-52" inputClassName="!h-9 !text-[12px]" />
            </div>
          )}
        </div>

        {tab === 'evoluciones' && (
          <>
            <TableScroll>
              {evolutionRows.length === 0 ? (
                <EmptyState icon={Stethoscope} title="No se encontraron evoluciones" description="Pruebe con otro término de búsqueda o cambie los filtros de tipo y médico." action={<button className="btn-secondary" onClick={() => { setQuery(''); setTypeFilter('todas'); setDoctorFilter('todos') }}>Limpiar filtros</button>} />
              ) : (
                <table className="table-base table-compact table-dense min-w-[820px]">
                  <thead>
                    <tr>
                      <th>Fecha y tipo</th>
                      <th>Paciente</th>
                      <th>Diagnóstico y evaluación</th>
                      <th>Médico responsable</th>
                      <th>Indicaciones</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {evoPager.items.map((ev) => {
                      const patient = state.patients.find((p) => p.id === ev.patientId)
                      const doctor = state.doctors.find((d) => d.id === ev.doctorId)
                      const meta = evolutionTypeMeta[ev.type]
                      if (!patient) return null
                      return (
                        <tr key={ev.id} className="cursor-pointer" onClick={() => setSelectedEvolutionId(ev.id)}>
                          <td className="whitespace-nowrap">
                            <p className="text-[11.5px] font-semibold text-ink">{formatDate(ev.date, 'short')} · {formatTime(ev.date)}</p>
                            <p className={cn('mt-0.5 text-[10px] font-semibold', meta.tone === 'blue' ? 'text-sky-700' : meta.tone === 'green' ? 'text-emerald-700' : meta.tone === 'amber' ? 'text-amber-700' : meta.tone === 'violet' ? 'text-violet-700' : 'text-brand-700')}>{meta.label}</p>
                          </td>
                          <td>
                            <PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber}${ev.admissionId ? ' · Hospitalizado' : ' · Ambulatorio'}`} />
                          </td>
                          <td>
                            <p className="max-w-[235px] truncate text-[12px] font-semibold text-ink">{ev.diagnosis}</p>
                            <p className="max-w-[235px] truncate text-[10.5px] font-medium text-muted">{ev.assessment}</p>
                          </td>
                          <td>
                            <div className="min-w-0">
                              <p className="whitespace-nowrap text-[11.5px] font-semibold text-ink">{doctor?.name}</p>
                              <p className="whitespace-nowrap text-[10px] font-medium text-muted">{doctor?.specialty}</p>
                            </div>
                          </td>
                          <td>
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ink-soft"><ClipboardList className="h-3.5 w-3.5 text-muted" /> {ev.indications.length}</span>
                            {ev.procedures.length > 0 && <p className="text-[10px] font-medium text-muted">{plural(ev.procedures.length, 'procedimiento', 'procedimientos')}</p>}
                          </td>
                          <td><button onClick={(e) => { e.stopPropagation(); setSelectedEvolutionId(ev.id) }} className="btn-secondary btn-sm whitespace-nowrap !px-2.5 !py-1.5"><Eye className="h-3.5 w-3.5" /> Ver nota</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {evolutionRows.length > 0 && (
              <Pagination page={evoPager.page} totalPages={evoPager.totalPages} total={evoPager.total} from={evoPager.from} to={evoPager.to} onPageChange={evoPager.setPage} label="evoluciones" />
            )}
          </>
        )}

        {tab === 'indicaciones' && (
          <>
            <TableScroll>
              {indicationRows.length === 0 ? (
                <EmptyState icon={ClipboardList} title={indicationView === 'activa' ? 'No hay indicaciones activas' : indicationView === 'suspendida' ? 'No hay indicaciones suspendidas' : 'Aún no hay indicaciones cumplidas'} description="Las indicaciones generadas en las evoluciones aparecen aquí según su estado." />
              ) : (
                <table className="table-base table-compact table-dense min-w-[820px]">
                  <thead>
                    <tr>
                      <th>Paciente</th>
                      <th>Medicamento</th>
                      <th>Dosis · vía · frecuencia</th>
                      <th>Médico</th>
                      <th>Estado</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {indPager.items.map((ind) => {
                      const patient = state.patients.find((p) => p.id === ind.patientId)
                      const doctor = state.doctors.find((d) => d.id === ind.doctorId)
                      if (!patient) return null
                      return (
                        <tr key={ind.id}>
                          <td><PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · ${formatDate(ind.date, 'short')}`} /></td>
                          <td>
                            <p className="text-[12px] font-semibold text-ink">{ind.medication}</p>
                            <p className="text-[10px] font-medium text-muted">Duración: {ind.duration}</p>
                          </td>
                          <td className="whitespace-nowrap text-[11.5px] font-medium text-ink-soft">{ind.dose} · {ind.route} · {ind.frequency}</td>
                          <td className="whitespace-nowrap text-[11.5px] font-semibold text-ink-soft">{doctor?.name}</td>
                          <td>
                            <Pill tone={ind.status === 'activa' ? 'green' : ind.status === 'suspendida' ? 'coral' : 'neutral'}>
                              {ind.status === 'activa' ? 'Activa' : ind.status === 'suspendida' ? 'Suspendida' : 'Cumplida'}
                            </Pill>
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1.5">
                              {ind.status === 'activa' ? (
                                <>
                                  <button onClick={() => updateIndicationStatus(ind.id, 'cumplida')} className="btn-secondary btn-sm whitespace-nowrap !px-2 !py-1.5" title="Marcar como cumplida"><Check className="h-3.5 w-3.5" /> Cumplida</button>
                                  <button onClick={() => updateIndicationStatus(ind.id, 'suspendida')} className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2 py-1.5 text-[11px] font-semibold text-coral-700 transition hover:border-coral-200 hover:bg-coral-50" title="Suspender indicación"><Ban className="h-3.5 w-3.5" /> Suspender</button>
                                </>
                              ) : (
                                <button onClick={() => updateIndicationStatus(ind.id, 'activa')} className="btn-secondary btn-sm whitespace-nowrap !px-2 !py-1.5"><RotateCcw className="h-3.5 w-3.5" /> Reactivar</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {indicationRows.length > 0 && (
              <Pagination page={indPager.page} totalPages={indPager.totalPages} total={indPager.total} from={indPager.from} to={indPager.to} onPageChange={indPager.setPage} label="indicaciones" />
            )}
          </>
        )}
      </ModuleWorkspace>

      {selectedEvolution && selectedPatient && (
        <Drawer
          open={!!selectedEvolution}
          onClose={() => setSelectedEvolutionId(null)}
          size="xl"
          eyebrow={<div className="flex flex-wrap items-center gap-2"><Pill tone={evolutionTypeMeta[selectedEvolution.type].tone}>{evolutionTypeMeta[selectedEvolution.type].label}</Pill><span className="text-[11px] font-medium text-muted">{formatDateTime(selectedEvolution.date)}</span></div>}
          title={selectedPatient.name}
          subtitle={`${selectedPatient.historyNumber} · ${selectedEvolution.diagnosis}`}
          footer={<button className="btn-primary" onClick={() => setSelectedEvolutionId(null)}>Cerrar nota</button>}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-[#fbfaf6] p-4">
              <div className="flex items-center gap-3">
                <Avatar name={selectedDoctor?.name ?? 'Médico'} size="md" style={{ backgroundColor: `${selectedDoctor?.color ?? '#2D8476'}1c`, color: selectedDoctor?.color ?? '#2D8476' }} />
                <div>
                  <p className="text-[13px] font-semibold text-ink">{selectedDoctor?.name}</p>
                  <p className="text-[11px] font-medium text-muted">{selectedDoctor?.specialty} · {selectedDoctor?.cmp}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedAdmission && <Pill tone={severityMeta[selectedAdmission.severity].tone}>{selectedAdmission.service} · {severityMeta[selectedAdmission.severity].label}</Pill>}
                <button onClick={() => { const id = selectedPatient.id; setSelectedEvolutionId(null); navigate(`/historias/${id}`) }} className="btn-secondary btn-sm"><FileHeart className="h-3.5 w-3.5" /> Historia clínica</button>
              </div>
            </div>

            <div className="rounded-2xl border border-line p-4">
              <p className="eyebrow mb-1.5 text-brand-600">Diagnóstico de trabajo</p>
              <p className="text-[16px] font-bold leading-snug tracking-[-0.02em] text-ink">{selectedEvolution.diagnosis}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { l: 'S', t: 'Subjetivo', x: selectedEvolution.subjective },
                { l: 'O', t: 'Objetivo', x: selectedEvolution.objective },
                { l: 'A', t: 'Análisis', x: selectedEvolution.assessment },
                { l: 'P', t: 'Plan', x: selectedEvolution.plan },
              ].map((block) => (
                <div key={block.l} className="rounded-2xl border border-line p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand-900 text-[10px] font-bold text-white">{block.l}</span>
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted">{block.t}</p>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">{block.x}</p>
                </div>
              ))}
            </div>

            {selectedEvolution.indications.length > 0 && (
              <div>
                <p className="eyebrow mb-2 text-brand-600">Indicaciones médicas</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedEvolution.indications.map((ind, i) => <span key={i} className="inline-flex items-center gap-2 text-[12px] font-medium text-brand-800"><ClipboardList className="h-3.5 w-3.5 text-brand-500" /> {ind}</span>)}
                </div>
              </div>
            )}
            {selectedEvolution.procedures.length > 0 && (
              <div>
                <p className="eyebrow mb-2 text-brand-600">Procedimientos realizados</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedEvolution.procedures.map((p, i) => <span key={i} className="text-[12px] font-medium text-ink-soft">{p}{i < selectedEvolution.procedures.length - 1 ? ' ·' : ''}</span>)}
                </div>
              </div>
            )}
            <InfoRow label="Nota firmada" value={`${selectedDoctor?.name} · ${formatDateTime(selectedEvolution.date)}`} />
          </div>
        </Drawer>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="xl"
        icon={Stethoscope}
        eyebrow="Evoluciones médicas"
        title="Registrar nueva evolución"
        description="Documente la atención en formato SOAP. Las indicaciones quedan activas para enfermería."
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" form="evolution-form" className="btn-primary"><CheckCircle2 className="h-4 w-4" /> Guardar evolución</button>
          </>
        }
      >
        <form id="evolution-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Paciente" required>
              <PatientSearchSelect
                patients={state.patients}
                hospitalizedIds={hospitalizedIds}
                value={draft.patientId}
                required
                placeholder="Seleccione un paciente…"
                onChange={(patientId) => {
                  const admission = state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado')
                  setDraft((prev) => ({
                    ...prev,
                    patientId,
                    doctorId: admission?.doctorId ?? prev.doctorId,
                    diagnosis: prev.diagnosis.trim() ? prev.diagnosis : admission?.diagnosis ?? '',
                  }))
                }}
              />
            </FormField>
            <FormField label="Médico responsable" required>
              <select required value={draft.doctorId} onChange={(e) => setDraft({ ...draft, doctorId: e.target.value })} className="field-select">
                <option value="">Seleccione un médico…</option>
                {state.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
              </select>
            </FormField>
            <FormField label="Tipo de nota" required>
              <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as EvolutionType })} className="field-select">
                {(['Evolución', 'Ingreso', 'Interconsulta', 'Procedimiento', 'Alta'] as EvolutionType[]).map((t) => <option key={t} value={t}>{evolutionTypeMeta[t].label}</option>)}
              </select>
            </FormField>
            <FormField label="Diagnóstico de trabajo" required>
              <input required value={draft.diagnosis} onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })} className="field-input" placeholder="Ej. Neumonía adquirida en la comunidad" />
            </FormField>
          </div>
          <div>
            <p className="mb-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">Nota clínica · método SOAP</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="S · Subjetivo" required>
                <textarea required rows={2} value={draft.subjective} onChange={(e) => setDraft({ ...draft, subjective: e.target.value })} className="field-textarea" placeholder="Relato del paciente y evolución de síntomas…" />
              </FormField>
              <FormField label="O · Objetivo" required>
                <textarea required rows={2} value={draft.objective} onChange={(e) => setDraft({ ...draft, objective: e.target.value })} className="field-textarea" placeholder="Signos vitales, examen físico y resultados…" />
              </FormField>
              <FormField label="A · Análisis / evaluación" required>
                <textarea required rows={2} value={draft.assessment} onChange={(e) => setDraft({ ...draft, assessment: e.target.value })} className="field-textarea" placeholder="Interpretación clínica y diagnóstico…" />
              </FormField>
              <FormField label="P · Plan terapéutico" required>
                <textarea required rows={2} value={draft.plan} onChange={(e) => setDraft({ ...draft, plan: e.target.value })} className="field-textarea" placeholder="Conducta, exámenes y seguimiento…" />
              </FormField>
            </div>
          </div>
          <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Indicaciones y procedimientos (opcional)" hint="se agregan al tratamiento activo de enfermería">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Indicaciones médicas" hint="Una por línea; quedan activas para enfermería.">
                <textarea rows={2} value={draft.indicationsText} onChange={(e) => setDraft({ ...draft, indicationsText: e.target.value })} className="field-textarea" placeholder={'Ej. Paracetamol 500 mg VO c/8 h PRN\nControl de diuresis estricto'} />
              </FormField>
              <FormField label="Procedimientos realizados" hint="Uno por línea.">
                <textarea rows={2} value={draft.proceduresText} onChange={(e) => setDraft({ ...draft, proceduresText: e.target.value })} className="field-textarea" placeholder={'Ej. Electrocardiograma de 12 derivaciones\nCuración de herida operatoria'} />
              </FormField>
            </div>
          </FormExtra>
        </form>
      </Modal>
    </ModulePage>
  )
}
