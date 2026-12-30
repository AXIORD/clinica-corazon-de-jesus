import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, BedDouble, CheckCircle2, CreditCard, FileHeart, FileText, History,
  ListPlus, Percent, Plus, ReceiptText, Search, Stethoscope, Wallet,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { AccountMovement, Admission, ChargeCategory } from '../types'
import { accountTotals } from '../data/operations'
import { cn, currency, dateKey, formatDate, formatDateTime, formatTime, pct, plural } from '../lib/utils'
import { categoryTone, severityMeta } from '../lib/status'
import type { Tone } from '../lib/tone'
import {
  Drawer, EmptyState, FormField, InfoRow, Modal, Pill, Progress, SearchField, Segmented, Tabs, toneSoft,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { PatientInline } from '../components/PatientInline'
import { PatientSearchSelect, SearchSelect } from '../components/SearchSelect'

type AccountTab = 'cuentas' | 'movimientos' | 'servicios'
type AccountFilter = 'abiertas' | 'todas'

const CHARGE_CATEGORIES: ChargeCategory[] = ['Habitación', 'Procedimiento', 'Medicamento', 'Insumo', 'Laboratorio', 'Imágenes', 'Consulta', 'Otro']

const SERVICE_CATALOG: { category: ChargeCategory; title: string; subtitle: string; items: { description: string; price: number; detail?: string }[] }[] = [
  {
    category: 'Habitación', title: 'Habitación y estancia', subtitle: 'Tarifa diaria según área de hospitalización', items: [
      { description: 'Habitación Hospitalización', price: 180, detail: 'por día' },
      { description: 'Habitación UCI', price: 650, detail: 'por día' },
      { description: 'Habitación Maternidad', price: 260, detail: 'por día' },
      { description: 'Habitación Pediatría', price: 190, detail: 'por día' },
      { description: 'Habitación Aislamiento', price: 220, detail: 'por día' },
    ],
  },
  {
    category: 'Procedimiento', title: 'Procedimientos y cuidados', subtitle: 'Procedimientos realizados en hospitalización o consultorio', items: [
      { description: 'Curación de herida operatoria', price: 45 },
      { description: 'Retiro de puntos', price: 35 },
      { description: 'Nebulización con medicamento', price: 25 },
      { description: 'Colocación de sonda nasogástrica', price: 95 },
      { description: 'Cateterismo vesical', price: 120 },
      { description: 'Colocación de catéter venoso periférico', price: 60 },
    ],
  },
  {
    category: 'Laboratorio', title: 'Laboratorio clínico', subtitle: 'Exámenes de apoyo diagnóstico y control', items: [
      { description: 'Hemograma completo', price: 45 },
      { description: 'Perfil lipídico', price: 85 },
      { description: 'Gasometría arterial', price: 95 },
      { description: 'Panel séptico', price: 220 },
    ],
  },
  {
    category: 'Imágenes', title: 'Diagnóstico por imágenes', subtitle: 'Radiología, ecografía y tomografía', items: [
      { description: 'Radiografía de tórax (PA y lateral)', price: 85 },
      { description: 'Ecografía abdominal', price: 140 },
      { description: 'Ecocardiograma transtorácico', price: 280 },
      { description: 'Tomografía cerebral simple', price: 420 },
    ],
  },
  {
    category: 'Consulta', title: 'Consultas e interconsultas', subtitle: 'Evaluación por especialistas dentro de la clínica', items: [
      { description: 'Interconsulta médica especializada', price: 120 },
      { description: 'Valoración por especialista', price: 100 },
      { description: 'Evaluación nutricional', price: 80 },
    ],
  },
  {
    category: 'Insumo', title: 'Insumos y materiales', subtitle: 'Material médico-quirúrgico utilizado en la atención', items: [
      { description: 'Kit de curación de herida operatoria', price: 45 },
      { description: 'Set de nebulización', price: 38 },
      { description: 'Catéter venoso central', price: 320 },
    ],
  },
]

const accountsWithMeta = (state: ReturnType<typeof useClinic>['state']) => state.admissions.map((admission) => {
  const patient = state.patients.find((p) => p.id === admission.patientId)
  const bed = state.beds.find((b) => b.id === admission.bedId)
  const doctor = state.doctors.find((d) => d.id === admission.doctorId)
  const totals = accountTotals(state.accountMovements, admission.id)
  return { admission, patient, bed, doctor, totals }
})

function ChargeModal({ open, onClose, prefill }: {
  open: boolean; onClose: () => void
  prefill?: { patientId?: string; admissionId?: string; category?: ChargeCategory; description?: string; unitPrice?: number }
}) {
  const { state, addCharge } = useClinic()
  const accountPatients = state.patients.filter((p) => state.admissions.some((a) => a.patientId === p.id))
  const [form, setForm] = useState({ patientId: '', admissionId: '', category: 'Procedimiento' as ChargeCategory, description: '', quantity: '1', unitPrice: '' })
  const [template, setTemplate] = useState('')

  useEffect(() => {
    if (!open) return
    const patientId = prefill?.patientId ?? ''
    const admissionId = prefill?.admissionId ?? (patientId ? state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado')?.id ?? state.admissions.find((a) => a.patientId === patientId)?.id ?? '' : '')
    setForm({
      patientId, admissionId, category: prefill?.category ?? 'Procedimiento', description: prefill?.description ?? '',
      quantity: '1', unitPrice: prefill?.unitPrice !== undefined ? String(prefill.unitPrice) : '',
    })
    setTemplate(prefill?.description ? `${prefill.category}|${prefill.description}|${prefill.unitPrice ?? ''}` : '')
  }, [open, prefill])

  const patientAdmissions = state.admissions.filter((a) => a.patientId === form.patientId)
  const selectedAdmission = state.admissions.find((a) => a.id === form.admissionId)
  const qty = Math.max(0, Number(form.quantity) || 0)
  const unitPrice = Math.max(0, Number(form.unitPrice) || 0)
  const total = qty * unitPrice

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.patientId || !form.description.trim() || total <= 0) return
    addCharge({ patientId: form.patientId, admissionId: form.admissionId || undefined, category: form.category, description: form.description.trim(), quantity: qty, unitPrice })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={ListPlus}
      eyebrow="Servicios y cuentas"
      title="Registrar cargo en cuenta"
      description="Agregue un servicio, procedimiento, medicamento o insumo a la cuenta hospitalaria del paciente."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="charge-form" className="btn-primary" disabled={!form.patientId || !form.description.trim() || total <= 0}><CheckCircle2 className="h-4 w-4" /> Cargar {total > 0 ? currency(total) : 'a cuenta'}</button>
        </>
      }
    >
      <form id="charge-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Paciente" required>
            <PatientSearchSelect
              patients={accountPatients}
              value={form.patientId}
              required
              placeholder="Seleccione un paciente…"
              onChange={(patientId) => {
                const admission = state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado') ?? state.admissions.find((a) => a.patientId === patientId)
                setForm({ ...form, patientId, admissionId: admission?.id ?? '' })
              }}
            />
          </FormField>
          <FormField label="Cuenta / estancia" required>
            <select required value={form.admissionId} onChange={(e) => setForm({ ...form, admissionId: e.target.value })} className="field-select" disabled={!form.patientId}>
              <option value="">Seleccione una cuenta…</option>
              {patientAdmissions.map((a) => <option key={a.id} value={a.id}>{a.diagnosis.slice(0, 42)} · {formatDate(a.admittedAt)} · {a.status === 'hospitalizado' ? 'Abierta' : 'Cerrada'}</option>)}
            </select>
          </FormField>
        </div>

        <FormField label="Plantilla de servicio" hint="Seleccione un servicio frecuente para completar categoría, descripción y tarifa.">
          <SearchSelect
            value={template}
            onChange={(value) => {
              setTemplate(value)
              if (!value) return
              const [category, description, price] = value.split('|')
              setForm({ ...form, category: category as ChargeCategory, description, unitPrice: price })
            }}
            placeholder="Cargo personalizado"
            searchPlaceholder="Buscar servicio o procedimiento…"
            emptyMessage="Pruebe con otro nombre de servicio."
            ariaLabel="Plantilla de servicio"
            options={SERVICE_CATALOG.flatMap((group) => group.items.map((item) => {
              const value = `${group.category}|${item.description}|${item.price}`
              return {
                value,
                label: item.description,
                sublabel: `${group.category} · ${currency(item.price)}${item.detail ? ` · ${item.detail}` : ''}`,
                searchText: `${group.category} ${item.description} ${item.detail ?? ''}`,
              }
            }))}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Descripción del servicio" required className="sm:col-span-3">
            <input required value={form.description} onChange={(e) => { setForm({ ...form, description: e.target.value }); setTemplate('') }} className="field-input" placeholder="Ej. Curación de herida operatoria" />
          </FormField>
          <FormField label="Categoría" required>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ChargeCategory })} className="field-select">
              {CHARGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="Cantidad" required>
            <input required type="number" min={1} step="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="field-input" />
          </FormField>
          <FormField label="Tarifa unitaria (S/)" required>
            <input required type="number" min={0} step="0.01" value={form.unitPrice} onChange={(e) => { setForm({ ...form, unitPrice: e.target.value }); setTemplate('') }} className="field-input" placeholder="0.00" />
          </FormField>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3.5">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-700">Total del cargo</p>
            <p className="mt-0.5 text-[11.5px] font-semibold text-brand-800/75">{form.quantity || 0} × {currency(unitPrice)} {selectedAdmission ? `· ${selectedAdmission.service}` : ''}</p>
          </div>
          <p className="font-display text-[30px] leading-none text-brand-900">{currency(total)}</p>
        </div>
      </form>
    </Modal>
  )
}

