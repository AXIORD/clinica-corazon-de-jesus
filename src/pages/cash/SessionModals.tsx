import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, LockKeyhole, Wallet } from 'lucide-react'
import { useClinic } from '../../store/ClinicContext'
import { FormExtra, FormField, Modal, Segmented } from '../../components/ui'
import { PAYMENT_METHODS, type CashMovementType, type CashSessionSummary, type PaymentMethod } from '../../services/contracts'
import { getServices } from '../../services'
import { serviceErrorMessage } from '../../services/hooks'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../lib/cash'
import { cn, currency } from '../../lib/utils'

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

/* -------------------------------------------------------------------------- */
/*                                Abrir caja                                  */
/* -------------------------------------------------------------------------- */

export function OpenCashModal({ onClose }: { onClose: () => void }) {
  const { pushToast } = useClinic()
  const [amount, setAmount] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const value = Number(amount)
  const amountError = !amount.trim() || !Number.isFinite(value) || value < 0 ? 'Ingrese un monto inicial válido (mayor o igual a 0).' : null

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    setError(null)
    if (amountError) return
    setBusy(true)
    try {
      const session = await getServices().cash.openSession({ openingAmount: round2(value) })
      pushToast({
        title: 'Caja abierta',
        description: `${session.code} · Monto inicial ${currency(session.openingAmount)}`,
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
      icon={Wallet}
      eyebrow="Caja y seguros"
      title="Abrir caja del día"
      description="Registre el fondo inicial en efectivo para iniciar el turno."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" form="open-cash-form" className="btn-primary" disabled={busy}>
            <CheckCircle2 className="h-4 w-4" /> {busy ? 'Abriendo…' : 'Abrir caja'}
          </button>
        </>
      }
    >
      <form id="open-cash-form" onSubmit={submit} noValidate className="space-y-3.5">
        <FormField label="Monto inicial en efectivo (S/)" required error={attempted ? amountError ?? undefined : undefined} hint="Este fondo se suma al efectivo esperado al cierre de caja.">
          <input
            autoFocus
            type="number"
            min={0}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="field-input"
            placeholder="0.00"
            aria-invalid={attempted && !!amountError}
          />
        </FormField>
        <div className="rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-2.5 text-[11.5px] leading-snug text-brand-900/80">
          La apertura, los movimientos, los cobros y el cierre quedan registrados en la bitácora de auditoría con el usuario de la sesión.
        </div>
        {error && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{error}</p>}
      </form>
    </Modal>
  )
}

/* -------------------------------------------------------------------------- */
/*                                Cerrar caja                                 */
/* -------------------------------------------------------------------------- */

export function CloseCashModal({ summary, onClose }: { summary: CashSessionSummary; onClose: () => void }) {
  const { pushToast } = useClinic()
  const [counted, setCounted] = useState('')
  const [notes, setNotes] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const countedValue = Number(counted)
  const valid = counted.trim() !== '' && Number.isFinite(countedValue) && countedValue >= 0
  const countedError = valid ? null : 'Ingrese el efectivo contado (mayor o igual a 0).'
  const difference = valid ? round2(countedValue - summary.expectedCash) : null

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    setError(null)
    if (!valid) return
    setBusy(true)
    try {
      const closed = await getServices().cash.closeSession({
        sessionId: summary.id,
        countedAmount: round2(countedValue),
        notes: notes.trim() || undefined,
      })
      const diff = closed.difference ?? 0
      const detail = diff === 0
        ? 'Caja cuadrada: el conteo coincide con lo esperado.'
        : `${diff > 0 ? 'Sobrante' : 'Faltante'} de ${currency(Math.abs(diff))} respecto al efectivo esperado.`
      pushToast({
        title: 'Caja cerrada',
        description: `${closed.code} · Esperado ${currency(closed.expectedAmount ?? summary.expectedCash)} · Contado ${currency(closed.countedAmount ?? 0)} · ${detail}`,
        variant: diff === 0 ? 'success' : 'warning',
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
      size="md"
      icon={LockKeyhole}
      eyebrow="Caja y seguros"
      title="Cerrar caja del día"
      description="Compare el efectivo esperado con el conteo físico antes de cerrar la sesión."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" form="close-cash-form" className="btn-primary" disabled={busy || !valid}>
            <LockKeyhole className="h-4 w-4" /> {busy ? 'Cerrando…' : 'Confirmar cierre de caja'}
          </button>
        </>
      }
    >
      <form id="close-cash-form" onSubmit={submit} noValidate className="space-y-3.5">
        <div className="rounded-2xl border border-line bg-[#fbfaf7] p-4">
          <p className="eyebrow mb-2">Arqueo de caja · {summary.code}</p>
          <div className="space-y-1.5 text-[12.5px]">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-muted">Saldo inicial</span>
              <span className="font-bold text-ink">{currency(summary.openingAmount)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-muted">Ingresos en efectivo (movimientos)</span>
              <span className="font-bold text-brand-700">+ {currency(summary.cashIncomes)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-muted">Cobros en efectivo</span>
              <span className="font-bold text-brand-700">+ {currency(summary.cashReceipts)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold text-muted">Egresos en efectivo</span>
              <span className="font-bold text-coral-700">− {currency(summary.cashExpenses)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
              <span className="text-[13px] font-extrabold text-ink">Efectivo esperado en cajón</span>
              <span className="font-display text-[20px] font-bold leading-none text-ink">{currency(summary.expectedCash)}</span>
            </div>
          </div>
        </div>

        <FormField label="Efectivo contado (S/)" required error={attempted ? countedError ?? undefined : undefined} hint="Solo efectivo físico; tarjetas, billeteras y transferencias se concilian por separado.">
          <input
            autoFocus
            type="number"
            min={0}
            step="0.01"
            value={counted}
            onChange={(e) => setCounted(e.target.value)}
            className="field-input"
            placeholder="0.00"
            aria-invalid={attempted && !valid}
          />
        </FormField>

        {difference !== null ? (
          <div className={cn(
            'flex items-center justify-between gap-3 rounded-2xl border px-4 py-3',
            difference === 0 ? 'border-brand-100 bg-brand-50/70' : difference < 0 ? 'border-coral-200 bg-coral-50' : 'border-amber-200 bg-amber-50',
          )}>
            <div>
              <p className={cn(
                'text-[10px] font-extrabold uppercase tracking-[0.12em]',
                difference === 0 ? 'text-brand-700' : difference < 0 ? 'text-coral-700' : 'text-amber-700',
              )}>
                {difference === 0 ? 'Caja cuadrada' : difference < 0 ? 'Faltante' : 'Sobrante'}
              </p>
              <p className="mt-0.5 text-[11.5px] font-semibold text-ink-soft">
                {currency(countedValue)} − {currency(summary.expectedCash)}
              </p>
            </div>
            <p className={cn(
              'font-display text-[24px] font-bold leading-none',
              difference === 0 ? 'text-brand-900' : difference < 0 ? 'text-coral-700' : 'text-amber-700',
            )}>
              {difference > 0 ? '+' : ''}{difference < 0 ? '−' : ''}{currency(Math.abs(difference))}
            </p>
          </div>
        ) : (
          <p className="rounded-xl bg-[#fbfaf7] px-3.5 py-2.5 text-[11.5px] leading-snug text-muted">
            Ingrese el conteo físico para calcular la diferencia frente al efectivo esperado.
          </p>
        )}

        <FormField label="Observaciones del cierre (opcional)">
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input" placeholder="Ej. Vuelto entregado al turno siguiente" />
        </FormField>

        {error && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{error}</p>}
      </form>
    </Modal>
  )
}

/* -------------------------------------------------------------------------- */
/*                          Ingreso / egreso de caja                          */
/* -------------------------------------------------------------------------- */

export function MovementModal({ sessionId, initialType = 'ingreso', onClose }: {
  sessionId: string
  initialType?: CashMovementType
  onClose: () => void
}) {
  const { pushToast } = useClinic()
  const [type, setType] = useState<CashMovementType>(initialType)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('Efectivo')
  const [category, setCategory] = useState((initialType === 'ingreso' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0])
  const [description, setDescription] = useState('')
  const [reference, setReference] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const value = Number(amount)
  const amountError = amount.trim() !== '' && Number.isFinite(value) && value > 0 ? null : 'Ingrese un monto mayor a cero.'
  const descriptionError = description.trim() ? null : 'Indique la descripción del movimiento.'
  const categories = type === 'ingreso' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  const changeType = (next: CashMovementType) => {
    setType(next)
    setCategory((next === 'ingreso' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0])
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    setError(null)
    if (amountError || descriptionError) return
    setBusy(true)
    try {
      const movement = await getServices().cash.addMovement({
        sessionId,
        type,
        category,
        description: description.trim(),
        amount: round2(value),
        method,
        reference: reference.trim() || undefined,
      })
      pushToast({
        title: type === 'ingreso' ? 'Ingreso registrado' : 'Egreso registrado',
        description: `${movement.description} · ${currency(movement.amount)} · ${movement.method}`,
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
      size="md"
      icon={type === 'ingreso' ? ArrowDownLeft : ArrowUpRight}
      eyebrow="Caja del día"
      title={type === 'ingreso' ? 'Registrar ingreso de caja' : 'Registrar egreso de caja'}
      description="Movimientos manuales de caja distintos a los comprobantes de cobro."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose} disabled={busy}>Cancelar</button>
          <button type="submit" form="movement-form" className="btn-primary" disabled={busy}>
            <CheckCircle2 className="h-4 w-4" /> {busy ? 'Registrando…' : type === 'ingreso' ? 'Registrar ingreso' : 'Registrar egreso'}
          </button>
        </>
      }
    >
      <form id="movement-form" onSubmit={submit} noValidate className="space-y-3.5">
        <Segmented
          value={type}
          onChange={changeType}
          options={[
            { value: 'ingreso', label: 'Ingreso', icon: ArrowDownLeft },
            { value: 'egreso', label: 'Egreso', icon: ArrowUpRight },
          ]}
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <FormField label="Monto (S/)" required error={attempted ? amountError ?? undefined : undefined}>
            <input
              autoFocus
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
          <FormField label="Categoría" required>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="field-select">
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </FormField>
        </div>

        <FormField label="Descripción" required error={attempted ? descriptionError ?? undefined : undefined}>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="field-input"
            placeholder={type === 'ingreso' ? 'Ej. Aporte de sencillo para vuelto' : 'Ej. Movilidad y mensajería bancaria'}
            aria-invalid={attempted && !!descriptionError}
          />
        </FormField>

        <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más opciones (opcional)" hint="referencia o comprobante">
          <FormField label="Referencia o comprobante">
            <input value={reference} onChange={(e) => setReference(e.target.value)} className="field-input" placeholder="Ej. REC-0142 · OP-773201" />
          </FormField>
        </FormExtra>

        <p className={cn(
          'rounded-xl border px-3.5 py-2.5 text-[11.5px] leading-snug',
          method === 'Efectivo' ? 'border-brand-100 bg-brand-50/70 text-brand-900/80' : 'border-line bg-[#fbfaf7] text-ink-soft',
        )}>
          {method === 'Efectivo'
            ? 'El movimiento afecta el efectivo esperado del cajón al cierre.'
            : `${method} se registra en la conciliación por método de pago; no modifica el efectivo físico del cajón.`}
        </p>

        {error && <p role="alert" className="rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-[12px] font-semibold text-coral-700">{error}</p>}
      </form>
    </Modal>
  )
}
