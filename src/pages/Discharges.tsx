import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, ArrowRight, BedDouble, CalendarDays, Check, CheckCircle2, ChevronRight, ClipboardCheck,
  DoorOpen, FileHeart, Info, Pill as PillIcon, Plus, Search, Trash2, Wallet,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { Admission, PrescriptionItem } from '../types'
import { accountTotals } from '../data/operations'
import { ageLabel, cn, currency, dateKey, daysBetween, formatDate, formatDateTime, formatTime, parseDateKey, pct, plural } from '../lib/utils'
import { prescriptionStatusMeta, severityMeta } from '../lib/status'
import {
  Avatar, Drawer, EmptyState, FormField, InfoRow, Modal, Pill, Progress, SearchField, Tabs,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { PatientInline } from '../components/PatientInline'
import { PatientSearchSelect } from '../components/SearchSelect'

type DischargeTab = 'estancia' | 'altas'

const STEP_LABELS = ['Paciente', 'Resumen clínico', 'Indicaciones y receta', 'Cierre y egreso']

function buildSummary(admission: Admission, patientName: string, age: string, doctorName: string, evolutionCount: number) {
  const ingreso = formatDate(admission.admittedAt, 'long')
  return `Paciente de ${age} (${patientName}) ingresó el ${ingreso} con diagnóstico de ${admission.diagnosis} (CIE-10 ${admission.cie10}), presentando ${admission.reason.replace(/\.$/, '').toLowerCase()}. Durante la hospitalización recibió manejo por el servicio de ${admission.service} a cargo de ${doctorName}, con ${plural(evolutionCount, 'nota', 'notas')} de evolución médica y evolución clínica favorable. Al momento del egreso el paciente se encuentra estable, con adecuada tolerancia a la vía oral y sin signos de alarma. Se brindaron indicaciones posteriores al alta y signos de alarma al paciente y a su familiar responsable.`
}

const defaultIndications = (admission: Admission) => [
  `Mantener dieta ${admission.diet.toLowerCase()} durante los próximos 7 días.`,
  'Cumplir el tratamiento indicado en la receta médica y no suspenderlo sin indicación médica.',
  `Acudir a control por consultorio de ${admission.service} en 7 días.`,
  'Acudir a emergencia si presenta fiebre, dolor intenso, dificultad respiratoria o empeoramiento de los síntomas.',
]

interface RxRow extends PrescriptionItem {
  key: string
}

interface WizardDraft {
  step: number
  admissionId: string
  doctorId: string
  diagnosis: string
  cie10: string
  summary: string
  indicationsText: string
  rxItems: RxRow[]
  responsible: string
  relationship: string
  accountClosed: boolean
}

const emptyDraft: WizardDraft = {
  step: 0, admissionId: '', doctorId: '', diagnosis: '', cie10: '', summary: '', indicationsText: '', rxItems: [], responsible: '', relationship: 'Familiar', accountClosed: false,
}

function DischargeWizard({ open, onClose, prefillAdmissionId, onCompleted }: {
  open: boolean; onClose: () => void; prefillAdmissionId?: string; onCompleted: () => void
}) {
  const { state, completeDischarge, pushToast } = useClinic()
  const [draft, setDraft] = useState<WizardDraft>(emptyDraft)
  const activeInpatients = state.admissions.filter((a) => a.status === 'hospitalizado')

  const buildDraftFor = (admissionId: string, step = 1): WizardDraft => {
    const admission = state.admissions.find((a) => a.id === admissionId)
    if (!admission) return { ...emptyDraft, step: 0 }
    const patient = state.patients.find((p) => p.id === admission.patientId)
    const doctor = state.doctors.find((d) => d.id === admission.doctorId)
    const evolutionsCount = state.evolutions.filter((e) => e.patientId === admission.patientId).length
    return {
      step, admissionId, doctorId: admission.doctorId, diagnosis: admission.diagnosis, cie10: admission.cie10,
      summary: patient ? buildSummary(admission, patient.name, ageLabel(patient.birthDate), doctor?.name ?? 'el equipo médico', evolutionsCount) : '',
      indicationsText: defaultIndications(admission).join('\n'), rxItems: [], responsible: patient?.emergencyContact.name ?? '', relationship: patient?.emergencyContact.relationship ?? 'Familiar', accountClosed: false,
    }
  }

  useEffect(() => {
    if (!open) return
    setDraft(prefillAdmissionId && state.admissions.some((a) => a.id === prefillAdmissionId && a.status === 'hospitalizado') ? buildDraftFor(prefillAdmissionId, 1) : { ...emptyDraft })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefillAdmissionId])

  const admission = state.admissions.find((a) => a.id === draft.admissionId)
  const patient = admission ? state.patients.find((p) => p.id === admission.patientId) : undefined
  const doctor = admission ? state.doctors.find((d) => d.id === admission.doctorId) : undefined
  const bed = admission ? state.beds.find((b) => b.id === admission.bedId) : undefined
  const totals = admission ? accountTotals(state.accountMovements, admission.id) : null
  const activeIndications = patient ? state.indications.filter((i) => i.patientId === patient.id && i.status === 'activa') : []

  const validateStep = (nextStep: number) => {
    if (nextStep > draft.step) {
      if (draft.step === 0 && !draft.admissionId) {
        pushToast({ title: 'Seleccione un paciente hospitalizado', variant: 'error' })
        return false
      }
      if (draft.step === 1 && (!draft.diagnosis.trim() || !draft.cie10.trim() || !draft.summary.trim())) {
        pushToast({ title: 'Complete el resumen clínico', description: 'El diagnóstico de egreso, código CIE-10 y resumen de hospitalización son obligatorios.', variant: 'error' })
        return false
      }
      if (draft.step === 2) {
        const invalidRx = draft.rxItems.some((item) => !item.medication.trim() || !item.dose.trim() || !item.frequency.trim() || item.quantity <= 0)
        if (invalidRx) {
          pushToast({ title: 'Complete los datos de la receta', description: 'Revise medicamento, dosis, frecuencia y cantidad de cada ítem.', variant: 'error' })
          return false
        }
      }
    }
    setDraft((prev) => ({ ...prev, step: nextStep }))
    return true
  }

  const updateRx = (key: string, patch: Partial<RxRow>) => setDraft((prev) => ({ ...prev, rxItems: prev.rxItems.map((item) => (item.key === key ? { ...item, ...patch } : item)) }))

  const addRxRow = () => setDraft((prev) => ({ ...prev, rxItems: [...prev.rxItems, { key: `rx-row-${Date.now()}`, id: `rxi-${Date.now()}`, medication: '', presentation: 'Tableta', dose: '1 tableta', frequency: 'c/24 h', duration: '7 días', quantity: 7 }] }))

  const removeRxRow = (key: string) => setDraft((prev) => ({ ...prev, rxItems: prev.rxItems.filter((item) => item.key !== key) }))

  const canFinish = !!draft.admissionId && !!draft.doctorId && !!draft.diagnosis.trim() && !!draft.cie10.trim() && !!draft.summary.trim() && !!draft.responsible.trim() && !!draft.relationship.trim() && draft.accountClosed

  const finish = () => {
    if (!admission || !canFinish) {
      pushToast({ title: 'Falta completar el cierre administrativo', description: 'Indique el responsable del paciente y marque la conformidad de la cuenta.', variant: 'error' })
      return
    }
    const ok = completeDischarge({
      admissionId: admission.id, doctorId: draft.doctorId, diagnosis: draft.diagnosis.trim(), cie10: draft.cie10.trim().toUpperCase(), summary: draft.summary.trim(),
      indications: draft.indicationsText.split('\n').map((line) => line.trim()).filter(Boolean),
      prescriptionItems: draft.rxItems.map((item) => ({ id: item.id, medication: item.medication.trim(), presentation: item.presentation.trim() || 'Tableta', dose: item.dose.trim(), frequency: item.frequency.trim(), duration: item.duration.trim() || 'Según indicación', quantity: Number(item.quantity) || 0 })),
      responsible: draft.responsible.trim(), relationship: draft.relationship.trim(), accountClosed: draft.accountClosed,
    })
    if (ok) {
      onClose()
      onCompleted()
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      icon={DoorOpen}
      eyebrow="Alta y egreso hospitalario"
      title="Registrar alta médica y cierre de egreso"
      description="Complete el alta y el cierre administrativo. La cama pasa a limpieza y la receta queda disponible en farmacia."
      footer={
        <>
          <button className="btn-ghost mr-auto" onClick={onClose}>Cancelar</button>
          {draft.step > 0 && (
            <button className="btn-secondary" onClick={() => setDraft((prev) => ({ ...prev, step: Math.max(0, prev.step - 1) }))}><ArrowLeft className="h-4 w-4" /> Atrás</button>
          )}
          {draft.step < 3 ? (
            <button className="btn-primary" onClick={() => validateStep(draft.step + 1)}>Continuar <ArrowRight className="h-4 w-4" /></button>
          ) : (
            <button className="btn-primary" onClick={finish} disabled={!canFinish}><CheckCircle2 className="h-4 w-4" /> Registrar alta y egreso</button>
          )}
        </>
      }
    >
      <div className="mb-4">
        <div className="flex items-center">
          {STEP_LABELS.map((label, index) => {
            const done = index < draft.step
            const active = index === draft.step
            return (
              <div key={label} className={cn('flex items-center', index < STEP_LABELS.length - 1 && 'flex-1')}>
                <div className="flex items-center gap-2.5">
                  <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold transition', done ? 'bg-brand-600 text-white' : active ? 'bg-brand-900 text-white ring-4 ring-brand-500/15' : 'border border-line bg-white text-muted')}>
                    {done ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
                  </span>
                  <span className={cn('hidden whitespace-nowrap text-[11px] font-extrabold sm:block', active ? 'text-ink' : done ? 'text-brand-700' : 'text-muted')}>{label}</span>
                </div>
                {index < STEP_LABELS.length - 1 && <span className={cn('mx-2 h-px flex-1 sm:mx-3', index < draft.step ? 'bg-brand-300' : 'bg-line')} />}
              </div>
            )
          })}
        </div>
      </div>

      {draft.step === 0 && (
        <div>
          <div className="mb-3">
            <h3 className="text-[15px] font-bold tracking-[-0.025em] text-ink">Seleccione el paciente que egresará</h3>
            <p className="mt-0.5 text-[11.5px] text-muted">Busque entre los pacientes con hospitalización activa.</p>
          </div>
          <FormField label="Paciente hospitalizado" required>
            <PatientSearchSelect
              patients={activeInpatients.flatMap((adm) => {
                const p = state.patients.find((item) => item.id === adm.patientId)
                return p ? [p] : []
              })}
              value={admission?.patientId ?? ''}
              required
              placeholder="Buscar paciente hospitalizado…"
              onChange={(patientId) => {
                const selectedAdmission = activeInpatients.find((adm) => adm.patientId === patientId)
                if (selectedAdmission) setDraft(buildDraftFor(selectedAdmission.id, 1))
              }}
            />
          </FormField>
          {activeInpatients.length === 0 && (
            <p className="mt-3 rounded-xl border border-dashed border-line bg-[#fbfaf7] px-4 py-4 text-center text-[11.5px] font-semibold text-muted">No hay pacientes con hospitalización activa para dar de alta.</p>
          )}
          {admission && patient && (
            <div className="mt-3 flex items-start gap-3 rounded-xl border border-brand-300 bg-brand-50/60 p-4">
              <Avatar name={patient.name} tone={patient.avatarTone} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-extrabold text-ink">{patient.name}</span>
                  <Pill tone={severityMeta[admission.severity].tone}>{severityMeta[admission.severity].label}</Pill>
                </div>
                <p className="mt-1 text-[11px] font-semibold text-muted">{patient.historyNumber} · {ageLabel(patient.birthDate)} · {bed?.area} {bed?.code} · {doctor?.name}</p>
                <p className="mt-1.5 text-[12px] font-bold text-ink-soft">{admission.diagnosis}</p>
                <p className="mt-0.5 text-[10.5px] font-semibold text-muted">{plural(daysBetween(admission.admittedAt), 'día', 'días')} de estancia · Ingreso {formatDate(admission.admittedAt)}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {draft.step > 0 && admission && patient && (
        <>
          <div className="mb-4 flex flex-col gap-2 rounded-xl border border-line bg-[#fbfaf7] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <PatientInline patient={patient} subtitle={`${patient.historyNumber} · ${ageLabel(patient.birthDate)} · ${patient.sex} · ${patient.insurer}`} size="sm" />
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted"><BedDouble className="h-3 w-3" /> {bed?.area} · {bed?.code}</span>
              <span className="text-[11px] font-medium text-muted">Ingreso {formatDate(admission.admittedAt)}</span>
              <span className="text-[11px] font-medium text-muted">{plural(daysBetween(admission.admittedAt), 'día', 'días')}</span>
            </div>
          </div>

          {draft.step === 1 && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[1.5fr_0.6fr]">
                <FormField label="Diagnóstico de egreso" required>
                  <input value={draft.diagnosis} onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })} className="field-input" placeholder="Diagnóstico definitivo al alta" />
                </FormField>
                <FormField label="Código CIE-10" required>
                  <input value={draft.cie10} onChange={(e) => setDraft({ ...draft, cie10: e.target.value })} className="field-input uppercase" placeholder="Ej. I50.0" maxLength={10} />
                </FormField>
              </div>
              <FormField label="Resumen de hospitalización (epicrisis)" required hint="Este resumen se guarda en la historia clínica y forma parte del documento de alta.">
                <textarea rows={5} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} className="field-textarea" />
              </FormField>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-[#fbfaf7] p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Diagnóstico de ingreso</p>
                  <p className="mt-1 text-[12px] font-bold leading-snug text-ink">{admission.diagnosis}</p>
                </div>
                <div className="rounded-xl border border-line bg-[#fbfaf7] p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Médico tratante</p>
                  <p className="mt-1 text-[12px] font-bold leading-snug text-ink">{doctor?.name}</p>
                  <p className="text-[10.5px] font-semibold text-muted">{doctor?.specialty}</p>
                </div>
                <div className="rounded-xl border border-line bg-[#fbfaf7] p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Indicaciones activas</p>
                  <p className="mt-1 text-[12px] font-bold leading-snug text-ink">{plural(activeIndications.length, 'tratamiento vigente', 'tratamientos vigentes')}</p>
                  <p className="text-[10.5px] font-semibold text-muted">Revise la receta en el siguiente paso</p>
                </div>
              </div>
            </div>
          )}

          {draft.step === 2 && (
            <div className="space-y-3.5">
              <FormField label="Indicaciones posteriores al alta" hint="Una indicación por línea. Se incluyen en el resumen de alta y en la historia clínica.">
                <textarea rows={3} value={draft.indicationsText} onChange={(e) => setDraft({ ...draft, indicationsText: e.target.value })} className="field-textarea" />
              </FormField>

              <div>
                <div className="mb-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[13px] font-extrabold text-ink">Medicación prescrita al alta</p>
                    <p className="text-[11.5px] text-muted">Opcional. Si agrega medicamentos, se generará una receta pendiente en farmacia.</p>
                  </div>
                  <button type="button" onClick={addRxRow} className="btn-secondary btn-sm self-start sm:self-auto"><Plus className="h-3.5 w-3.5" /> Agregar medicamento</button>
                </div>
                {activeIndications.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap items-center gap-1.5 rounded-xl bg-brand-50/60 px-3 py-2.5">
                    <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-brand-700">Tratamiento actual:</span>
                    {activeIndications.slice(0, 4).map((ind) => (
                      <button
                        key={ind.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, rxItems: [...prev.rxItems, { key: `rx-${ind.id}-${Date.now()}`, id: `rxi-${Date.now()}`, medication: ind.medication, presentation: 'Tableta', dose: ind.dose, frequency: ind.frequency, duration: ind.duration === 'Hasta nuevo aviso' ? '30 días' : ind.duration, quantity: 30 }] }))}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-800 transition hover:border-brand-200 hover:bg-brand-50"
                        title="Agregar a la receta de alta"
                      >
                        <Plus className="h-3 w-3" /> {ind.medication}
                      </button>
                    ))}
                  </div>
                )}
                {draft.rxItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line bg-[#fbfaf7] px-4 py-4 text-center">
                    <PillIcon className="mx-auto h-5 w-5 text-muted" />
                    <p className="mt-1.5 text-[12.5px] font-bold text-ink">Alta sin receta médica</p>
                    <p className="mt-0.5 text-[11.5px] text-muted">Puede agregar medicamentos o continuar para registrar el egreso sin prescripción.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <datalist id="discharge-medications">
                      {state.medications.map((m) => <option key={m.id} value={m.name}>{m.presentation}</option>)}
                    </datalist>
                    {draft.rxItems.map((item, index) => (
                      <div key={item.key} className="rounded-xl border border-line bg-[#fbfaf7] p-2.5">
                        <div className="mb-1.5 flex items-center justify-between">
                          <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted">Medicamento {index + 1}</span>
                          <button type="button" onClick={() => removeRxRow(item.key)} className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-muted transition hover:text-coral-700"><Trash2 className="h-3 w-3" /> Quitar</button>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-12">
                          <div className="sm:col-span-4">
                            <label className="field-label">Medicamento</label>
                            <input list="discharge-medications" value={item.medication} onChange={(e) => {
                              const value = e.target.value
                              const med = state.medications.find((m) => m.name.toLowerCase() === value.toLowerCase())
                              updateRx(item.key, { medication: value, ...(med ? { presentation: med.presentation } : {}) })
                            }} className="field-input !h-10 !text-[12px]" placeholder="Nombre y concentración" />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="field-label">Presentación</label>
                            <input value={item.presentation} onChange={(e) => updateRx(item.key, { presentation: e.target.value })} className="field-input !h-10 !text-[12px]" />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="field-label">Dosis</label>
                            <input value={item.dose} onChange={(e) => updateRx(item.key, { dose: e.target.value })} className="field-input !h-10 !text-[12px]" />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="field-label">Frecuencia</label>
                            <input value={item.frequency} onChange={(e) => updateRx(item.key, { frequency: e.target.value })} className="field-input !h-10 !text-[12px]" />
                          </div>
                          <div className="sm:col-span-1">
                            <label className="field-label">Duración</label>
                            <input value={item.duration} onChange={(e) => updateRx(item.key, { duration: e.target.value })} className="field-input !h-10 !text-[12px]" />
                          </div>
                          <div className="sm:col-span-1">
                            <label className="field-label">Cant.</label>
                            <input type="number" min={1} value={item.quantity} onChange={(e) => updateRx(item.key, { quantity: Number(e.target.value) || 0 })} className="field-input !h-10 !text-[12px]" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {draft.step === 3 && totals && (
            <div className="space-y-3.5">
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-line p-3.5">
                  <p className="eyebrow mb-2 text-brand-600">Resumen del alta</p>
                  <div className="divide-y divide-line-soft">
                    <InfoRow label="Paciente" value={patient.name} />
                    <InfoRow label="Diagnóstico de egreso" value={<span className="block max-w-[230px]">{draft.diagnosis} · CIE-10 {draft.cie10.toUpperCase()}</span>} />
                    <InfoRow label="Médico que registra el alta" value={
                      <select value={draft.doctorId} onChange={(e) => setDraft({ ...draft, doctorId: e.target.value })} className="field-select !h-9 !w-auto max-w-[210px] !text-[12px]">
                        {state.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    } />
                    <InfoRow label="Indicaciones al alta" value={plural(draft.indicationsText.split('\n').filter((l) => l.trim()).length, 'indicación', 'indicaciones')} />
                    <InfoRow label="Receta médica" value={draft.rxItems.length > 0 ? `${plural(draft.rxItems.length, 'medicamento', 'medicamentos')} · se envía a farmacia` : 'Sin receta médica'} />
                    <InfoRow label="Cama al egreso" value={`${bed?.area} ${bed?.code} · pasa a limpieza`} />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-line p-3.5">
                    <p className="eyebrow mb-2 text-brand-600">Cierre administrativo de cuenta</p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-lg bg-[#fbfaf7] p-2.5">
                        <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Cargos</p>
                        <p className="mt-0.5 text-[14px] font-extrabold text-ink">{currency(totals.charges - totals.discounts)}</p>
                      </div>
                      <div className="rounded-lg bg-[#fbfaf7] p-2.5">
                        <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Abonos</p>
                        <p className="mt-0.5 text-[14px] font-extrabold text-brand-700">{currency(totals.paid)}</p>
                      </div>
                      <div className={cn('rounded-lg p-2.5', totals.balance > 0.005 ? 'bg-coral-50' : 'bg-brand-50')}>
                        <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Saldo</p>
                        <p className={cn('mt-0.5 text-[14px] font-extrabold', totals.balance > 0.005 ? 'text-coral-700' : 'text-brand-700')}>{currency(totals.balance)}</p>
                      </div>
                    </div>
                    <Progress value={pct(totals.paid, totals.charges - totals.discounts || 1)} tone={totals.balance > 0.005 ? 'amber' : 'brand'} className="mt-2.5 h-1.5" />
                    {totals.balance > 0.005 ? (
                      <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50/70 p-2.5 text-[11px] leading-snug text-amber-900/85">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>Saldo pendiente de <span className="font-extrabold">{currency(totals.balance)}</span>. Puede cerrar el egreso con saldo por cobrar o gestionar el pago en cuentas.</span>
                      </div>
                    ) : (
                      <p className="mt-2.5 flex items-center gap-2 text-[11px] font-bold text-brand-700"><CheckCircle2 className="h-4 w-4" /> Cuenta totalmente pagada y conciliada.</p>
                    )}
                    <label className="mt-2.5 flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-white p-2.5">
                      <input type="checkbox" checked={draft.accountClosed} onChange={(e) => setDraft({ ...draft, accountClosed: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[#0c3735]" />
                      <span className="text-[11px] font-bold leading-snug text-ink-soft">Cierre administrativo completado: cuenta revisada y conciliada{totals.balance > 0.005 ? ', con saldo por cobrar registrado' : ''}.</span>
                    </label>
                  </div>

                  <div className="rounded-xl border border-line p-3.5">
                    <p className="eyebrow mb-2 text-brand-600">Responsable de la recepción del alta</p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <FormField label="Nombre completo" required>
                        <input value={draft.responsible} onChange={(e) => setDraft({ ...draft, responsible: e.target.value })} className="field-input" placeholder="Ej. Luis Mendoza Quispe" />
                      </FormField>
                      <FormField label="Parentesco / relación" required>
                        <input list="relationships-list" value={draft.relationship} onChange={(e) => setDraft({ ...draft, relationship: e.target.value })} className="field-input" placeholder="Ej. Hijo, hermana, cónyuge" />
                        <datalist id="relationships-list">
                          {['Hijo', 'Hija', 'Hermana', 'Hermano', 'Cónyuge', 'Madre', 'Padre', 'Familiar', 'Apoderado'].map((r) => <option key={r} value={r} />)}
                        </datalist>
                      </FormField>
                    </div>
                    <p className="mt-2 text-[10.5px] font-semibold leading-snug text-muted">{patient.emergencyContact.name ? `Contacto registrado: ${patient.emergencyContact.name} (${patient.emergencyContact.relationship || 'Contacto'}) · ${patient.emergencyContact.phone || 'sin teléfono'}` : 'Sin contacto de emergencia registrado.'}</p>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-2.5">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                <p className="text-[11.5px] leading-snug text-brand-900/80">
                  <span className="font-semibold">Al confirmar:</span> la cama {bed?.area} {bed?.code} pasa a limpieza y se generan la nota de alta y la epicrisis{draft.rxItems.length > 0 ? '; la receta queda pendiente en farmacia.' : '.'}
                </p>
              </div>
              {!canFinish && (
                <p className="text-center text-[11.5px] font-bold text-amber-700">Para finalizar, complete el nombre del responsable y marque el cierre administrativo.</p>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}

function DischargeDetailDrawer({ dischargeId, onClose }: { dischargeId: string | null; onClose: () => void }) {
  const { state } = useClinic()
  const navigate = useNavigate()
  const discharge = state.discharges.find((d) => d.id === dischargeId)
  if (!discharge) return null
  const patient = state.patients.find((p) => p.id === discharge.patientId)
  const doctor = state.doctors.find((d) => d.id === discharge.doctorId)
  const admission = state.admissions.find((a) => a.id === discharge.admissionId)
  const rx = discharge.prescriptionId ? state.prescriptions.find((r) => r.id === discharge.prescriptionId) : undefined

  return (
    <Drawer
      open={!!dischargeId}
      onClose={onClose}
      size="xl"
      eyebrow={<div className="flex flex-wrap items-center gap-2"><Pill tone="brand">Alta completada</Pill><Pill tone={discharge.accountClosed ? 'green' : 'amber'}>{discharge.accountClosed ? 'Cuenta cerrada' : 'Cuenta pendiente'}</Pill></div>}
      title={patient?.name ?? 'Paciente'}
      subtitle={patient ? `${patient.historyNumber} · ${ageLabel(patient.birthDate)} · Alta ${formatDate(discharge.date, 'long')}` : undefined}
      footer={
        <>
          {patient && <button className="btn-secondary" onClick={() => { navigate(`/historias/${patient.id}`); onClose() }}><FileHeart className="h-4 w-4" /> Ver historia clínica</button>}
          <button className="btn-primary" onClick={onClose}>Cerrar</button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
          <p className="eyebrow text-brand-700">Diagnóstico de egreso</p>
          <p className="mt-1.5 text-[16px] font-extrabold leading-snug text-ink">{discharge.diagnosis} <span className="text-[11.5px] font-bold text-muted">· CIE-10 {discharge.cie10}</span></p>
          <p className="mt-2 text-[11.5px] font-semibold text-muted">Médico: {doctor?.name} · {doctor?.specialty} · {formatDateTime(discharge.date)}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line p-4">
            <p className="eyebrow mb-3 text-brand-600">Resumen de hospitalización</p>
            <p className="text-[12.5px] leading-relaxed text-ink-soft">{discharge.summary}</p>
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl border border-line p-4">
              <p className="eyebrow mb-3 text-brand-600">Datos del egreso</p>
              <div className="divide-y divide-line-soft">
                <InfoRow label="Estancia" value={admission ? `${plural(daysBetween(admission.admittedAt, admission.dischargedAt ?? discharge.date), 'día', 'días')} · ${formatDate(admission.admittedAt)} → ${formatDate(discharge.date)}` : '—'} />
                <InfoRow label="Responsable" value={`${discharge.responsible} (${discharge.relationship})`} />
                <InfoRow label="Total de cuenta" value={currency(discharge.totalAccount)} />
                <InfoRow label="Cierre administrativo" value={discharge.accountClosed ? 'Completado' : 'Pendiente'} />
                <InfoRow label="Receta post-alta" value={rx ? <span>{rx.code} · {prescriptionStatusMeta[rx.status].label}</span> : 'Sin receta'} />
              </div>
            </div>
          </div>
        </div>

        <div>
          <p className="eyebrow mb-3 text-brand-600">Indicaciones posteriores al alta</p>
          <div className="space-y-2">
            {discharge.indications.map((ind, index) => (
              <div key={index} className="flex items-start gap-3 rounded-xl border border-line bg-white px-3.5 py-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-extrabold text-brand-800">{index + 1}</span>
                <p className="text-[12.5px] leading-relaxed text-ink-soft">{ind}</p>
              </div>
            ))}
          </div>
        </div>

        {rx && (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow text-brand-600">Medicación prescrita · {rx.code}</p>
              <button onClick={() => { navigate('/farmacia'); onClose() }} className="btn-secondary btn-sm !h-7 !px-2.5 !py-1 !text-[10.5px]">Abrir farmacia <ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-line">
              {rx.items.map((item) => (
                <div key={item.id} className="flex items-start gap-3 border-b border-line-soft px-4 py-3 last:border-b-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><PillIcon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-extrabold text-ink">{item.medication}</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-muted">{item.dose} · {item.frequency} · {item.duration}</p>
                  </div>
                  <span className="shrink-0 text-[12px] font-extrabold text-ink">× {item.quantity}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  )
}

export function Discharges() {
  const { state } = useClinic()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<DischargeTab>('estancia')
  const [query, setQuery] = useState('')
  const [wizardOpen, setWizardOpen] = useState(false)
  const [prefillAdmission, setPrefillAdmission] = useState<string | undefined>(undefined)
  const [selectedDischargeId, setSelectedDischargeId] = useState<string | null>(null)

  const openWizard = (admissionId?: string) => {
    setPrefillAdmission(admissionId)
    setWizardOpen(true)
  }

  useEffect(() => {
    if (searchParams.get('nuevo') !== '1') return
    openWizard(searchParams.get('admissionId') ?? undefined)
    const next = new URLSearchParams(searchParams)
    ;['nuevo', 'admissionId'].forEach((key) => next.delete(key))
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const inpatients = state.admissions.filter((a) => a.status === 'hospitalizado')
  const discharges = [...state.discharges].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const dischargesThisMonth = discharges.filter((d) => {
    const date = parseDateKey(dateKey(d.date))
    const now = new Date()
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
  })
  const avgStay = discharges.length > 0 ? (discharges.reduce((sum, d) => {
    const adm = state.admissions.find((a) => a.id === d.admissionId)
    return sum + (adm ? daysBetween(adm.admittedAt, adm.dischargedAt ?? d.date) : 0)
  }, 0) / discharges.length).toFixed(1) : '0'
  const rxPostAlta = state.prescriptions.filter((r) => r.origin === 'Alta hospitalaria').length

  const filteredInpatients = useMemo(() => {
    return inpatients
      .map((admission) => ({ admission, patient: state.patients.find((p) => p.id === admission.patientId), bed: state.beds.find((b) => b.id === admission.bedId), doctor: state.doctors.find((d) => d.id === admission.doctorId), totals: accountTotals(state.accountMovements, admission.id) }))
      .filter(({ patient, admission, bed, doctor }) => {
        const q = query.trim().toLowerCase()
        return !q || `${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${admission.diagnosis} ${bed?.code ?? ''} ${doctor?.name ?? ''}`.toLowerCase().includes(q)
      })
      .sort((a, b) => new Date(a.admission.admittedAt).getTime() - new Date(b.admission.admittedAt).getTime())
  }, [inpatients, state.patients, state.beds, state.doctors, state.accountMovements, query])

  const filteredDischarges = discharges.filter((d) => {
    const patient = state.patients.find((p) => p.id === d.patientId)
    const q = query.trim().toLowerCase()
    return !q || `${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${d.diagnosis} ${d.responsible}`.toLowerCase().includes(q)
  })
  const inpatientsPager = usePagination(filteredInpatients, 10, `${query}|${tab}`)
  const dischargesPager = usePagination(filteredDischarges, 10, `${query}|${tab}`)

  return (
    <ModulePage>
      <ModuleHeader
        title="Alta y egreso hospitalario"
        description="Cierre clínico y administrativo del egreso."
        actions={
          <>
            <button className="btn-secondary" onClick={() => navigate('/cuentas')}><Wallet className="h-4 w-4" /> Cuentas hospitalarias</button>
            <button className="btn-primary" onClick={() => openWizard()}><DoorOpen className="h-4 w-4" /> Iniciar alta médica</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: BedDouble, tone: 'brand', label: 'Pacientes en estancia', value: inpatients.length, hint: `${inpatients.filter((a) => a.severity === 'recuperación').length} en recuperación` },
          { icon: DoorOpen, tone: 'violet', label: 'Altas y egresos registrados', value: discharges.length, hint: `${dischargesThisMonth.length} en el mes`, onClick: () => setTab('altas'), active: tab === 'altas' },
          { icon: CalendarDays, tone: 'blue', label: 'Estancia promedio', value: `${avgStay} días`, hint: 'según altas registradas' },
          { icon: PillIcon, tone: 'amber', label: 'Recetas post-alta', value: rxPostAlta, hint: 'enviadas a farmacia', onClick: () => navigate('/farmacia') },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Tabs
            size="sm"
            active={tab}
            onChange={(value) => setTab(value as DischargeTab)}
            tabs={[
              { id: 'estancia', label: 'Pacientes en estancia', count: inpatients.length, icon: BedDouble },
              { id: 'altas', label: 'Altas y egresos', count: discharges.length, icon: ClipboardCheck },
            ]}
          />
          <SearchField value={query} onChange={setQuery} placeholder={tab === 'estancia' ? 'Buscar paciente, cama, diagnóstico…' : 'Buscar alta, paciente, diagnóstico…'} className="w-full sm:w-64" inputClassName="!h-9 !text-[12px]" />
        </div>

        {tab === 'estancia' && (
          <>
            <TableScroll>
              {filteredInpatients.length === 0 ? (
                <EmptyState icon={Search} title="Sin pacientes que coincidan" description="Ajuste el buscador para encontrar a otro paciente hospitalizado." action={<button className="btn-secondary" onClick={() => setQuery('')}>Limpiar búsqueda</button>} />
              ) : (
                <table className="table-base table-compact table-dense min-w-[780px] [&_tbody_td]:!py-1.5">
                  <thead>
                    <tr>
                      <th>Paciente</th>
                      <th>Ubicación y responsable</th>
                      <th>Diagnóstico de trabajo</th>
                      <th>Cuenta hospitalaria</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inpatientsPager.items.map(({ admission, patient, bed, doctor, totals }) => {
                      if (!patient) return null
                      const sev = severityMeta[admission.severity]
                      const paidPct = pct(totals.paid, totals.charges - totals.discounts || 1)
                      return (
                        <tr key={admission.id}>
                          <td>
                            <PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · ${ageLabel(patient.birthDate)} · ${patient.insurer}`} />
                          </td>
                          <td>
                            <p className="whitespace-nowrap text-[12px] font-semibold text-ink">{bed?.area} · {bed?.code} <span className="font-medium text-muted">· {plural(daysBetween(admission.admittedAt), 'día', 'días')}</span></p>
                            <p className="max-w-[185px] truncate text-[10.5px] font-medium text-muted">{doctor?.name} · {admission.service}</p>
                          </td>
                          <td>
                            <p className="max-w-[195px] truncate text-[12px] font-semibold text-ink">{admission.diagnosis}</p>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <Pill tone={sev.tone}>{sev.label}</Pill>
                              <span className="text-[10px] font-medium text-muted">CIE-10 {admission.cie10}</span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="w-14">
                                <p className="font-display text-[14px] font-bold leading-none tracking-[-0.03em] text-ink">{currency(totals.balance)}</p>
                                <Progress value={paidPct} tone={totals.balance > 0.005 ? 'amber' : 'brand'} className="mt-1 h-1" />
                              </div>
                              <span className="whitespace-nowrap text-[9.5px] font-medium text-muted">{paidPct}% pagado</span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1.5">
                              <button onClick={() => navigate('/cuentas')} className="btn-secondary btn-sm whitespace-nowrap !px-2.5 !py-1.5">Cuenta</button>
                              <button onClick={() => openWizard(admission.id)} className="btn-primary btn-sm whitespace-nowrap !px-2.5 !py-1.5" title="Gestionar alta médica"><DoorOpen className="h-3.5 w-3.5" /> Alta</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {filteredInpatients.length > 0 && (
              <Pagination page={inpatientsPager.page} totalPages={inpatientsPager.totalPages} total={inpatientsPager.total} from={inpatientsPager.from} to={inpatientsPager.to} onPageChange={inpatientsPager.setPage} label="pacientes en estancia" />
            )}
          </>
        )}

        {tab === 'altas' && (
          <>
            <TableScroll>
              {filteredDischarges.length === 0 ? (
                <EmptyState icon={ClipboardCheck} title="Aún no hay altas registradas" description="Cuando finalice un alta médica desde la pestaña de pacientes en estancia, el resumen y su documentación aparecerán aquí." action={<button className="btn-primary" onClick={() => setTab('estancia')}>Ver pacientes en estancia</button>} />
              ) : (
                <table className="table-base table-compact table-dense min-w-[800px] [&_tbody_td]:!py-1">
                  <thead>
                    <tr>
                      <th>Paciente y fecha de alta</th>
                      <th>Diagnóstico de egreso</th>
                      <th>Médico y responsable</th>
                      <th>Cuenta y receta</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dischargesPager.items.map((discharge) => {
                      const patient = state.patients.find((p) => p.id === discharge.patientId)
                      const doctor = state.doctors.find((d) => d.id === discharge.doctorId)
                      const admission = state.admissions.find((a) => a.id === discharge.admissionId)
                      const rx = discharge.prescriptionId ? state.prescriptions.find((r) => r.id === discharge.prescriptionId) : undefined
                      if (!patient) return null
                      return (
                        <tr key={discharge.id}>
                          <td>
                            <PatientInline patient={patient} size="sm" className="max-w-[195px]" subtitle={`${patient.historyNumber} · ${ageLabel(patient.birthDate)}`} />
                            <p className="mt-0.5 pl-10 text-[10px] font-medium leading-none text-muted">Alta {formatDate(discharge.date, 'short')} · {formatTime(discharge.date)} h</p>
                          </td>
                          <td>
                            <p className="max-w-[215px] truncate text-[12px] font-semibold text-ink">{discharge.diagnosis}</p>
                            <p className="text-[10px] font-medium text-muted">CIE-10 {discharge.cie10} · {discharge.indications.length} indicaciones</p>
                          </td>
                          <td>
                            <p className="max-w-[170px] truncate text-[11.5px] font-semibold text-ink-soft">{doctor?.name}{admission ? ` · ${plural(daysBetween(admission.admittedAt, admission.dischargedAt ?? discharge.date), 'día', 'días')}` : ''}</p>
                            <p className="max-w-[170px] truncate text-[10px] font-medium text-muted">{discharge.responsible} · {discharge.relationship}</p>
                          </td>
                          <td>
                            <div className="flex flex-col items-start gap-1">
                              <Pill tone={discharge.accountClosed ? 'green' : 'amber'}>{discharge.accountClosed ? 'Cerrada' : 'Pendiente'} · {currency(discharge.totalAccount)}</Pill>
                              <span className="text-[10px] font-medium text-muted">{rx ? `Receta ${rx.code} · ${prescriptionStatusMeta[rx.status].label}` : 'Sin receta médica'}</span>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1.5">
                              <button onClick={() => navigate(`/historias/${patient.id}`)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800" title="Historia clínica" aria-label={`Historia clínica de ${patient.name}`}><FileHeart className="h-3.5 w-3.5" /></button>
                              <button onClick={() => setSelectedDischargeId(discharge.id)} className="btn-primary btn-sm whitespace-nowrap !px-2.5 !py-1.5">Ver resumen <ChevronRight className="h-3.5 w-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {filteredDischarges.length > 0 && (
              <Pagination page={dischargesPager.page} totalPages={dischargesPager.totalPages} total={dischargesPager.total} from={dischargesPager.from} to={dischargesPager.to} onPageChange={dischargesPager.setPage} label="altas y egresos" />
            )}
          </>
        )}
      </ModuleWorkspace>

      <DischargeWizard open={wizardOpen} prefillAdmissionId={prefillAdmission} onClose={() => setWizardOpen(false)} onCompleted={() => { setPrefillAdmission(undefined); setTab('altas') }} />
      <DischargeDetailDrawer dischargeId={selectedDischargeId} onClose={() => setSelectedDischargeId(null)} />
    </ModulePage>
  )
}
