import { useMemo, useState } from 'react'
import { Ban, CheckCircle2, HandCoins, ReceiptText } from 'lucide-react'
import { useClinic } from '../../store/ClinicContext'
import { FormExtra, FormField, Modal, Segmented } from '../../components/ui'
import { PatientSearchSelect } from '../../components/SearchSelect'
import {
  PAYMENT_METHODS, type NextReceiptNumber, type PaymentMethod, type Receipt, type ReceiptStatus, type ReceiptType,
} from '../../services/contracts'
import { getServices } from '../../services'
import { serviceErrorMessage, useServiceQuery } from '../../services/hooks'
import { accountTotals } from '../../data/operations'
import { RECEIPT_STATUS_META, RECEIPT_TYPE_LABEL } from '../../lib/cash'
import { cn, currency } from '../../lib/utils'

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

/* -------------------------------------------------------------------------- */
/*                           Registrar cobro / comprobante                    */
/* -------------------------------------------------------------------------- */

export function ChargeModal({ onClose }: { onClose: () => void }) {
  const { state, pushToast } = useClinic()
  const [patientId, setPatientId] = useState('')
  const [admissionId, setAdmissionId] = useState('')
  const [receiptType, setReceiptType] = useState<ReceiptType>('boleta')
  const [concept, setConcept] = useState('')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('Efectivo')
  const [status, setStatus] = useState<Extract<ReceiptStatus, 'pagado' | 'pendiente'>>('pagado')
  const [notes, setNotes] = useState('')
  const [showMore, setShowMore] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { data: nextNumber } = useServiceQuery(
    (svc) => svc.cash.getNextReceiptNumber(receiptType),
    null as NextReceiptNumber | null,
    [receiptType],
  )

  const patientAdmissions = useMemo(
    () => state.admissions.filter((a) => a.patientId === patientId),
    [state.admissions, patientId],
  )
  const selectedAdmission = state.admissions.find((a) => a.id === admissionId)
  const balance = selectedAdmission ? accountTotals(state.accountMovements, selectedAdmission.id).balance : null

  const value = Number(amount)
  const amountError = amount.trim() !== '' && Number.isFinite(value) && value > 0 ? null : 'Ingrese un importe mayor a cero.'
  const conceptError = concept.trim() ? null : 'Indique el concepto del comprobante.'
  const patientError = patientId ? null : 'Seleccione el paciente.'

  const selectPatient = (id: string) => {
    setPatientId(id)
    const active = state.admissions.find((a) => a.patientId === id && a.status === 'hospitalizado')
    setAdmissionId(active?.id ?? '')
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    setError(null)
    if (patientError || conceptError || amountError) return
    setBusy(true)
    try {
      const receipt = await getServices().cash.registerReceipt({
        patientId,
        admissionId: admissionId || undefined,
        receiptType,
        concept: concept.trim(),
        amount: round2(value),
        method,
        status,
        notes: notes.trim() || undefined,
      })
      const patient = state.patients.find((p) => p.id === patientId)
      pushToast({
        title: receipt.status === 'pendiente' ? 'Comprobante emitido' : 'Cobro registrado',
        description: `${RECEIPT_TYPE_LABEL[receipt.receiptType]} ${receipt.code} · ${patient?.name ?? 'Paciente'} · ${currency(receipt.amount)}${receipt.status === 'pendiente' ? ' · pendiente de cobro' : ''}`,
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
      icon={ReceiptText}
      eyebrow="Caja y comprobantes"
      title="Registrar cobro"
      description="Emite una boleta o factura vinculada al paciente y, si corresponde, a su cuenta hospitalaria."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" form="charge-payment-form" className="btn-primary" disabled={busy}>
            <CheckCircle2 className="h-4 w-4" /> {busy ? 'Registrando…' : status === 'pendiente' ? 'Emitir comprobante' : `Registrar cobro${value > 0 ? ` ${currency(value)}` : ''}`}
          </button>
        </>
      }
    >
      <form id="charge-payment-form" onSubmit={submit} noValidate className="space-y-3.5">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Paciente" required error={attempted ? patientError ?? undefined : undefined}>
            <PatientSearchSelect
              patients={state.patients}
              value={patientId}
              onChange={selectPatient}
              placeholder="Busque y seleccione el paciente…"
              invalid={attempted && !!patientError}
            />
          </FormField>
          <FormField
            label="Cuenta / estancia"
            hint={selectedAdmission
              ? balance !== null && balance > 0.005 ? `Saldo pendiente de la cuenta: ${currency(balance)}` : 'La cuenta seleccionada está al día.'
              : 'Opcional. Vincule el cobro a una cuenta hospitalaria.'}
          >
            <select value={admissionId} onChange={(e) => setAdmissionId(e.target.value)} className="field-select" disabled={!patientId || patientAdmissions.length === 0}>
              <option value="">Sin cuenta (consulta particular)</option>
              {patientAdmissions.map((admission) => (
                <option key={admission.id} value={admission.id}>
                  {admission.diagnosis.slice(0, 38)} · {admission.status === 'hospitalizado' ? 'Abierta' : 'Cerrada'}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Tipo de comprobante" required>
            <Segmented
              value={receiptType}
              onChange={setReceiptType}
              options={[
                { value: 'boleta', label: 'Boleta' },
                { value: 'factura', label: 'Factura' },
              ]}
            />
          </FormField>
          <FormField label="N.° de comprobante" hint="Correlativo automático según el tipo.">
            <input
              readOnly
              value={nextNumber?.code ?? 'Se asigna al guardar'}
              className="field-input bg-[#fbfaf7] font-mono !text-[12.5px] text-ink-soft"
              aria-label="Número de comprobante"
            />
          </FormField>
        </div>

        <FormField label="Concepto" required error={attempted ? conceptError ?? undefined : undefined}>
          <input
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            className="field-input"
            placeholder="Ej. Consulta de emergencia · Medicina General"
            aria-invalid={attempted && !!conceptError}
          />
        </FormField>

        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Importe (S/)" required error={attempted ? amountError ?? undefined : undefined}>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="field-input"
              placeholder="0.00"
              aria-invalid={attempted && !!amountError}
            />
          </FormField>
          <FormField label="Método de pago" required>
            <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="field-select">
              {PAYMENT_METHODS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </FormField>
          <FormField label="Condición" required>
            <select value={status} onChange={(e) => setStatus(e.target.value as 'pagado' | 'pendiente')} className="field-select">
              <option value="pagado">Pagado</option>
              <option value="pendiente">Pendiente de cobro</option>
            </select>
          </FormField>
        </div>

        <p className={cn(
          'rounded-xl border px-3.5 py-2.5 text-[11.5px] leading-snug',
          status === 'pendiente'
            ? 'border-amber-200 bg-amber-50/80 text-ink-soft'
            : method === 'Efectivo'
              ? 'border-brand-100 bg-brand-50/70 text-brand-900/80'
              : 'border-line bg-[#fbfaf7] text-ink-soft',
        )}>
          {status === 'pendiente'
            ? 'El comprobante queda pendiente de cobro y no afecta el efectivo de caja hasta que se registre su pago.'
            : method === 'Efectivo'
              ? 'El cobro en efectivo incrementa el efectivo esperado del cajón al cierre.'
              : `${method} se registra en la conciliación por método de pago; no incrementa el efectivo del cajón.`}
        </p>

        <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más opciones (opcional)" hint="observaciones o número de operación">
          <FormField label="Observaciones">
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input" placeholder="Ej. OP-902144 · Voucher 004812" />
          </FormField>
        </FormExtra>

        {error && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{error}</p>}
      </form>
    </Modal>
  )
}

/* -------------------------------------------------------------------------- */
/*                            Cobrar comprobante pendiente                    */
/* -------------------------------------------------------------------------- */

export function SettleReceiptModal({ receipt, patientName, hasOpenSession, onClose }: {
  receipt: Receipt
  patientName: string
  hasOpenSession: boolean
  onClose: () => void
}) {
  const { pushToast } = useClinic()
  const [method, setMethod] = useState<PaymentMethod>(receipt.method)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const settled = await getServices().cash.settleReceipt(receipt.id, method)
      pushToast({
        title: 'Cobro registrado',
        description: `${RECEIPT_TYPE_LABEL[settled.receiptType]} ${settled.code} · ${patientName} · ${currency(settled.amount)} · ${settled.method}`,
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
      size="sm"
      icon={HandCoins}
      eyebrow="Comprobantes"
      title="Registrar cobro del comprobante"
      description="El comprobante pasará a estado pagado y se imputará a la caja abierta."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" form="settle-receipt-form" className="btn-primary" disabled={busy || !hasOpenSession}>
            <CheckCircle2 className="h-4 w-4" /> {busy ? 'Registrando…' : `Cobrar ${currency(receipt.amount)}`}
          </button>
        </>
      }
    >
      <form id="settle-receipt-form" onSubmit={submit} className="space-y-3.5">
        <div className="rounded-2xl border border-line bg-[#fbfaf7] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12.5px] font-extrabold text-ink">{RECEIPT_TYPE_LABEL[receipt.receiptType]} {receipt.code}</p>
              <p className="mt-0.5 truncate text-[11.5px] font-semibold text-muted">{patientName}</p>
            </div>
            <p className="shrink-0 font-display text-[22px] font-bold leading-none text-ink">{currency(receipt.amount)}</p>
          </div>
          <p className="mt-2 border-t border-line-soft pt-2 text-[11.5px] leading-snug text-ink-soft">{receipt.concept}</p>
        </div>

        {hasOpenSession ? (
          <FormField label="Método de pago" required>
            <select autoFocus value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="field-select">
              {PAYMENT_METHODS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </FormField>
        ) : (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11.5px] font-semibold leading-snug text-ink-soft">
            La caja está cerrada. Abra una nueva sesión de caja en la pestaña «Caja del día» para registrar este cobro.
          </p>
        )}

        {error && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{error}</p>}
      </form>
    </Modal>
  )
}

/* -------------------------------------------------------------------------- */
/*                              Anular comprobante                            */
/* -------------------------------------------------------------------------- */

export function VoidReceiptModal({ receipt, patientName, onClose }: {
  receipt: Receipt
  patientName: string
  onClose: () => void
}) {
  const { pushToast } = useClinic()
  const [reason, setReason] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const reasonError = reason.trim() ? null : 'Indique el motivo de la anulación.'

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    setError(null)
    if (reasonError) return
    setBusy(true)
    try {
      await getServices().cash.voidReceipt(receipt.id, reason.trim())
      pushToast({
        title: 'Comprobante anulado',
        description: `${RECEIPT_TYPE_LABEL[receipt.receiptType]} ${receipt.code} · ${patientName}`,
        variant: 'warning',
      })
      onClose()
    } catch (reasonValue) {
      setError(serviceErrorMessage(reasonValue))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      icon={Ban}
      eyebrow="Comprobantes"
      title="Anular comprobante"
      description="El comprobante dejará de contar en los totales de caja y quedará registrado en auditoría."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" form="void-receipt-form" className="btn bg-red-600 text-white hover:bg-red-700" disabled={busy}>
            <Ban className="h-4 w-4" /> {busy ? 'Anulando…' : 'Anular comprobante'}
          </button>
        </>
      }
    >
      <form id="void-receipt-form" onSubmit={submit} noValidate className="space-y-3.5">
        <div className="rounded-2xl border border-line bg-[#fbfaf7] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12.5px] font-extrabold text-ink">{RECEIPT_TYPE_LABEL[receipt.receiptType]} {receipt.code}</p>
              <p className="mt-0.5 truncate text-[11.5px] font-semibold text-muted">{patientName} · {RECEIPT_STATUS_META[receipt.status].label}</p>
            </div>
            <p className="shrink-0 font-display text-[22px] font-bold leading-none text-ink">{currency(receipt.amount)}</p>
          </div>
          <p className="mt-2 border-t border-line-soft pt-2 text-[11.5px] leading-snug text-ink-soft">{receipt.concept}</p>
        </div>
        <FormField label="Motivo de anulación" required error={attempted ? reasonError ?? undefined : undefined}>
          <textarea
            autoFocus
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="field-textarea"
            placeholder="Ej. Comprobante duplicado; se emitió uno nuevo"
            aria-invalid={attempted && !!reasonError}
          />
        </FormField>
        {error && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{error}</p>}
      </form>
    </Modal>
  )
}