function PaymentModal({ open, onClose, prefill }: {
  open: boolean; onClose: () => void; prefill?: { patientId?: string; admissionId?: string }
}) {
  const { state, addPayment } = useClinic()
  const accountPatients = state.patients.filter((p) => state.admissions.some((a) => a.patientId === p.id))
  const [form, setForm] = useState({ patientId: '', admissionId: '', amount: '', method: 'Efectivo', note: '' })

  useEffect(() => {
    if (!open) return
    const patientId = prefill?.patientId ?? ''
    const admissionId = prefill?.admissionId ?? (patientId ? state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado')?.id ?? state.admissions.find((a) => a.patientId === patientId)?.id ?? '' : '')
    setForm({ patientId, admissionId, amount: '', method: 'Efectivo', note: '' })
  }, [open, prefill, state.admissions])

  const totals = form.admissionId ? accountTotals(state.accountMovements, form.admissionId) : null
  const patientAdmissions = state.admissions.filter((a) => a.patientId === form.patientId)
  const balance = totals?.balance ?? 0
  const amount = Math.max(0, Number(form.amount) || 0)
  const invalid = !form.admissionId || amount <= 0 || amount > balance + 0.005
  const resulting = Math.max(0, balance - amount)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (invalid || !form.patientId) return
    addPayment({ patientId: form.patientId, admissionId: form.admissionId, amount: Number(amount.toFixed(2)), description: `${form.method} · Abono a cuenta${form.note.trim() ? ` · ${form.note.trim()}` : ''}` })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={CreditCard}
      eyebrow="Servicios y cuentas"
      title="Registrar pago o abono"
      description="Aplique un abono a la cuenta hospitalaria del paciente. El saldo se actualiza de inmediato."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="payment-form" className="btn-primary" disabled={invalid}><CheckCircle2 className="h-4 w-4" /> Registrar pago {amount > 0 ? currency(amount) : ''}</button>
        </>
      }
    >
      <form id="payment-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Paciente" required>
            <PatientSearchSelect
              patients={accountPatients}
              value={form.patientId}
              required
              placeholder="Seleccione un paciente…"
              onChange={(patientId) => {
                const admission = state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado') ?? state.admissions.find((a) => a.patientId === patientId)
                setForm({ ...form, patientId, admissionId: admission?.id ?? '', amount: '' })
              }}
            />
          </FormField>
          <FormField label="Cuenta / estancia" required>
            <select required value={form.admissionId} onChange={(e) => setForm({ ...form, admissionId: e.target.value, amount: '' })} className="field-select" disabled={!form.patientId}>
              <option value="">Seleccione una cuenta…</option>
              {patientAdmissions.map((a) => <option key={a.id} value={a.id}>{a.diagnosis.slice(0, 38)} · {formatDate(a.admittedAt)}</option>)}
            </select>
          </FormField>
        </div>

        {totals && (
          <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-line bg-[#fbfaf7] p-4">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Cargos netos</p>
              <p className="mt-1 text-[16px] font-extrabold text-ink">{currency(totals.charges - totals.discounts)}</p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Pagado</p>
              <p className="mt-1 text-[16px] font-extrabold text-brand-700">{currency(totals.paid)}</p>
            </div>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Saldo pendiente</p>
              <p className={cn('mt-1 text-[16px] font-extrabold', balance > 0 ? 'text-coral-600' : 'text-brand-700')}>{currency(balance)}</p>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Monto del pago (S/)" required hint={balance > 0 ? `Saldo pendiente: ${currency(balance)}` : 'Seleccione una cuenta con saldo pendiente.'}>
            <div className="flex gap-2">
              <input required type="number" min={0.01} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="field-input" placeholder="0.00" disabled={balance <= 0} />
              {balance > 0 && <button type="button" onClick={() => setForm({ ...form, amount: balance.toFixed(2) })} className="btn-secondary shrink-0 px-3 text-[11px]">Saldo total</button>}
            </div>
          </FormField>
          <FormField label="Método de pago" required>
            <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="field-select">
              {['Efectivo', 'Tarjeta', 'Yape / Plin', 'Transferencia'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </FormField>
          <FormField label="Observación" hint="Opcional (N.º de operación, voucher, nota)." className="sm:col-span-2">
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="field-input" placeholder="Ej. OP-458720 · Abono realizado por familiar" />
          </FormField>
        </div>

        {totals && balance > 0 && amount > 0 && (
          <div className={cn('flex items-center justify-between rounded-2xl border px-4 py-3.5', invalid ? 'border-red-200 bg-red-50' : 'border-brand-100 bg-brand-50/70')}>
            <div>
              <p className={cn('text-[10px] font-extrabold uppercase tracking-[0.12em]', invalid ? 'text-red-700' : 'text-brand-700')}>{invalid ? 'Monto inválido' : 'Nuevo saldo después del pago'}</p>
              <p className={cn('mt-0.5 text-[11.5px] font-semibold', invalid ? 'text-red-700' : 'text-brand-800/75')}>{invalid ? 'El monto supera el saldo pendiente de la cuenta.' : `${currency(balance)} − ${currency(amount)}`}</p>
            </div>
            <p className={cn('font-display text-[28px] leading-none', invalid ? 'text-red-700' : 'text-brand-900')}>{invalid ? '—' : currency(resulting)}</p>
          </div>
        )}
      </form>
    </Modal>
  )
}

function DiscountModal({ open, onClose, prefill }: {
  open: boolean; onClose: () => void; prefill?: { patientId?: string; admissionId?: string }
}) {
  const { state, addDiscount } = useClinic()
  const accountPatients = state.patients.filter((p) => state.admissions.some((a) => a.patientId === p.id))
  const [form, setForm] = useState({ patientId: '', admissionId: '', amount: '', concept: 'Convenio institucional', note: '' })

  useEffect(() => {
    if (!open) return
    const patientId = prefill?.patientId ?? ''
    const admissionId = prefill?.admissionId ?? (patientId ? state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado')?.id ?? state.admissions.find((a) => a.patientId === patientId)?.id ?? '' : '')
    setForm({ patientId, admissionId, amount: '', concept: 'Convenio institucional', note: '' })
  }, [open, prefill, state.admissions])

  const totals = form.admissionId ? accountTotals(state.accountMovements, form.admissionId) : null
  const patientAdmissions = state.admissions.filter((a) => a.patientId === form.patientId)
  const balance = totals?.balance ?? 0
  const amount = Math.max(0, Number(form.amount) || 0)
  const invalid = !form.admissionId || amount <= 0 || amount > balance + 0.005
  const resulting = Math.max(0, balance - amount)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (invalid || !form.patientId) return
    addDiscount({ patientId: form.patientId, admissionId: form.admissionId, amount, description: `${form.concept}${form.note.trim() ? ` · ${form.note.trim()}` : ''}` })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={Percent}
      eyebrow="Servicios y cuentas"
      title="Aplicar descuento o convenio"
      description="Registre un descuento institucional, por pronto pago o ajuste administrativo. Se refleja como movimiento y reduce el saldo pendiente."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="discount-form" className="btn-primary" disabled={invalid}><CheckCircle2 className="h-4 w-4" /> Aplicar descuento {amount > 0 ? currency(amount) : ''}</button>
        </>
      }
    >
      <form id="discount-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Paciente" required>
            <PatientSearchSelect
              patients={accountPatients}
              value={form.patientId}
              required
              placeholder="Seleccione un paciente…"
              onChange={(patientId) => {
                const admission = state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado') ?? state.admissions.find((a) => a.patientId === patientId)
                setForm({ ...form, patientId, admissionId: admission?.id ?? '', amount: '' })
              }}
            />
          </FormField>
          <FormField label="Cuenta / estancia" required>
            <select required value={form.admissionId} onChange={(e) => setForm({ ...form, admissionId: e.target.value, amount: '' })} className="field-select" disabled={!form.patientId}>
              <option value="">Seleccione una cuenta…</option>
              {patientAdmissions.map((a) => <option key={a.id} value={a.id}>{a.diagnosis.slice(0, 38)} · {formatDate(a.admittedAt)}</option>)}
            </select>
          </FormField>
        </div>

        {totals && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-[#fbfaf7] px-4 py-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Saldo pendiente actual</p>
              <p className="mt-0.5 text-[16px] font-extrabold text-ink">{currency(balance)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-muted">Descuentos ya aplicados</p>
              <p className="mt-0.5 text-[13px] font-bold text-ink-soft">− {currency(totals.discounts)}</p>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Monto del descuento (S/)" required hint={balance > 0 ? `Saldo disponible para descontar: ${currency(balance)}` : 'Seleccione una cuenta con saldo pendiente.'}>
            <div className="flex gap-2">
              <input required type="number" min={0.01} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="field-input" placeholder="0.00" disabled={balance <= 0} />
              {balance > 0 && <button type="button" onClick={() => setForm({ ...form, amount: balance.toFixed(2) })} className="btn-secondary shrink-0 px-3 text-[11px]">Saldo total</button>}
            </div>
          </FormField>
          <FormField label="Concepto" required>
            <select value={form.concept} onChange={(e) => setForm({ ...form, concept: e.target.value })} className="field-select">
              {['Convenio institucional', 'Descuento por pronto pago', 'Cortesía / exoneración', 'Ajuste administrativo'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="Detalle o sustento" hint="Opcional (N.º de convenio, autorización, acta)." className="sm:col-span-2">
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="field-input" placeholder="Ej. Convenio empresa · carta N.º 124-2026" />
          </FormField>
        </div>

        {totals && balance > 0 && amount > 0 && (
          <div className={cn('flex items-center justify-between rounded-2xl border px-4 py-3.5', invalid ? 'border-red-200 bg-red-50' : 'border-brand-100 bg-brand-50/70')}>
            <div>
              <p className={cn('text-[10px] font-extrabold uppercase tracking-[0.12em]', invalid ? 'text-red-700' : 'text-brand-700')}>{invalid ? 'Monto inválido' : 'Nuevo saldo después del descuento'}</p>
              <p className={cn('mt-0.5 text-[11.5px] font-semibold', invalid ? 'text-red-700' : 'text-brand-800/75')}>{invalid ? 'El descuento no puede superar el saldo pendiente.' : `${currency(balance)} − ${currency(amount)}`}</p>
            </div>
            <p className={cn('font-display text-[28px] font-bold leading-none tracking-[-0.04em]', invalid ? 'text-red-700' : 'text-brand-900')}>{invalid ? '—' : currency(resulting)}</p>
          </div>
        )}
      </form>
    </Modal>
  )
}

export function Accounts() {
  const { state } = useClinic()
  const navigate = useNavigate()
  const [tab, setTab] = useState<AccountTab>('cuentas')
  const [accountFilter, setAccountFilter] = useState<AccountFilter>('abiertas')
  const [query, setQuery] = useState('')
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string | null>(null)
  const [ledgerQuery, setLedgerQuery] = useState('')
  const [ledgerType, setLedgerType] = useState<'todos' | 'cargo' | 'pago' | 'descuento'>('todos')
  const [chargeModal, setChargeModal] = useState<{ open: boolean; prefill?: { patientId?: string; admissionId?: string; category?: ChargeCategory; description?: string; unitPrice?: number } }>({ open: false })
  const [paymentModal, setPaymentModal] = useState<{ open: boolean; prefill?: { patientId?: string; admissionId?: string } }>({ open: false })
  const [discountModal, setDiscountModal] = useState<{ open: boolean; prefill?: { patientId?: string; admissionId?: string } }>({ open: false })

  const accounts = useMemo(() => accountsWithMeta(state), [state])
  const activeAccounts = accounts.filter((a) => a.admission.status === 'hospitalizado')
  const totalsActive = activeAccounts.reduce((acc, item) => ({
    charges: acc.charges + item.totals.charges - item.totals.discounts,
    paid: acc.paid + item.totals.paid,
    balance: acc.balance + item.totals.balance,
  }), { charges: 0, paid: 0, balance: 0 })

  const accountRows = accounts
    .filter(({ admission }) => accountFilter === 'todas' || admission.status === 'hospitalizado')
    .filter(({ patient, admission, bed, doctor }) => {
      const q = query.trim().toLowerCase()
      return !q || `${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${admission.diagnosis} ${admission.service} ${bed?.code ?? ''} ${doctor?.name ?? ''}`.toLowerCase().includes(q)
    })
    .sort((a, b) => {
      if (a.admission.status !== b.admission.status) return a.admission.status === 'hospitalizado' ? -1 : 1
      return b.totals.balance - a.totals.balance
    })

  const ledger = useMemo(() => {
    return [...state.accountMovements]
      .filter((m) => {
        const patient = state.patients.find((p) => p.id === m.patientId)
        const q = ledgerQuery.trim().toLowerCase()
        const matchesQuery = !q || `${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${m.description} ${m.category} ${m.source ?? ''}`.toLowerCase().includes(q)
        const matchesType = ledgerType === 'todos' || m.type === ledgerType
        return matchesQuery && matchesType
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [state.accountMovements, state.patients, ledgerQuery, ledgerType])

  const accountsPager = usePagination(accountRows, 10, `${query}|${accountFilter}`)
  const ledgerPager = usePagination(ledger, 10, `${ledgerQuery}|${ledgerType}`)
  const ledgerTotals = ledger.reduce((acc, m) => {
    if (m.type === 'cargo') acc.charges += m.amount
    else if (m.type === 'pago') acc.paid += m.amount
    else acc.discounts += m.amount
    return acc
  }, { charges: 0, paid: 0, discounts: 0 })

  const selected = accounts.find((item) => item.admission.id === selectedAdmissionId)

  const accountState = (admission: Admission, totals: { charges: number; discounts: number; paid: number; balance: number }): { label: string; tone: Tone } => {
    if (admission.status === 'egresado' && totals.balance <= 0.005) return { label: 'Cerrada', tone: 'neutral' }
    if (totals.balance <= 0.005) return { label: 'Al día', tone: 'green' }
    if (totals.paid <= 0) return { label: 'Sin abonos', tone: 'red' }
    return { label: 'Saldo pendiente', tone: 'amber' }
  }

  const chargeFromCatalog = (category: ChargeCategory, description: string, price: number) => {
    setChargeModal({ open: true, prefill: { category, description, unitPrice: price } })
  }

  return (
    <ModulePage>
      <ModuleHeader
        title="Servicios y cuentas hospitalarias"
        description="Cargos, abonos, descuentos y estado de cuenta."
        actions={
          <>
            <button className="btn-secondary" onClick={() => setPaymentModal({ open: true })}><CreditCard className="h-4 w-4" /> Registrar pago</button>
            <button className="btn-primary" onClick={() => setChargeModal({ open: true })}><Plus className="h-4 w-4" /> Registrar cargo</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: ReceiptText, tone: 'brand', label: 'Cuentas hospitalarias abiertas', value: activeAccounts.length, hint: `${activeAccounts.filter((a) => a.totals.balance > 0.005).length} con saldo pendiente`, onClick: () => { setTab('cuentas'); setAccountFilter('abiertas') }, active: tab === 'cuentas' },
          { icon: ArrowUpRight, tone: 'coral', label: 'Cargos de cuentas abiertas', value: currency(totalsActive.charges), hint: 'netos' },
          { icon: ArrowDownLeft, tone: 'green', label: 'Abonos recibidos', value: currency(totalsActive.paid), hint: `${pct(totalsActive.paid, totalsActive.charges || 1)}% cobrado` },
          { icon: Wallet, tone: 'amber', label: 'Saldo por cobrar', value: currency(totalsActive.balance), hint: 'por cobrar', onClick: () => setTab('cuentas'), active: tab === 'cuentas' },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Tabs
            size="sm"
            active={tab}
            onChange={(value) => setTab(value as AccountTab)}
            tabs={[
              { id: 'cuentas', label: 'Cuentas de pacientes', count: activeAccounts.length, icon: ReceiptText },
              { id: 'movimientos', label: 'Movimientos', count: state.accountMovements.length, icon: History },
              { id: 'servicios', label: 'Servicios y tarifas', icon: ListPlus },
            ]}
          />
          {tab === 'cuentas' && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <SearchField value={query} onChange={setQuery} placeholder="Buscar paciente, cama, servicio…" className="w-full sm:w-56" inputClassName="!h-9 !text-[12px]" />
              <Segmented value={accountFilter} onChange={setAccountFilter} options={[{ value: 'abiertas', label: `Abiertas (${activeAccounts.length})` }, { value: 'todas', label: `Todas (${accounts.length})` }]} />
            </div>
          )}
          {tab === 'movimientos' && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <SearchField value={ledgerQuery} onChange={setLedgerQuery} placeholder="Buscar paciente, concepto…" className="w-full sm:w-56" inputClassName="!h-9 !text-[12px]" />
              <select value={ledgerType} onChange={(e) => setLedgerType(e.target.value as 'todos' | 'cargo' | 'pago' | 'descuento')} className="field-select !h-9 w-full sm:w-[165px] !text-[12px]">
                <option value="todos">Todos los movimientos</option>
                <option value="cargo">Solo cargos</option>
                <option value="pago">Solo pagos</option>
                <option value="descuento">Solo descuentos</option>
              </select>
            </div>
          )}
        </div>

        {tab === 'cuentas' && (
          <>
          <TableScroll>
            <table className="table-base table-compact table-dense min-w-[880px] [&_tbody_td]:!py-1">
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>Servicio / cama</th>
                  <th>Estancia</th>
                  <th>Cargos</th>
                  <th>Abonos</th>
                  <th>Saldo</th>
                  <th>Estado de cuenta</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {accountsPager.items.map(({ admission, patient, bed, doctor, totals }) => {
                  const status = accountState(admission, totals)
                  const paidPct = pct(totals.paid, totals.charges - totals.discounts || 1)
                  if (!patient) return null
                  return (
                    <tr key={admission.id} className="cursor-pointer" onClick={() => setSelectedAdmissionId(admission.id)}>
                      <td><PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · ${patient.insurer} · ${ageShort(patient.birthDate)}`} /></td>
                      <td>
                        <div className="max-w-[190px]">
                          <p className="truncate text-[12.5px] font-bold text-ink">{admission.service}</p>
                          <p className="truncate text-[11px] font-semibold text-muted">{bed?.area} · {bed?.code} · {doctor?.name}</p>
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <Pill tone={admission.status === 'hospitalizado' ? 'brand' : 'neutral'}>{admission.status === 'hospitalizado' ? 'Abierta' : 'Cerrada'}</Pill>
                        <p className="mt-1 text-[10.5px] font-semibold text-muted">desde {formatDate(admission.admittedAt)}</p>
                      </td>
                      <td className="whitespace-nowrap text-[12.5px] font-bold text-ink">{currency(totals.charges - totals.discounts)}</td>
                      <td className="whitespace-nowrap text-[12.5px] font-bold text-brand-700">{currency(totals.paid)}</td>
                      <td className={cn('whitespace-nowrap text-[13px] font-extrabold', totals.balance > 0.005 ? 'text-coral-600' : 'text-brand-700')}>{currency(totals.balance)}</td>
                      <td>
                        <div className="w-[128px]">
                          <div className="flex items-center justify-between gap-2">
                            <Pill tone={status.tone}>{status.label}</Pill>
                            <span className="text-[10px] font-bold text-muted">{paidPct}%</span>
                          </div>
                          <Progress value={paidPct} tone={status.tone === 'red' ? 'coral' : status.tone === 'amber' ? 'amber' : 'brand'} className="mt-1.5 h-1.5" />
                        </div>
                      </td>
                      <td>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-muted"><ArrowRight className="h-3.5 w-3.5" /></span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {accountRows.length === 0 && <EmptyState icon={Search} title="Sin cuentas que coincidan" description="Ajuste el buscador o cambie el filtro de cuentas." action={<button className="btn-secondary" onClick={() => { setQuery(''); setAccountFilter('todas') }}>Limpiar filtros</button>} />}
          </TableScroll>
          {accountRows.length > 0 && <Pagination page={accountsPager.page} totalPages={accountsPager.totalPages} total={accountsPager.total} from={accountsPager.from} to={accountsPager.to} onPageChange={accountsPager.setPage} label="cuentas" />}
          </>
        )}

        {tab === 'movimientos' && (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 border-b border-line-soft bg-[#fbfaf7] px-4 py-2 text-[11px] font-medium text-muted">
              <span>{plural(ledger.length, 'movimiento encontrado', 'movimientos encontrados')}</span>
              <span>Cargos: <span className="font-extrabold text-ink">{currency(ledgerTotals.charges)}</span></span>
              <span>Pagos: <span className="font-extrabold text-brand-700">{currency(ledgerTotals.paid)}</span></span>
              <span>Descuentos: <span className="font-extrabold text-ink">{currency(ledgerTotals.discounts)}</span></span>
            </div>
            <TableScroll>
              <table className="table-base table-compact table-dense min-w-[940px]">
                <thead>
                  <tr><th>Fecha y hora</th><th>Paciente</th><th>Concepto</th><th>Categoría</th><th>Cant. × tarifa</th><th>Monto</th><th>Origen</th></tr>
                </thead>
                <tbody>
                  {ledgerPager.items.map((mov) => {
                    const patient = state.patients.find((p) => p.id === mov.patientId)
                    const isCharge = mov.type === 'cargo'
                    const isDiscount = mov.type === 'descuento'
                    return (
                      <tr key={mov.id}>
                        <td className="whitespace-nowrap text-[12px] font-bold text-ink">{formatDate(mov.date)}<span className="block text-[10.5px] font-semibold text-muted">{formatTime(mov.date)}</span></td>
                        <td>
                          <p className="max-w-[180px] truncate text-[12px] font-extrabold text-ink">{patient?.name ?? 'Paciente'}</p>
                          <p className="text-[10.5px] font-semibold text-muted">{patient?.historyNumber}</p>
                        </td>
                        <td><p className="max-w-[260px] truncate text-[12px] font-semibold text-ink-soft">{mov.description}</p></td>
                        <td><Pill tone={isDiscount ? 'coral' : categoryTone[mov.category] ?? 'neutral'}>{isDiscount ? 'Descuento' : mov.category}</Pill></td>
                        <td className="whitespace-nowrap text-[11.5px] font-semibold text-muted">{mov.type === 'pago' || isDiscount ? '—' : `${mov.quantity} × ${currency(mov.unitPrice)}`}</td>
                        <td className={cn('whitespace-nowrap text-[13px] font-extrabold', isCharge ? 'text-ink' : isDiscount ? 'text-coral-700' : 'text-brand-700')}>{isCharge ? '' : '− '}{currency(mov.amount)}</td>
                        <td className="whitespace-nowrap text-[11px] font-semibold text-muted">{mov.source ?? 'Facturación'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {ledger.length === 0 && <EmptyState icon={History} title="Sin movimientos" description="No hay cargos ni pagos que coincidan con los filtros seleccionados." action={<button className="btn-secondary" onClick={() => { setLedgerQuery(''); setLedgerType('todos') }}>Limpiar filtros</button>} />}
            </TableScroll>
            {ledger.length > 0 && <Pagination page={ledgerPager.page} totalPages={ledgerPager.totalPages} total={ledgerPager.total} from={ledgerPager.from} to={ledgerPager.to} onPageChange={ledgerPager.setPage} label="movimientos" />}
          </>
        )}

        {tab === 'servicios' && (
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto bg-[#fbfaf7] p-3.5">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Catálogo de servicios y tarifas de referencia</h2>
                <p className="mt-0.5 text-[12px] text-muted">Seleccione un servicio para cargarlo directamente a la cuenta de un paciente.</p>
              </div>
              <span className="self-start text-[11px] font-medium text-muted sm:self-auto">Tarifas vigentes</span>
            </div>
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {SERVICE_CATALOG.map((group) => (
                <section key={group.category} className="card overflow-hidden">
                  <div className="flex items-start gap-3 border-b border-line-soft p-4">
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border', toneSoft[categoryTone[group.category] ?? 'neutral'])}>
                      {group.category === 'Habitación' ? <BedDouble className="h-[18px] w-[18px]" /> : group.category === 'Laboratorio' ? <FileText className="h-[18px] w-[18px]" /> : group.category === 'Consulta' ? <Stethoscope className="h-[18px] w-[18px]" /> : <ListPlus className="h-[18px] w-[18px]" />}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[14.5px] font-extrabold text-ink">{group.title}</h3>
                        <Pill tone={categoryTone[group.category] ?? 'neutral'}>{group.category}</Pill>
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-muted">{group.subtitle}</p>
                    </div>
                  </div>
                  <div className="divide-y divide-line-soft">
                    {group.items.map((item) => (
                      <div key={item.description} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-bold leading-snug text-ink">{item.description}</p>
                          {item.detail && <p className="text-[10.5px] font-semibold text-muted">{item.detail}</p>}
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="text-[12.5px] font-extrabold text-ink">{currency(item.price)}</span>
                          <button onClick={() => chargeFromCatalog(group.category, item.description, item.price)} className="btn-secondary btn-sm !px-2.5 !py-1.5"><Plus className="h-3.5 w-3.5" /> Cargar</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        )}
      </ModuleWorkspace>

      {selected && (
        <AccountDrawer
          account={selected}
          onClose={() => setSelectedAdmissionId(null)}
          onCharge={() => setChargeModal({ open: true, prefill: { patientId: selected.admission.patientId, admissionId: selected.admission.id } })}
          onPayment={() => setPaymentModal({ open: true, prefill: { patientId: selected.admission.patientId, admissionId: selected.admission.id } })}
          onDiscount={() => setDiscountModal({ open: true, prefill: { patientId: selected.admission.patientId, admissionId: selected.admission.id } })}
          onHistory={() => { const id = selected.admission.patientId; setSelectedAdmissionId(null); navigate(`/historias/${id}`) }}
        />
      )}

      <ChargeModal open={chargeModal.open} prefill={chargeModal.prefill} onClose={() => setChargeModal({ open: false })} />
      <PaymentModal open={paymentModal.open} prefill={paymentModal.prefill} onClose={() => setPaymentModal({ open: false })} />
      <DiscountModal open={discountModal.open} prefill={discountModal.prefill} onClose={() => setDiscountModal({ open: false })} />
    </ModulePage>
  )
}

function ageShort(birthDate: string) {
  const birth = new Date(birthDate)
  const age = Math.max(0, new Date().getFullYear() - birth.getFullYear())
  return `${age} años`
}

function AccountDrawer({ account, onClose, onCharge, onPayment, onDiscount, onHistory }: {
  account: ReturnType<typeof accountsWithMeta>[number]
  onClose: () => void; onCharge: () => void; onPayment: () => void; onDiscount: () => void; onHistory: () => void
}) {
  const { admission, patient, bed, doctor, totals } = account
  const status = admission.status === 'egresado' && totals.balance <= 0.005 ? { label: 'Cuenta cerrada', tone: 'neutral' as Tone } : totals.balance <= 0.005 ? { label: 'Al día', tone: 'green' as Tone } : totals.paid <= 0 ? { label: 'Sin abonos', tone: 'red' as Tone } : { label: 'Saldo pendiente', tone: 'amber' as Tone }
  const paidPct = pct(totals.paid, totals.charges - totals.discounts || 1)
  const movements = [...totals.rows].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const grouped = movements.reduce<Record<string, AccountMovement[]>>((acc, mov) => {
    const key = dateKey(mov.date)
    acc[key] = acc[key] ? [...acc[key], mov] : [mov]
    return acc
  }, {})

  return (
    <Drawer
      open
      onClose={onClose}
      size="xl"
      eyebrow={<div className="flex flex-wrap items-center gap-2"><span className="eyebrow text-brand-600">Estado de cuenta hospitalaria</span><Pill tone={status.tone}>{status.label}</Pill></div>}
      title={patient?.name ?? 'Paciente'}
      subtitle={patient ? `${patient.historyNumber} · ${patient.insurer} · ${admission.service} · ${bed?.area} ${bed?.code}` : undefined}
      footer={
        <>
          <button className="btn-ghost" onClick={onHistory}><FileHeart className="h-4 w-4" /> Historia clínica</button>
          <button className="btn-secondary" onClick={onPayment} disabled={totals.balance <= 0.005}><CreditCard className="h-4 w-4" /> Registrar pago</button>
          <button className="btn-primary" onClick={onCharge}><Plus className="h-4 w-4" /> Registrar cargo</button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-[26px] bg-brand-900 p-5 text-white">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-brand-200/65">Saldo pendiente</p>
              <p className="mt-1.5 font-display text-[44px] leading-none">{currency(totals.balance)}</p>
              <p className="mt-2 text-[11.5px] font-semibold text-brand-100/70">Cargos {currency(totals.charges - totals.discounts)} · Abonos {currency(totals.paid)}</p>
            </div>
            <div className="w-full sm:w-[220px]">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-brand-100/80"><span>Avance de pago</span><span className="text-white">{paidPct}%</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-coral-400 transition-all duration-700" style={{ width: `${Math.min(100, paidPct)}%` }} />
              </div>
              <p className="mt-2 text-[10.5px] font-semibold text-brand-100/55">{admission.status === 'hospitalizado' ? `Cuenta abierta · ${daysLabel(admission.admittedAt)}` : `Cuenta cerrada · ${formatDate(admission.dischargedAt ?? admission.admittedAt)}`}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line p-4">
            <p className="eyebrow mb-2">Datos de la estancia</p>
            <div className="divide-y divide-line-soft">
              <InfoRow label="Diagnóstico" value={<span className="block max-w-[230px]">{admission.diagnosis}</span>} />
              <InfoRow label="Médico tratante" value={doctor?.name} />
              <InfoRow label="Ingreso" value={formatDateTime(admission.admittedAt)} />
              <InfoRow label="Egreso" value={admission.dischargedAt ? formatDateTime(admission.dischargedAt) : 'En curso'} />
              <InfoRow label="Estado clínico" value={<Pill tone={severityMeta[admission.severity].tone}>{severityMeta[admission.severity].label}</Pill>} />
            </div>
          </div>
          <div className="rounded-2xl border border-line p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="eyebrow">Resumen económico</p>
              <button onClick={onDiscount} disabled={totals.balance <= 0.005} className="btn-secondary btn-sm !h-7 !px-2.5 !py-1 !text-[10.5px]">
                <Percent className="h-3 w-3" /> Aplicar descuento
              </button>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Total de cargos', value: totals.charges, tone: 'text-ink' },
                { label: 'Descuentos / convenios', value: totals.discounts, tone: 'text-ink-soft', negative: true },
                { label: 'Total abonado', value: totals.paid, tone: 'text-brand-700', negative: true },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 text-[12.5px]">
                  <span className="font-semibold text-muted">{row.label}</span>
                  <span className={cn('font-extrabold', row.tone)}>{row.negative ? '− ' : ''}{currency(row.value)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5">
                <span className="text-[12.5px] font-extrabold text-ink">Saldo pendiente</span>
                <span className={cn('text-[16px] font-extrabold', totals.balance > 0.005 ? 'text-coral-600' : 'text-brand-700')}>{currency(totals.balance)}</span>
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-[#fbfaf7] px-3 py-2.5 text-[10.5px] font-semibold leading-relaxed text-muted">Los cargos por medicamentos pueden originarse en la dispensación de farmacia y los de laboratorio al publicar resultados.</p>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[14px] font-extrabold text-ink">Detalle de movimientos</p>
            <span className="text-[11px] font-medium text-muted">{plural(movements.length, 'movimiento', 'movimientos')}</span>
          </div>
          <div className="space-y-4">
            {Object.entries(grouped).map(([day, rows]) => (
              <div key={day}>
                <p className="mb-2 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-muted">{formatDate(day, 'long')}</p>
                <div className="overflow-hidden rounded-2xl border border-line">
                  {rows.map((mov) => {
                    const isCharge = mov.type === 'cargo'
                    return (
                      <div key={mov.id} className="flex items-start gap-3 border-b border-line-soft px-4 py-3 last:border-b-0">
                        <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border', toneSoft[categoryTone[mov.category] ?? 'neutral'])}>
                          {isCharge ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-extrabold leading-snug text-ink">{mov.description}</p>
                          <p className="mt-0.5 text-[10.5px] font-semibold text-muted">{formatTime(mov.date)} · {isCharge ? `${mov.quantity} × ${currency(mov.unitPrice)}` : mov.source ?? 'Caja'} · {mov.createdBy}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className={cn('text-[13px] font-extrabold', isCharge ? 'text-ink' : 'text-brand-700')}>{isCharge ? '' : '− '}{currency(mov.amount)}</p>
                          <Pill tone={isCharge ? 'neutral' : 'green'} className="mt-1">{mov.category}</Pill>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
            {movements.length === 0 && <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-[12.5px] font-semibold text-muted">Esta cuenta aún no tiene movimientos.</div>}
          </div>
        </div>
      </div>
    </Drawer>
  )
}

function daysLabel(from: string) {
  const days = Math.max(1, Math.floor((Date.now() - new Date(from).getTime()) / 86400000) + 1)
  return `${plural(days, 'día', 'días')} de estancia`
}
