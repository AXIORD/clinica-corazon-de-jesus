import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, BedDouble, CheckCircle2, FileHeart, Plus, Search, UserPlus, Users, X,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { Insurer, Sex } from '../types'
import { ageLabel, dateKey, formatDate, plural, relativeDay } from '../lib/utils'
import { insurerTone, severityMeta } from '../lib/status'
import {
  Avatar, EmptyState, FormField, FormExtra, Modal, Pill, SearchField, Segmented,
} from '../components/ui'
import { DateField } from '../components/DateField'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'

const INSURERS: Insurer[] = ['SIS', 'EsSalud', 'Particular', 'EPS', 'Sanidad']
const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']
const ANTECEDENT_TYPES = ['Cardiovascular', 'Endocrino', 'Respiratorio', 'Digestivo', 'Traumatológico', 'Ginecoobstétrico', 'Alérgico', 'Infeccioso', 'Tóxico', 'Otro']

interface NewPatientForm {
  name: string; dni: string; birthDate: string; sex: Sex; phone: string; email: string; address: string; bloodType: string;
  insurer: Insurer; emergencyName: string; emergencyPhone: string; emergencyRelationship: string; allergies: string;
}

const emptyPatientForm: NewPatientForm = {
  name: '', dni: '', birthDate: '', sex: 'Femenino', phone: '', email: '', address: '', bloodType: 'O+', insurer: 'SIS',
  emergencyName: '', emergencyPhone: '', emergencyRelationship: 'Familiar', allergies: '',
}

interface AntecedentRow { id: string; type: string; description: string; year: string }

