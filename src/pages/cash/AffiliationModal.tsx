import { useState } from 'react'
import { CheckCircle2, ShieldPlus } from 'lucide-react'
import { useClinic } from '../../store/ClinicContext'
import { DateField } from '../../components/DateField'
import { FormExtra, FormField, Modal } from '../../components/ui'
import { PatientSearchSelect } from '../../components/SearchSelect'
import {
  type Affiliation, type AffiliationStatus, type CoveragePlan, type Insurer,
} from '../../services/contracts'
import { getServices } from '../../services'
import { serviceErrorMessage, useServiceQuery } from '../../services/hooks'
import { AFFILIATION_STATUS_META, copayLabel } from '../../lib/cash'
import { cn, dateKey } from '../../lib/utils'

const STATUSES: AffiliationStatus[] = ['activo', 'suspendido', 'vencido']

export function AffiliationModal({ affiliation, onClose }: { affiliation?: Affiliation | null; onClose: () => void }) {
  const { state, pushToast } = useClinic()
  const { data: insurers } = useServiceQuery((svc) => svc.insurance.listInsurers(), [] as Insurer[])
  const { data: plans } = useServiceQuery((svc) => svc.insurance.listPlans(), [] as CoveragePlan[])

  const [patientId, setPatientId] = useState(affiliation?.patientId ?? '')
  const [insurerId, setInsurerId] = useState(affiliation?.insurerId ?? '')
  const [planId, setPlanId] = useState(affiliation?.planId ?? '')
  const [memberCode, setMemberCode] = useState(affiliation?.memberCode ?? '')
  const [status, setStatus] = useState<AffiliationStatus>(affiliation?.status ?? 'activo')
  const [validFrom, setValidFrom] = useState(affiliation?.validFrom ?? dateKey())
  const [validUntil, setValidUntil] = useState(affiliation?.validUntil ?? '')
  const [notes, setNotes] = useState(affiliation?.notes ?? '')
  const [showMore, setShowMore] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const insurerPlans = plans.filter((plan) => plan.insurerId === insurerId)
  const selectedPlan = plans.find((plan) => plan.id === planId)

  const errors = {
    patientId: patientId ? null : 'Seleccione el paciente.',
    insurerId: insurerId ? null : 'Seleccione el seguro o institución.',
    planId: planId ? null : 'Seleccione el plan de cobertura.',
    memberCode: memberCode.trim() ? null : 'Ingrese el código o número de afiliación.',
    validFrom: validFrom ? null : 'Indique la fecha de inicio de vigencia.',
    validUntil: validUntil && validFrom && validUntil < validFrom ? 'La fecha de fin no puede ser anterior al inicio.' : null,
  }
  const hasErrors = Object.values(errors).some(Boolean)
  const errorText = (key: keyof typeof errors) => (attempted ? errors[key] ?? undefined : undefined)

  const selectPatient = (id: string) => {
    setPatientId(id)
    const patient = state.patients.find((p) => p.id === id)
    if (!patient || affiliation) return
    const match = insurers.find((insurer) => insurer.shortName.toLowerCase() === patient.insurer.toLowerCase())
    if (match) {
      setInsurerId(match.id)
      const firstPlan = plans.find((plan) => plan.insurerId === match.id && plan.active)
      setPlanId(firstPlan?.id ?? '')
    }
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    setError(null)
    if (hasErrors) return
    setBusy(true)
    try {
      const saved = await getServices().insurance.saveAffiliation({
        id: affiliation?.id,
        patientId,
        insurerId,
        planId,
        memberCode,
        status,
        validFrom,
        validUntil: validUntil || undefined,
        notes: notes.trim() || undefined,
      })
      const patient = state.patients.find((p) => p.id === patientId)
      pushToast({
        title: affiliation ? 'Afiliación actualizada' : 'Afiliación registrada',
        description: `${patient?.name ?? 'Paciente'} · ${selectedPlan?.name ?? 'Plan'} · ${saved.memberCode}`,
        variant: 'success',
      })
      onClose()
    } catch (reason) {
      setError(serviceErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      icon={ShieldPlus}
      eyebrow="Coberturas y seguros"
      title={affiliation ? 'Editar afiliación' : 'Registrar nueva afiliación'}
      description="Vincule al paciente con su seguro, plan de cobertura y vigencia."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" form="affiliation-form" className="btn-primary" disabled={busy}>
            <CheckCircle2 className="h-4 w-4" /> {busy ? 'Guardando…' : affiliation ? 'Guardar cambios' : 'Registrar afiliación'}
          </button>
        </>
      }
    >
      <form id="affiliation-form" onSubmit={submit} noValidate className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Paciente" required error={errorText('patientId')}>
            <PatientSearchSelect
              patients={state.patients}
              value={patientId}
              onChange={selectPatient}
              placeholder="Busque y seleccione el paciente…"
              invalid={attempted && !!errors.patientId}
            />
          </FormField>
          <FormField label="Seguro o institución" required error={errorText('insurerId')}>
            <select
              value={insurerId}
              onChange={(e) => { setInsurerId(e.target.value); setPlanId('') }}
              className="field-select"
              aria-invalid={attempted && !!errors.insurerId}
            >
              <option value="">Seleccione el seguro…</option>
              {insurers.map((insurer) => (
                <option key={insurer.id} value={insurer.id}>{insurer.shortName} · {insurer.name}</option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            label="Plan de cobertura"
            required
            error={errorText('planId')}
            hint={selectedPlan
              ? `${selectedPlan.coveragePercent}% de cobertura · Copago: ${copayLabel(selectedPlan)} · ${selectedPlan.description}`
              : 'Seleccione el seguro para listar sus planes.'}
          >
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="field-select"
              disabled={!insurerId}
              aria-invalid={attempted && !!errors.planId}
            >
              <option value="">Seleccione el plan…</option>
              {insurerPlans.map((plan) => (
                <option key={plan.id} value={plan.id}>{plan.name} · {plan.coveragePercent}%</option>
              ))}
            </select>
          </FormField>
          <FormField label="Código o N.° de afiliación" required error={errorText('memberCode')}>
            <input
              value={memberCode}
              onChange={(e) => setMemberCode(e.target.value.toUpperCase())}
              className="field-input font-mono !text-[12.5px] uppercase"
              placeholder="Ej. SIS-582413 · ESS-004812"
              aria-invalid={attempted && !!errors.memberCode}
            />
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Estado" required>
            <select value={status} onChange={(e) => setStatus(e.target.value as AffiliationStatus)} className="field-select">
              {STATUSES.map((item) => <option key={item} value={item}>{AFFILIATION_STATUS_META[item].label}</option>)}
            </select>
          </FormField>
          <FormField label="Vigente desde" required error={errorText('validFrom')}>
            <DateField
              value={validFrom}
              onChange={setValidFrom}
              required
              quick={['today']}
              ariaLabel="Vigente desde"
              placeholder="Inicio de vigencia"
              invalid={attempted && !!errors.validFrom}
              buttonClassName={cn('!h-10 !text-[13px]')}
            />
          </FormField>
          <FormField label="Vigente hasta" hint="Opcional" error={errorText('validUntil')}>
            <DateField
              value={validUntil}
              onChange={setValidUntil}
              clearable
              quick={[]}
              min={validFrom || undefined}
              ariaLabel="Vigente hasta"
              placeholder="Sin vencimiento"
              invalid={!!errors.validUntil}
            />
          </FormField>
        </div>

        <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más opciones (opcional)" hint="observaciones de la afiliación">
          <FormField label="Observaciones">
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input" placeholder="Ej. Cobertura válida para consulta externa y emergencia" />
          </FormField>
        </FormExtra>

        {error && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{error}</p>}
      </form>
    </Modal>
  )
}
