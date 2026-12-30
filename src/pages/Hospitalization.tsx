import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Activity, ArrowRight, BedDouble, CalendarClock, CheckCircle2, ChevronRight, DoorOpen,
  FileHeart, Filter, HeartPulse, LayoutGrid, List, Plus, Search, Stethoscope, Users,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { Bed, Severity } from '../types'
import { accountTotals } from '../data/operations'
import { dailyRates } from '../data/people'
import {
  ageLabel, cn, currency, dateKey, daysBetween, formatDate, formatDateTime, parseDateKey, pct, plural, shortName,
} from '../lib/utils'
import { admissionStatusMeta, bedStatusMeta, evolutionTypeMeta, severityMeta } from '../lib/status'
import {
  Avatar, Drawer, EmptyState, FormField, FormExtra, InfoRow, Modal, Pill, Progress, SearchField, Tabs, toneSoft,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { PatientSearchSelect } from '../components/SearchSelect'
import { PatientInline } from '../components/PatientInline'

type TabId = 'pacientes' | 'camas' | 'historial'

const SEVERITIES: Severity[] = ['estable', 'observación', 'recuperación', 'crítico']

const bedTone: Record<Bed['status'], { card: string; icon: string }> = {
  ocupada: { card: 'border-coral-200 bg-coral-50/65 hover:border-coral-300', icon: 'bg-coral-500 text-white' },
  disponible: { card: 'border-brand-200 bg-brand-50/55 hover:border-brand-300', icon: 'bg-brand-600 text-white' },
  limpieza: { card: 'border-amber-200 bg-amber-50/60 hover:border-amber-300', icon: 'bg-amber-500 text-white' },
  reservada: { card: 'border-sky-200 bg-sky-50/60 hover:border-sky-300', icon: 'bg-sky-600 text-white' },
}

interface AdmissionDraft {
  patientId: string
  bedId: string
  doctorId: string
  service: string
  diagnosis: string
  cie10: string
  reason: string
  severity: Severity
  diet: string
}

const emptyDraft: AdmissionDraft = {
  patientId: '', bedId: '', doctorId: '', service: '', diagnosis: '', cie10: '', reason: '', severity: 'estable', diet: 'Normocalórica',
}

export function Hospitalization() {
  const { state, admitPatient, setBedStatus, updateAdmissionSeverity } = useClinic()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<TabId>('pacientes')
  const [query, setQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState<'todas' | Severity>('todas')
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string | null>(null)
  const [bedModalId, setBedModalId] = useState<string | null>(null)
  const [admissionOpen, setAdmissionOpen] = useState(false)
  const [draft, setDraft] = useState<AdmissionDraft>(emptyDraft)
  const [showMore, setShowMore] = useState(false)

  const inpatients = useMemo(() => state.admissions.filter((a) => a.status === 'hospitalizado'), [state.admissions])
  const beds = state.beds
  const occupiedBeds = beds.filter((b) => b.status === 'ocupada')
  const availableBeds = beds.filter((b) => b.status === 'disponible')
  const admissionsToday = state.admissions.filter((a) => dateKey(a.admittedAt) === dateKey())
  const occupancy = pct(occupiedBeds.length, beds.length)

  const openAdmission = (prefill?: { patientId?: string; bedId?: string }) => {
    const bed = prefill?.bedId ? state.beds.find((b) => b.id === prefill.bedId) : undefined
    const patientId = prefill?.patientId && !inpatients.some((a) => a.patientId === prefill.patientId) ? prefill.patientId : ''
    setDraft({ ...emptyDraft, patientId, bedId: bed && (bed.status === 'disponible' || bed.status === 'reservada') ? bed.id : '' })
    setShowMore(false)
    setAdmissionOpen(true)
  }

  useEffect(() => {
    const wantsNew = searchParams.get('nuevo') === '1'
    const tabParam = searchParams.get('tab') as TabId | null
    if (!wantsNew && !tabParam) return
    if (tabParam && ['pacientes', 'camas', 'historial'].includes(tabParam)) setTab(tabParam)
    if (wantsNew) openAdmission({ patientId: searchParams.get('pacienteId') ?? undefined, bedId: searchParams.get('camaId') ?? undefined })
    const next = new URLSearchParams(searchParams)
    ;['nuevo', 'pacienteId', 'camaId', 'tab'].forEach((key) => next.delete(key))
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const selectedAdmission = state.admissions.find((a) => a.id === selectedAdmissionId) ?? null
  const selectedBed = state.beds.find((b) => b.id === bedModalId) ?? null

  const patientsWithMeta = inpatients
    .map((admission) => {
      const patient = state.patients.find((p) => p.id === admission.patientId)!
      const bed = state.beds.find((b) => b.id === admission.bedId)
      const doctor = state.doctors.find((d) => d.id === admission.doctorId)
      return { admission, patient, bed, doctor }
    })
    .filter(({ patient, admission, doctor, bed }) => {
      const matchesQuery = !query || `${patient.name} ${patient.dni} ${patient.historyNumber} ${admission.diagnosis} ${doctor?.name ?? ''} ${bed?.code ?? ''}`.toLowerCase().includes(query.toLowerCase())
      const matchesSeverity = severityFilter === 'todas' || admission.severity === severityFilter
      return matchesQuery && matchesSeverity
    })
    .sort((a, b) => {
      const order: Record<Severity, number> = { crítico: 0, observación: 1, recuperación: 2, estable: 3 }
      return order[a.admission.severity] - order[b.admission.severity] || new Date(b.admission.admittedAt).getTime() - new Date(a.admission.admittedAt).getTime()
    })

  const historyRows = [...state.admissions]
    .map((admission) => ({
      admission,
      patient: state.patients.find((p) => p.id === admission.patientId)!,
      bed: state.beds.find((b) => b.id === admission.bedId),
      doctor: state.doctors.find((d) => d.id === admission.doctorId),
    }))
    .filter(({ patient, admission }) => !query || `${patient.name} ${patient.dni} ${admission.diagnosis} ${admission.service}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => new Date(b.admission.admittedAt).getTime() - new Date(a.admission.admittedAt).getTime())

  const patientsPager = usePagination(patientsWithMeta, 10, `${query}|${severityFilter}`)
  const historyPager = usePagination(historyRows, 10, query)

  const handleAdmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.patientId || !draft.bedId || !draft.doctorId || !draft.diagnosis.trim() || !draft.cie10.trim()) return
    const doctor = state.doctors.find((d) => d.id === draft.doctorId)
    const ok = admitPatient({
      patientId: draft.patientId, bedId: draft.bedId, doctorId: draft.doctorId, service: draft.service.trim() || doctor?.specialty || 'Medicina General',
      diagnosis: draft.diagnosis.trim(), cie10: draft.cie10.trim().toUpperCase(), reason: draft.reason.trim() || draft.diagnosis.trim(), severity: draft.severity, diet: draft.diet.trim() || 'Normocalórica',
    })
    if (ok) {
      setAdmissionOpen(false)
      setDraft(emptyDraft)
      setTab('pacientes')
    }
  }

  const availableForSelect = beds.filter((b) => b.status === 'disponible' || b.status === 'reservada')
  const freePatients = state.patients.filter((p) => !inpatients.some((a) => a.patientId === p.id))
  const bedPatient = selectedBed?.patientId ? state.patients.find((p) => p.id === selectedBed.patientId) : undefined

  const groupedAreas = (['Hospitalización', 'UCI', 'Maternidad', 'Pediatría', 'Aislamiento'] as const).map((area) => {
    const areaBeds = beds.filter((b) => b.area === area)
    return { area, floor: areaBeds[0]?.floor ?? 2, beds: areaBeds, occupied: areaBeds.filter((b) => b.status === 'ocupada').length }
  })

  return (
    <ModulePage>
      <ModuleHeader
        title="Hospitalización"
        description="Ingresos, camas y seguimiento diario."
        actions={
          <>
            <button className="btn-secondary" onClick={() => setTab('camas')}><LayoutGrid className="h-4 w-4" /> Mapa de camas</button>
            <button className="btn-primary" onClick={() => openAdmission()}><Plus className="h-4 w-4" /> Nuevo ingreso</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: Users, tone: 'coral', label: 'Pacientes hospitalizados', value: inpatients.length, hint: `${inpatients.filter((a) => a.severity === 'crítico').length} críticos · ${inpatients.filter((a) => a.severity === 'observación').length} en observación` },
          { icon: Activity, tone: 'brand', label: 'Ocupación hospitalaria', value: `${occupancy}%`, hint: `${occupiedBeds.length} de ${beds.length} camas`, onClick: () => setTab('camas'), active: tab === 'camas' },
          { icon: BedDouble, tone: 'blue', label: 'Camas disponibles', value: availableBeds.length, hint: `${beds.filter((b) => b.status === 'limpieza').length} en limpieza · ${beds.filter((b) => b.status === 'reservada').length} reservada`, onClick: () => setTab('camas') },
          { icon: DoorOpen, tone: 'amber', label: 'Ingresos de hoy', value: admissionsToday.length, hint: `${state.discharges.length} altas en el historial`, onClick: () => setTab('historial') },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Tabs
            size="sm"
            active={tab}
            onChange={(id) => setTab(id as TabId)}
            tabs={[
              { id: 'pacientes', label: 'Pacientes', count: inpatients.length, icon: List },
              { id: 'camas', label: 'Mapa de camas', count: beds.length, icon: LayoutGrid },
              { id: 'historial', label: 'Historial', count: state.admissions.length, icon: CalendarClock },
            ]}
          />
          {tab !== 'camas' && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <SearchField value={query} onChange={setQuery} placeholder="Buscar paciente, cama, diagnóstico…" className="w-full sm:w-56" inputClassName="!h-9 !text-[12px]" />
              {tab === 'pacientes' && (
                <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value as 'todas' | Severity)} className="field-select !h-9 w-full sm:w-[160px] !text-[12px]">
                  <option value="todas">Todos los estados</option>
                  {SEVERITIES.map((s) => <option key={s} value={s}>{severityMeta[s].label}</option>)}
                </select>
              )}
            </div>
          )}
        </div>

        {tab === 'pacientes' && (
          <>
            <TableScroll>
              {patientsWithMeta.length === 0 ? (
                <EmptyState icon={BedDouble} title="No hay pacientes que coincidan" description="Ajuste el buscador o el filtro de estado clínico para ver otros pacientes hospitalizados." action={<button className="btn-secondary" onClick={() => { setQuery(''); setSeverityFilter('todas') }}>Limpiar filtros</button>} />
              ) : (
                <table className="table-base table-compact table-dense min-w-[820px] [&_tbody_td]:!py-1.5">
                  <thead>
                    <tr>
                      <th>Paciente</th>
                      <th>Ubicación y responsable</th>
                      <th>Diagnóstico de ingreso</th>
                      <th>Estancia</th>
                      <th>Estado clínico / cuenta</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientsPager.items.map(({ admission, patient, bed, doctor }) => {
                      const sev = severityMeta[admission.severity]
                      const totals = accountTotals(state.accountMovements, admission.id)
                      return (
                        <tr key={admission.id}>
                          <td>
                            <PatientInline patient={patient} size="sm" className="max-w-[195px]" subtitle={`${ageLabel(patient.birthDate)} · ${patient.sex} · ${patient.historyNumber}`} />
                          </td>
                          <td>
                            <p className="whitespace-nowrap text-[12px] font-semibold text-ink">{bed?.area} · {bed?.code}</p>
                            <p className="max-w-[170px] truncate text-[10.5px] font-medium text-muted">{doctor?.name}</p>
                          </td>
                          <td>
                            <p className="max-w-[195px] truncate text-[12px] font-semibold text-ink">{admission.diagnosis}</p>
                            <p className="max-w-[195px] truncate text-[10.5px] font-medium text-muted">CIE-10 {admission.cie10} · Dieta: {admission.diet}</p>
                          </td>
                          <td className="whitespace-nowrap">
                            <p className="text-[12px] font-semibold text-ink">Día {daysBetween(admission.admittedAt)}</p>
                            <p className="text-[10px] font-medium text-muted">desde {formatDate(admission.admittedAt, 'short')}</p>
                          </td>
                          <td>
                            <div className="flex flex-col items-start gap-1">
                              <Pill tone={sev.tone}>{sev.label}</Pill>
                              <span className={cn('text-[10px] font-medium', totals.balance > 0.005 ? 'text-coral-600' : 'text-brand-700')}>
                                {totals.balance > 0.005 ? `Saldo ${currency(totals.balance)}` : 'Cuenta al día'}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1.5">
                              <button onClick={() => setSelectedAdmissionId(admission.id)} className="btn-secondary btn-sm !px-2 !py-1.5 !text-[11px]">Ficha</button>
                              <button onClick={() => navigate(`/evoluciones?nueva=1&pacienteId=${patient.id}`)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800" title="Nueva evolución" aria-label={`Nueva evolución para ${patient.name}`}><Stethoscope className="h-3.5 w-3.5" /></button>
                              <button onClick={() => navigate(`/altas?nuevo=1&admissionId=${admission.id}`)} className="btn-primary btn-sm !px-2 !py-1.5 !text-[11px]"><DoorOpen className="h-3.5 w-3.5" /> Alta</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {patientsWithMeta.length > 0 && (
              <Pagination page={patientsPager.page} totalPages={patientsPager.totalPages} total={patientsPager.total} from={patientsPager.from} to={patientsPager.to} onPageChange={patientsPager.setPage} label="pacientes" />
            )}
          </>
        )}

        {tab === 'camas' && (
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto bg-[#fbfaf7] p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {(Object.keys(bedStatusMeta) as Bed['status'][]).map((status) => (
                  <span key={status} className="text-[10.5px] font-medium text-muted">
                    {bedStatusMeta[status].label} <span className="font-semibold text-ink-soft">{beds.filter((b) => b.status === status).length}</span>
                  </span>
                ))}
              </div>
              <p className="text-[11px] font-medium text-muted">Haga clic en una cama para cambiar su estado o iniciar un ingreso.</p>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              {groupedAreas.map((group) => (
                <section key={group.area} className="rounded-[20px] border border-line bg-white p-3.5">
                  <div className="mb-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-[14px] font-bold tracking-[-0.02em] text-ink">{group.area}</h3>
                      <span className="text-[10px] font-medium text-muted">Piso {group.floor} · S/ {dailyRates[group.area]} / día</span>
                    </div>
                    <p className="font-display text-[22px] font-bold leading-none tracking-[-0.04em] text-ink">{group.occupied}<span className="text-[13px] font-medium text-muted">/{group.beds.length}</span></p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {group.beds.map((bed) => {
                      const patient = bed.patientId ? state.patients.find((p) => p.id === bed.patientId) : undefined
                      const admission = bed.admissionId ? state.admissions.find((a) => a.id === bed.admissionId) : undefined
                      const status = bedStatusMeta[bed.status]
                      return (
                        <button
                          key={bed.id}
                          onClick={() => setBedModalId(bed.id)}
                          className={cn('flex min-h-[84px] flex-col rounded-xl border p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card', bedTone[bed.status].card)}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-semibold tracking-wide text-ink">{bed.code}</span>
                            <span className={cn('flex h-5 w-5 items-center justify-center rounded-md', bedTone[bed.status].icon)}><BedDouble className="h-3 w-3" /></span>
                          </div>
                          {patient && admission ? (
                            <div className="mt-1.5 min-w-0">
                              <p className="truncate text-[11.5px] font-semibold leading-tight text-ink">{patient.name.split(' ').slice(0, 2).join(' ')}</p>
                              <p className="mt-0.5 truncate text-[10px] font-medium text-ink-soft/75">{shortName(admission.diagnosis)}</p>
                              <span className={cn('mt-1 inline-block text-[9px] font-semibold', severityMeta[admission.severity].tone === 'red' ? 'text-red-700' : severityMeta[admission.severity].tone === 'amber' ? 'text-amber-700' : severityMeta[admission.severity].tone === 'blue' ? 'text-sky-700' : 'text-brand-700')}>
                                {severityMeta[admission.severity].label}
                              </span>
                            </div>
                          ) : (
                            <div className="mt-1.5 flex flex-1 flex-col justify-between">
                              <p className="text-[11px] font-semibold text-ink-soft/75">{status.label}</p>
                              <p className="text-[9.5px] font-medium text-muted/80">{bed.status === 'disponible' ? 'Lista para ingreso' : bed.status === 'limpieza' ? 'Higienización en curso' : 'Apartada para ingreso'}</p>
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}

        {tab === 'historial' && (
          <>
            <TableScroll>
              {historyRows.length === 0 ? (
                <EmptyState icon={Search} title="Sin resultados en el historial" description="Pruebe con otro nombre, diagnóstico o servicio." />
              ) : (
                <table className="table-base table-compact table-dense min-w-[880px] [&_th]:!px-2 [&_td]:!px-2">
                  <thead>
                    <tr>
                      <th>Paciente</th>
                      <th>Servicio y médico</th>
                      <th>Diagnóstico</th>
                      <th>Periodo</th>
                      <th>Estancia</th>
                      <th>Estado</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {historyPager.items.map(({ admission, patient, bed, doctor }) => {
                      const meta = admissionStatusMeta[admission.status]
                      return (
                        <tr key={admission.id}>
                          <td><PatientInline patient={patient} size="sm" subtitle={`${ageLabel(patient.birthDate)} · ${patient.historyNumber}`} /></td>
                          <td>
                            <p className="whitespace-nowrap text-[12px] font-semibold text-ink">{admission.service} · {bed?.code}</p>
                            <p className="whitespace-nowrap text-[10.5px] font-medium text-muted">{doctor?.name}</p>
                          </td>
                          <td>
                            <p className="max-w-[230px] truncate text-[12px] font-semibold text-ink">{admission.diagnosis}</p>
                            <p className="text-[10.5px] font-medium text-muted">CIE-10 {admission.cie10}</p>
                          </td>
                          <td className="whitespace-nowrap text-[11.5px] font-medium text-ink-soft">
                            {formatDate(admission.admittedAt, 'short')} → {admission.dischargedAt ? formatDate(admission.dischargedAt, 'short') : 'Actual'}
                          </td>
                          <td className="whitespace-nowrap text-[12px] font-semibold text-ink">{plural(daysBetween(admission.admittedAt, admission.dischargedAt ?? new Date()), 'día', 'días')}</td>
                          <td><Pill tone={meta.tone}>{meta.label}</Pill></td>
                          <td><button onClick={() => setSelectedAdmissionId(admission.id)} className="btn-ghost btn-sm whitespace-nowrap !px-2 !py-1.5">Ver ficha</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {historyRows.length > 0 && (
              <Pagination page={historyPager.page} totalPages={historyPager.totalPages} total={historyPager.total} from={historyPager.from} to={historyPager.to} onPageChange={historyPager.setPage} label="hospitalizaciones" />
            )}
          </>
        )}
      </ModuleWorkspace>

      {/* Detalle de hospitalización */}
      {selectedAdmission && (() => {
        const patient = state.patients.find((p) => p.id === selectedAdmission.patientId)
        const bed = state.beds.find((b) => b.id === selectedAdmission.bedId)
        const doctor = state.doctors.find((d) => d.id === selectedAdmission.doctorId)
        if (!patient) return null
        const sev = severityMeta[selectedAdmission.severity]
        const indicationList = state.indications.filter((i) => i.patientId === patient.id && i.status === 'activa')
        const evolutions = state.evolutions.filter((e) => e.patientId === patient.id).slice(0, 3)
        const lastVital = [...state.vitals].filter((v) => v.patientId === patient.id).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]
        const totals = accountTotals(state.accountMovements, selectedAdmission.id)
        const discharge = state.discharges.find((d) => d.admissionId === selectedAdmission.id)
        return (
          <Drawer
            open
            onClose={() => setSelectedAdmissionId(null)}
            size="xl"
            eyebrow={<div className="flex items-center gap-2"><span className="eyebrow text-brand-600">Ficha de hospitalización</span><Pill tone={sev.tone}>{sev.label}</Pill></div>}
            title={patient.name}
            subtitle={`${ageLabel(patient.birthDate)} · ${patient.sex} · DNI ${patient.dni} · ${patient.historyNumber}`}
            footer={
              <>
                <button className="btn-secondary" onClick={() => navigate(`/historias/${patient.id}`)}><FileHeart className="h-4 w-4" /> Historia clínica</button>
                <button className="btn-secondary" onClick={() => { setSelectedAdmissionId(null); navigate(`/evoluciones?nueva=1&pacienteId=${patient.id}`) }}><Stethoscope className="h-4 w-4" /> Nueva evolución</button>
                {selectedAdmission.status === 'hospitalizado' && (
                  <button className="btn-primary" onClick={() => { setSelectedAdmissionId(null); navigate(`/altas?nuevo=1&admissionId=${selectedAdmission.id}`) }}><DoorOpen className="h-4 w-4" /> Registrar alta</button>
                )}
              </>
            }
          >
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-line bg-[#fbfaf6] p-4 md:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Diagnóstico de ingreso</p>
                    <p className="mt-1.5 text-[16px] font-extrabold leading-snug text-ink">{selectedAdmission.diagnosis}</p>
                    <p className="mt-1 text-[12px] font-semibold text-muted">CIE-10 {selectedAdmission.cie10} · {selectedAdmission.service}</p>
                  </div>
                  <Pill tone={admissionStatusMeta[selectedAdmission.status].tone}>{admissionStatusMeta[selectedAdmission.status].label}</Pill>
                </div>
                <p className="mt-3 border-t border-line-soft pt-3 text-[12.5px] leading-relaxed text-ink-soft"><span className="font-bold text-ink">Motivo de ingreso:</span> {selectedAdmission.reason}</p>
              </div>

              <div className="rounded-2xl border border-line p-4 md:col-span-2">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="eyebrow">Seguimiento clínico</p>
                    <p className="mt-0.5 text-[13px] font-bold text-ink">Estado actual del paciente</p>
                  </div>
                  <span className="text-[11px] font-medium text-muted">El cambio se refleja en el mapa de camas y en enfermería.</span>
                </div>
                {selectedAdmission.status === 'hospitalizado' ? (
                  <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                    {SEVERITIES.map((severity) => {
                      const meta = severityMeta[severity]
                      const active = selectedAdmission.severity === severity
                      const hints: Record<Severity, string> = { estable: 'Sin riesgo inmediato', observación: 'Requiere vigilancia', recuperación: 'En franca mejoría', crítico: 'Monitoreo continuo' }
                      return (
                        <button
                          key={severity}
                          onClick={() => updateAdmissionSeverity(selectedAdmission.id, severity)}
                          className={cn(
                            'rounded-xl border px-3 py-2.5 text-left transition-all',
                            active ? 'border-brand-700 bg-brand-900 text-white shadow-[0_10px_22px_-14px_rgba(12,55,53,0.8)]' : 'border-line bg-white hover:border-brand-200 hover:bg-brand-50/50',
                          )}
                        >
                          <span className={cn('block text-[12px] font-semibold', active ? 'text-white' : 'text-ink')}>{meta.label}</span>
                          <span className={cn('mt-1 block text-[10.5px] font-medium', active ? 'text-brand-100/70' : 'text-muted')}>{hints[severity]}</span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl bg-[#fbfaf6] px-3.5 py-3 text-[12px] font-medium text-muted">Paciente egresado. El estado clínico ya no admite cambios.</p>
                )}
              </div>

              <div className="rounded-2xl border border-line p-4">
                <p className="eyebrow mb-2">Datos de la estancia</p>
                <div className="divide-y divide-line-soft">
                  <InfoRow label="Cama asignada" value={`${bed?.area} · ${bed?.code ?? '—'}`} />
                  <InfoRow label="Médico responsable" value={doctor?.name} />
                  <InfoRow label="Especialidad" value={doctor?.specialty} />
                  <InfoRow label="Ingreso" value={formatDateTime(selectedAdmission.admittedAt)} />
                  <InfoRow label="Estancia" value={selectedAdmission.dischargedAt ? plural(daysBetween(selectedAdmission.admittedAt, selectedAdmission.dischargedAt), 'día', 'días') : `${plural(daysBetween(selectedAdmission.admittedAt), 'día', 'días')} · ${parseDateKey(dateKey(selectedAdmission.admittedAt)).toLocaleDateString('es-PE', { weekday: 'short' })}`} />
                  <InfoRow label="Dieta" value={selectedAdmission.diet} />
                </div>
              </div>

              <div className="rounded-2xl border border-line p-4">
                <p className="eyebrow mb-2">Últimos signos vitales</p>
                {lastVital ? (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { label: 'Presión arterial', value: lastVital.pa, unit: 'mmHg' },
                        { label: 'Frec. cardíaca', value: lastVital.fc, unit: 'lpm' },
                        { label: 'Temperatura', value: lastVital.temp, unit: '°C' },
                        { label: 'SpO₂', value: lastVital.spo2, unit: '%' },
                      ].map((item) => (
                        <div key={item.label} className="rounded-xl bg-[#fbfaf6] px-3 py-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{item.label}</p>
                          <p className="mt-1 text-[17px] font-extrabold leading-none text-ink">{item.value} <span className="text-[10.5px] font-semibold text-muted">{item.unit}</span></p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-[10.5px] font-semibold text-muted">Registrado {formatDateTime(lastVital.date)} · {lastVital.by}</p>
                  </>
                ) : <p className="text-[12px] text-muted">Aún no hay registros de enfermería.</p>}
                <div className="mt-4 rounded-xl bg-brand-50/70 px-3.5 py-3">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-bold text-brand-800">Cuenta hospitalaria</span>
                    <span className="font-extrabold text-brand-900">{currency(totals.balance)}</span>
                  </div>
                  <Progress value={pct(totals.paid, totals.charges || 1)} tone="brand" className="mt-2 h-1.5" />
                  <p className="mt-1.5 text-[10.5px] font-semibold text-brand-700/75">Cargos {currency(totals.charges)} · Pagos {currency(totals.paid)}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-line p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="eyebrow">Indicaciones médicas activas</p>
                  <span className="text-[11px] font-semibold text-brand-700">{indicationList.length}</span>
                </div>
                <ul className="space-y-2">
                  {indicationList.slice(0, 5).map((ind) => (
                    <li key={ind.id} className="flex items-start gap-2.5 rounded-xl bg-[#fbfaf6] px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold leading-snug text-ink">{ind.medication}</p>
                        <p className="text-[10.5px] font-semibold text-muted">{ind.dose} · {ind.route} · {ind.frequency}</p>
                      </div>
                    </li>
                  ))}
                  {indicationList.length === 0 && <li className="text-[12px] text-muted">Sin indicaciones activas registradas.</li>}
                </ul>
              </div>

              <div className="rounded-2xl border border-line p-4 md:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                  <p className="eyebrow">Evoluciones recientes</p>
                  <button className="btn-secondary btn-sm !h-7 !px-2.5 !py-1 !text-[10.5px]" onClick={() => { setSelectedAdmissionId(null); navigate('/evoluciones') }}>Ver todas <ChevronRight className="h-3.5 w-3.5" /></button>
                </div>
                <div className="space-y-2.5">
                  {evolutions.map((ev) => {
                    const meta = evolutionTypeMeta[ev.type]
                    return (
                      <div key={ev.id} className="flex gap-3 rounded-xl bg-[#fbfaf6] p-3.5">
                        <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border', toneSoft[meta.tone])}><Stethoscope className="h-4 w-4" /></span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Pill tone={meta.tone}>{meta.label}</Pill>
                            <span className="text-[10.5px] font-semibold text-muted">{formatDateTime(ev.date)}</span>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-ink-soft">{ev.assessment}</p>
                        </div>
                      </div>
                    )
                  })}
                  {evolutions.length === 0 && <p className="text-[12px] text-muted">Aún no hay evoluciones registradas.</p>}
                </div>
              </div>

              {discharge && (
                <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4 md:col-span-2">
                  <div className="flex items-center gap-2 text-brand-800"><CheckCircle2 className="h-4 w-4" /><p className="text-[12.5px] font-extrabold">Alta médica registrada · {formatDate(discharge.date)}</p></div>
                  <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">{discharge.diagnosis} · Responsable: {discharge.responsible} ({discharge.relationship}) · Cuenta {discharge.accountClosed ? 'cerrada' : 'pendiente'} por {currency(discharge.totalAccount)}.</p>
                </div>
              )}
            </div>
          </Drawer>
        )
      })()}

      {/* Gestión de cama */}
      <Modal
        open={!!selectedBed}
        onClose={() => setBedModalId(null)}
        size="md"
        icon={BedDouble}
        eyebrow={selectedBed ? `${selectedBed.area} · Piso ${selectedBed.floor}` : undefined}
        title={selectedBed ? `Cama ${selectedBed.code}` : 'Cama'}
        description={selectedBed ? `Tarifa diaria referencial: ${currency(dailyRates[selectedBed.area])}.` : undefined}
        footer={
          selectedBed ? (
            selectedBed.status === 'ocupada' ? (
              <>
                <button className="btn-secondary" onClick={() => setBedModalId(null)}>Cerrar</button>
                {selectedBed.patientId && (
                  <button className="btn-primary" onClick={() => { const id = selectedBed.admissionId ?? null; setBedModalId(null); if (id) setSelectedAdmissionId(id) }}>
                    Ver ficha del paciente <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </>
            ) : (
              <>
                <button className="btn-secondary" onClick={() => setBedModalId(null)}>Cerrar</button>
                <button className="btn-primary" onClick={() => { const bedId = selectedBed.id; setBedModalId(null); openAdmission({ bedId }) }}>
                  <Plus className="h-4 w-4" /> Iniciar ingreso en esta cama
                </button>
              </>
            )
          ) : null
        }
      >
        {selectedBed && (
          <div className="space-y-4">
            <div className={cn('rounded-2xl border p-4', bedTone[selectedBed.status].card)}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">Estado actual</p>
                  <p className="mt-0.5 text-[17px] font-extrabold text-ink">{bedStatusMeta[selectedBed.status].label}</p>
                </div>
                <span className={cn('flex h-11 w-11 items-center justify-center rounded-2xl', bedTone[selectedBed.status].icon)}><BedDouble className="h-5 w-5" /></span>
              </div>
              {selectedBed.status === 'ocupada' && bedPatient && (
                <div className="mt-4 flex items-center gap-3 rounded-xl bg-white/75 p-3">
                  <Avatar name={bedPatient.name} tone={bedPatient.avatarTone} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-extrabold text-ink">{bedPatient.name}</p>
                    <p className="text-[11px] text-muted">{bedPatient.historyNumber} · {state.admissions.find((a) => a.id === selectedBed.admissionId)?.diagnosis ?? 'Paciente hospitalizado'}</p>
                  </div>
                </div>
              )}
            </div>

            {selectedBed.status !== 'ocupada' && (
              <div>
                <p className="field-label">Cambiar disponibilidad de la cama</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(['disponible', 'limpieza', 'reservada'] as Bed['status'][]).map((status) => {
                    const active = selectedBed.status === status
                    return (
                      <button
                        key={status}
                        disabled={active}
                        onClick={() => { setBedStatus(selectedBed.id, status); setBedModalId(null) }}
                        className={cn('rounded-xl border px-3 py-3 text-left transition', active ? 'border-brand-300 bg-brand-50/60 opacity-70' : 'border-line bg-white hover:border-brand-200 hover:bg-brand-50/40')}
                      >
                        <span className="block text-[12px] font-extrabold text-ink">{bedStatusMeta[status].label}</span>
                        <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{status === 'disponible' ? 'Lista para asignar' : status === 'limpieza' ? 'Higienización pendiente' : 'Apartada para un ingreso'}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-3 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
                  <Filter className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Las camas en limpieza o reservadas no aparecen como disponibles en el formulario de ingreso.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Nuevo ingreso */}
      <Modal
        open={admissionOpen}
        onClose={() => setAdmissionOpen(false)}
        size="xl"
        icon={BedDouble}
        eyebrow="Hospitalización"
        title="Registrar nuevo ingreso"
        description="Al confirmar, la cama queda ocupada y se abre la cuenta hospitalaria del paciente."
        footer={
          <>
            <button className="btn-secondary" onClick={() => setAdmissionOpen(false)}>Cancelar</button>
            <button type="submit" form="admission-form" className="btn-primary"><CheckCircle2 className="h-4 w-4" /> Confirmar ingreso</button>
          </>
        }
      >
        <form id="admission-form" onSubmit={handleAdmit} className="space-y-4">
          <div>
            <p className="eyebrow mb-2 text-brand-600">Datos del ingreso</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Paciente" required>
                <PatientSearchSelect
                  patients={freePatients}
                  value={draft.patientId}
                  onChange={(patientId) => setDraft({ ...draft, patientId })}
                  required
                  placeholder="Seleccione un paciente…"
                />
              </FormField>
              <FormField label="Cama disponible" required hint="Solo disponibles o reservadas.">
                <select required value={draft.bedId} onChange={(e) => setDraft({ ...draft, bedId: e.target.value })} className="field-select">
                  <option value="">Seleccione una cama…</option>
                  {availableForSelect.map((b) => <option key={b.id} value={b.id}>{b.area} · {b.code} (Piso {b.floor}) · {currency(dailyRates[b.area])}/día</option>)}
                </select>
              </FormField>
              <FormField label="Médico responsable" required>
                <select
                  required
                  value={draft.doctorId}
                  onChange={(e) => {
                    const doctor = state.doctors.find((d) => d.id === e.target.value)
                    setDraft({ ...draft, doctorId: e.target.value, service: doctor?.specialty ?? draft.service })
                  }}
                  className="field-select"
                >
                  <option value="">Seleccione un médico…</option>
                  {state.doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
                </select>
              </FormField>
              <FormField label="Diagnóstico de ingreso" required>
                <input required value={draft.diagnosis} onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })} className="field-input" placeholder="Ej. Neumonía adquirida en la comunidad" />
              </FormField>
              <FormField label="Código CIE-10" required>
                <input required value={draft.cie10} onChange={(e) => setDraft({ ...draft, cie10: e.target.value })} className="field-input uppercase" placeholder="Ej. J18.9" maxLength={10} />
              </FormField>
              <FormField label="Estado inicial" required>
                <select value={draft.severity} onChange={(e) => setDraft({ ...draft, severity: e.target.value as Severity })} className="field-select">
                  {SEVERITIES.map((s) => <option key={s} value={s}>{severityMeta[s].label}</option>)}
                </select>
              </FormField>
            </div>
          </div>

          <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más detalles clínicos (opcional)" hint="servicio, dieta y motivo de ingreso">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Servicio clínico" hint="Se completa con la especialidad del médico.">
                <input value={draft.service} onChange={(e) => setDraft({ ...draft, service: e.target.value })} className="field-input" placeholder="Ej. Medicina General" />
              </FormField>
              <FormField label="Dieta" hint="Por defecto: normocalórica.">
                <input value={draft.diet} onChange={(e) => setDraft({ ...draft, diet: e.target.value })} className="field-input" placeholder="Normocalórica" />
              </FormField>
              <FormField label="Resumen clínico / motivo de ingreso" className="sm:col-span-2" hint="Opcional. Si queda vacío se usa el diagnóstico.">
                <textarea rows={2} value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} className="field-textarea" placeholder="Describa el cuadro clínico que motiva la hospitalización…" />
              </FormField>
            </div>
          </FormExtra>

          <div className="flex items-start gap-2.5 rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-2.5">
            <HeartPulse className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
            <p className="text-[11.5px] leading-snug text-brand-900/80">
              <span className="font-semibold">Flujo conectado:</span> habilita evolución médica, hoja de enfermería, cargos de habitación y alta.
            </p>
          </div>
        </form>
      </Modal>
    </ModulePage>
  )
}