export function Patients() {
  const { state, addPatient } = useClinic()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [insurerFilter, setInsurerFilter] = useState<'Todos' | Insurer>('Todos')
  const [statusFilter, setStatusFilter] = useState<'todos' | 'hospitalizados' | 'ambulatorios' | 'con_alergias'>('todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<NewPatientForm>(emptyPatientForm)
  const [allergiesText, setAllergiesText] = useState('')
  const [antecedents, setAntecedents] = useState<AntecedentRow[]>([])
  const [showMore, setShowMore] = useState(false)

  useEffect(() => {
    if (searchParams.get('nuevo') !== '1') return
    setForm(emptyPatientForm)
    setAllergiesText('')
    setAntecedents([])
    setShowMore(false)
    setModalOpen(true)
    const next = new URLSearchParams(searchParams)
    next.delete('nuevo')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  const activeAdmissionFor = (patientId: string) => state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado')

  const lastAttentionFor = (patientId: string) => {
    const dates: string[] = []
    state.evolutions.filter((e) => e.patientId === patientId).forEach((e) => dates.push(e.date))
    state.appointments.filter((a) => a.patientId === patientId && ['atendida', 'en_espera'].includes(a.status)).forEach((a) => dates.push(a.attendedAt ?? a.checkedInAt ?? `${a.date}T${a.time}:00`))
    state.admissions.filter((a) => a.patientId === patientId).forEach((a) => dates.push(a.admittedAt))
    state.labOrders.filter((o) => o.patientId === patientId).forEach((o) => dates.push(o.date))
    if (dates.length === 0) return null
    return dates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0]
  }

  const rows = useMemo(() => {
    return state.patients
      .map((patient) => {
        const admission = activeAdmissionFor(patient.id)
        const bed = admission ? state.beds.find((b) => b.id === admission.bedId) : undefined
        const last = lastAttentionFor(patient.id)
        return { patient, admission, bed, last }
      })
      .filter(({ patient, admission }) => {
        const q = query.trim().toLowerCase()
        const matchesQuery = !q || `${patient.name} ${patient.dni} ${patient.historyNumber} ${patient.phone} ${patient.email}`.toLowerCase().includes(q)
        const matchesInsurer = insurerFilter === 'Todos' || patient.insurer === insurerFilter
        const matchesStatus = statusFilter === 'todos'
          || (statusFilter === 'hospitalizados' ? !!admission : statusFilter === 'ambulatorios' ? !admission : patient.allergies.length > 0)
        return matchesQuery && matchesInsurer && matchesStatus
      })
      .sort((a, b) => a.patient.name.localeCompare(b.patient.name))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.patients, state.admissions, state.beds, state.evolutions, state.appointments, state.labOrders, query, insurerFilter, statusFilter])

  const hospitalizedCount = state.admissions.filter((a) => a.status === 'hospitalizado').length
  const allergyCount = state.patients.filter((p) => p.allergies.length > 0).length
  const withAntecedents = state.patients.filter((p) => p.antecedents.length > 0).length
  const pager = usePagination(rows, 10, `${query}|${insurerFilter}|${statusFilter}`)

  const dniTaken = form.dni.length === 8 && state.patients.some((patient) => patient.dni === form.dni)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (dniTaken) return
    const patient = addPatient({
      name: form.name.trim(), dni: form.dni.trim(), birthDate: form.birthDate, sex: form.sex, phone: form.phone.trim(), email: form.email.trim(),
      address: form.address.trim(), bloodType: form.bloodType, insurer: form.insurer,
      emergencyName: form.emergencyName.trim(), emergencyPhone: form.emergencyPhone.trim(), emergencyRelationship: form.emergencyRelationship,
      allergies: allergiesText.split(',').map((a) => a.trim()).filter(Boolean),
      antecedents: antecedents.filter((a) => a.description.trim()).map((a, index) => ({ id: `ant-${Date.now()}-${index}`, type: a.type, description: a.description.trim(), year: a.year.trim() || undefined })),
    })
    setModalOpen(false)
    navigate(`/historias/${patient.id}`)
  }

  return (
    <ModulePage>
      <ModuleHeader
        title="Historias clínicas"
        description="Padrón de pacientes e historial clínico completo."
        actions={
          <>
            <button className="btn-secondary" onClick={() => navigate('/agenda?nueva=1')}>Agendar cita</button>
            <button className="btn-primary" onClick={() => { setForm(emptyPatientForm); setAllergiesText(''); setAntecedents([]); setShowMore(false); setModalOpen(true) }}>
              <UserPlus className="h-4 w-4" /> Registrar paciente
            </button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: Users, tone: 'brand', label: 'Pacientes registrados', value: state.patients.length, hint: 'padrón único' },
          { icon: BedDouble, tone: 'coral', label: 'Pacientes hospitalizados', value: hospitalizedCount, hint: 'con historia activa' },
          { icon: AlertTriangle, tone: 'amber', label: 'Pacientes con alergias', value: allergyCount, hint: 'alertas en cada atención', onClick: () => setStatusFilter('con_alergias') },
          { icon: FileHeart, tone: 'blue', label: 'Con antecedentes registrados', value: withAntecedents, hint: `de ${state.patients.length} historias` },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-2 sm:px-4">
          <SearchField value={query} onChange={setQuery} placeholder="Buscar paciente, DNI o historia…" className="w-full sm:w-64" inputClassName="!h-9 !text-[12px]" />
          <select value={insurerFilter} onChange={(e) => setInsurerFilter(e.target.value as 'Todos' | Insurer)} className="field-select !h-9 w-full sm:w-[150px] !text-[12px]">
            <option value="Todos">Todos los seguros</option>
            {INSURERS.map((ins) => <option key={ins} value={ins}>{ins}</option>)}
          </select>
          <div className="ml-auto min-w-0">
            <Segmented
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'todos', label: `Todos (${state.patients.length})` },
                { value: 'hospitalizados', label: `Hospitalizados (${hospitalizedCount})` },
                { value: 'ambulatorios', label: 'Ambulatorios' },
                { value: 'con_alergias', label: `Con alergias (${allergyCount})` },
              ]}
            />
          </div>
        </div>

        <TableScroll>
          {rows.length === 0 ? (
            <EmptyState icon={Search} title="No encontramos pacientes" description="Pruebe con otro nombre, documento o ajuste los filtros de seguro y estado." action={<button className="btn-secondary" onClick={() => { setQuery(''); setInsurerFilter('Todos'); setStatusFilter('todos') }}>Limpiar filtros</button>} />
          ) : (
            <table className="table-base table-compact table-dense min-w-[820px]">
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>Seguro</th>
                  <th>Contacto</th>
                  <th>Estado actual</th>
                  <th>Alertas clínicas</th>
                  <th>Última atención</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pager.items.map(({ patient, admission, bed, last }) => (
                  <tr key={patient.id} className="cursor-pointer" onClick={() => navigate(`/historias/${patient.id}`)}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={patient.name} tone={patient.avatarTone} size="sm" />
                        <div className="min-w-0">
                          <p className="max-w-[210px] truncate text-[12px] font-semibold text-ink">{patient.name}</p>
                          <p className="max-w-[230px] truncate text-[10.5px] font-medium text-muted">{patient.historyNumber} · {ageLabel(patient.birthDate)} · {patient.sex} · {patient.bloodType}</p>
                        </div>
                      </div>
                    </td>
                    <td><Pill tone={insurerTone[patient.insurer]}>{patient.insurer}</Pill></td>
                    <td>
                      <p className="whitespace-nowrap text-[11.5px] font-semibold text-ink">{patient.phone}</p>
                      <p className="max-w-[165px] truncate text-[10.5px] font-medium text-muted">{patient.email}</p>
                    </td>
                    <td>
                      {admission ? (
                        <div className="flex flex-col items-start gap-0.5">
                          <Pill tone={severityMeta[admission.severity].tone}>Hospitalizado · {severityMeta[admission.severity].label}</Pill>
                          <span className="text-[10px] font-medium text-muted">{bed?.area} · {bed?.code}</span>
                        </div>
                      ) : <Pill tone="neutral">Ambulatorio</Pill>}
                    </td>
                    <td>
                      <div className="flex max-w-[190px] flex-wrap gap-1">
                        {patient.allergies.length > 0 ? patient.allergies.map((a) => (
                          <span key={a} className="inline-flex items-center gap-1 text-[10px] font-semibold text-coral-700"><AlertTriangle className="h-2.5 w-2.5" /> {a}</span>
                        )) : <span className="text-[10.5px] font-medium text-muted">Sin alergias</span>}
                        {patient.antecedents.length > 0 && <span className="text-[10px] font-medium text-muted">{plural(patient.antecedents.length, 'antecedente', 'antecedentes')}</span>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      {last ? (
                        <>
                          <p className="text-[11.5px] font-semibold text-ink">{relativeDay(last)}</p>
                          <p className="text-[10px] font-medium text-muted">{formatDate(last)}</p>
                        </>
                      ) : <span className="text-[10.5px] font-medium text-muted">Sin atenciones</span>}
                    </td>
                    <td>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-muted"><ArrowRight className="h-3.5 w-3.5" /></span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </TableScroll>
        {rows.length > 0 && (
          <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} from={pager.from} to={pager.to} onPageChange={pager.setPage} label="historias clínicas" />
        )}
      </ModuleWorkspace>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="2xl"
        icon={UserPlus}
        eyebrow="Historias clínicas"
        title="Registrar nuevo paciente"
        description="Solo lo esencial: el resto puede completarse después. La historia se asigna automáticamente."
        footer={
          <>
            <button className="btn-secondary" onClick={() => setModalOpen(false)}>Cancelar</button>
            <button type="submit" form="new-patient-form" className="btn-primary" disabled={dniTaken}><CheckCircle2 className="h-4 w-4" /> Crear historia clínica</button>
          </>
        }
      >
        <form id="new-patient-form" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="eyebrow mb-2 text-brand-600">Datos principales</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <FormField label="Nombres y apellidos" required className="sm:col-span-2">
                <input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field-input" placeholder="Ej. María Elena Rojas Paredes" />
              </FormField>
              <FormField label="DNI" required error={dniTaken ? 'Ya existe un paciente con este DNI.' : undefined}>
                <input required aria-invalid={dniTaken || undefined} value={form.dni} onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, '').slice(0, 8) })} className="field-input" placeholder="8 dígitos" pattern="\d{8}" title="Ingrese 8 dígitos" />
              </FormField>
              <FormField label="Fecha de nacimiento" required>
                <DateField value={form.birthDate} onChange={(birthDate) => setForm({ ...form, birthDate })} required max={dateKey()} quick={['today']} ariaLabel="Fecha de nacimiento" placeholder="Seleccione fecha" />
              </FormField>
              <FormField label="Sexo" required>
                <select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value as Sex })} className="field-select">
                  <option value="Femenino">Femenino</option>
                  <option value="Masculino">Masculino</option>
                </select>
              </FormField>
              <FormField label="Teléfono / celular" required>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field-input" placeholder="Ej. 987 654 321" />
              </FormField>
              <FormField label="Seguro / financiador" required>
                <select value={form.insurer} onChange={(e) => setForm({ ...form, insurer: e.target.value as Insurer })} className="field-select">
                  {INSURERS.map((ins) => <option key={ins} value={ins}>{ins}</option>)}
                </select>
              </FormField>
              <FormField label="Alergias" hint="Sepárelas con comas.">
                <input value={allergiesText} onChange={(e) => setAllergiesText(e.target.value)} className="field-input" placeholder="Ej. Penicilina" />
              </FormField>
            </div>
          </div>

          <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más datos del paciente (opcional)" hint="correo, dirección, grupo sanguíneo, contacto de emergencia y antecedentes">
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <FormField label="Correo electrónico" className="sm:col-span-2">
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field-input" placeholder="paciente@correo.com" />
                </FormField>
                <FormField label="Grupo sanguíneo">
                  <select value={form.bloodType} onChange={(e) => setForm({ ...form, bloodType: e.target.value })} className="field-select">
                    {BLOOD_TYPES.map((bt) => <option key={bt} value={bt}>{bt}</option>)}
                  </select>
                </FormField>
                <FormField label="Dirección" className="sm:col-span-2 lg:col-span-2">
                  <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="field-input" placeholder="Calle, número, distrito, provincia" />
                </FormField>
                <FormField label="Contacto de emergencia">
                  <input value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} className="field-input" placeholder="Nombre completo" />
                </FormField>
                <FormField label="Teléfono de emergencia">
                  <input value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} className="field-input" placeholder="Ej. 987 111 222" />
                </FormField>
              </div>
              <FormField label="Parentesco del contacto de emergencia">
                <input value={form.emergencyRelationship} onChange={(e) => setForm({ ...form, emergencyRelationship: e.target.value })} className="field-input" placeholder="Ej. Madre, hermano, cónyuge" />
              </FormField>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="field-label !mb-0">Antecedentes médicos</span>
                  <button type="button" onClick={() => setAntecedents((prev) => [...prev, { id: `row-${Date.now()}`, type: 'Cardiovascular', description: '', year: '' }])} className="btn-secondary btn-sm !h-7 !px-2.5 !py-1 !text-[10.5px]">
                    <Plus className="h-3.5 w-3.5" /> Agregar antecedente
                  </button>
                </div>
                {antecedents.length === 0 && <p className="rounded-xl border border-dashed border-line bg-[#fbfaf7] px-3.5 py-2.5 text-[11.5px] font-semibold text-muted">Sin antecedentes agregados. Puede completarlos ahora o más adelante.</p>}
                <div className="space-y-2">
                  {antecedents.map((row, index) => (
                    <div key={row.id} className="grid gap-2 rounded-xl border border-line bg-[#fbfaf7] p-2 sm:grid-cols-[150px_1fr_86px_32px]">
                      <select value={row.type} onChange={(e) => setAntecedents((prev) => prev.map((r) => (r.id === row.id ? { ...r, type: e.target.value } : r)))} className="field-select !h-8 !text-[11.5px]">
                        {ANTECEDENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <input value={row.description} onChange={(e) => setAntecedents((prev) => prev.map((r) => (r.id === row.id ? { ...r, description: e.target.value } : r)))} className="field-input !h-8 !text-[11.5px]" placeholder={`Descripción del antecedente ${index + 1}`} />
                      <input value={row.year} onChange={(e) => setAntecedents((prev) => prev.map((r) => (r.id === row.id ? { ...r, year: e.target.value.replace(/\D/g, '').slice(0, 4) } : r)))} className="field-input !h-8 !text-[11.5px]" placeholder="Año" />
                      <button type="button" aria-label="Quitar antecedente" onClick={() => setAntecedents((prev) => prev.filter((r) => r.id !== row.id))} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-coral-50 hover:text-coral-700"><X className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </FormExtra>
        </form>
      </Modal>
    </ModulePage>
  )
}
