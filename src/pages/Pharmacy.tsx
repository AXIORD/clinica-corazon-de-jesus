import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, Boxes, CalendarClock, CheckCircle2, Eye, History, Info,
  PackageMinus, PackagePlus, Pencil, Pill as PillIcon, Plus, ReceiptText, Scale, Search, ShoppingCart, Trash2,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { InventoryMovement, Medication, MedicationCategory, Prescription, Sale } from '../types'
import { daysUntil, getStockAlerts } from '../lib/alerts'
import { cn, currency, dateKey, formatDate, formatDateTime, formatTime, offsetDate, pct, plural } from '../lib/utils'
import { prescriptionStatusMeta } from '../lib/status'
import type { Tone } from '../lib/tone'
import {
  Drawer, EmptyState, FormField, FormExtra, Modal, Pill, Progress, SearchField, Tabs,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { PatientInline } from '../components/PatientInline'
import { PatientSearchSelect, SearchSelect } from '../components/SearchSelect'
import { DateField } from '../components/DateField'

type PharmacyTab = 'recetas' | 'inventario' | 'movimientos' | 'ventas'
type RxFilter = 'pendientes' | 'dispensadas' | 'todas'
type StockFilter = 'todos' | 'bajo' | 'vencer' | 'agotados'

const CATEGORIES: MedicationCategory[] = ['Analgésico', 'Antibiótico', 'Antiinflamatorio', 'Cardiovascular', 'Endocrino', 'Gastrointestinal', 'Respiratorio', 'Insumo', 'Otro']

const movementMeta: Record<InventoryMovement['type'], { tone: Tone; sign: string }> = {
  entrada: { tone: 'green', sign: '+' },
  salida: { tone: 'amber', sign: '−' },
  ajuste: { tone: 'neutral', sign: '−' },
  dispensación: { tone: 'violet', sign: '−' },
  venta: { tone: 'coral', sign: '−' },
}

const paymentTone: Record<Sale['paymentMethod'], Tone> = {
  Efectivo: 'green', Tarjeta: 'blue', 'Yape / Plin': 'violet', Transferencia: 'amber',
}

const itemStock = (medications: Medication[], medicationName: string) => {
  const lower = medicationName.toLowerCase()
  return medications.find((m) => m.name.toLowerCase() === lower) ?? medications.find((m) => m.generic.toLowerCase() === lower)
}

const UNIT_PLURALS: Record<string, string> = {
  tableta: 'tabletas', cápsula: 'cápsulas', frasco: 'frascos', pluma: 'plumas', inhalador: 'inhaladores', jeringa: 'jeringas', bolsa: 'bolsas', caja: 'cajas',
}
const unitLabel = (unit: string, count: number) => (count === 1 ? unit : UNIT_PLURALS[unit] ?? unit)

function MedicationFormModal({ open, onClose, medication }: { open: boolean; onClose: () => void; medication: Medication | null }) {
  const { addMedication, updateMedication } = useClinic()
  const [form, setForm] = useState({
    name: '', generic: '', presentation: 'Tableta', category: 'Analgésico' as MedicationCategory, stock: '0', minStock: '20', unit: 'tableta',
    lot: '', expiryDate: offsetDate(365), price: '1.00', location: 'Estante A-1', requiresPrescription: 'si',
  })

  useEffect(() => {
    if (!open) return
    if (medication) {
      setForm({
        name: medication.name, generic: medication.generic, presentation: medication.presentation, category: medication.category, stock: String(medication.stock),
        minStock: String(medication.minStock), unit: medication.unit, lot: medication.lot, expiryDate: medication.expiryDate, price: String(medication.price),
        location: medication.location, requiresPrescription: medication.requiresPrescription ? 'si' : 'no',
      })
    } else {
      setForm({ name: '', generic: '', presentation: 'Tableta', category: 'Analgésico', stock: '0', minStock: '20', unit: 'tableta', lot: '', expiryDate: offsetDate(365), price: '1.00', location: 'Estante A-1', requiresPrescription: 'si' })
    }
  }, [open, medication])

  const [showMore, setShowMore] = useState(false)
  useEffect(() => {
    if (open) setShowMore(false)
  }, [open, medication])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.name.trim() || !form.generic.trim() || !form.presentation.trim()) return
    const base = {
      name: form.name.trim(), generic: form.generic.trim() || form.name.trim(), presentation: form.presentation.trim() || 'Tableta', category: form.category,
      minStock: Math.max(0, Number(form.minStock) || 0), unit: form.unit.trim() || 'unidad', lot: form.lot.trim().toUpperCase() || 'S/L', expiryDate: form.expiryDate || offsetDate(365),
      price: Math.max(0, Number(form.price) || 0), location: form.location.trim() || 'Almacén general', requiresPrescription: form.requiresPrescription === 'si',
    }
    if (medication) {
      updateMedication(medication.id, base)
    } else {
      addMedication({ ...base, stock: Math.max(0, Number(form.stock) || 0) })
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={PillIcon}
      eyebrow="Catálogo de farmacia"
      title={medication ? 'Editar medicamento' : 'Nuevo medicamento o insumo'}
      description={medication ? 'Actualice los datos esenciales del producto.' : 'Datos esenciales del producto. Lote, ubicación y vencimiento son opcionales.'}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="medication-form" className="btn-primary"><CheckCircle2 className="h-4 w-4" /> {medication ? 'Guardar cambios' : 'Agregar al catálogo'}</button>
        </>
      }
    >
      <form id="medication-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Nombre comercial y concentración" required className="sm:col-span-2">
            <input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field-input" placeholder="Ej. Azitromicina 500 mg" />
          </FormField>
          <FormField label="Nombre genérico" required>
            <input required value={form.generic} onChange={(e) => setForm({ ...form, generic: e.target.value })} className="field-input" placeholder="Ej. Azitromicina" />
          </FormField>
          <FormField label="Presentación" required>
            <input required value={form.presentation} onChange={(e) => setForm({ ...form, presentation: e.target.value })} className="field-input" placeholder="Ej. Tableta recubierta" />
          </FormField>
          <FormField label="Categoría" required>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MedicationCategory })} className="field-select">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="Precio unitario (S/)" required>
            <input required type="number" step="0.01" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="field-input" />
          </FormField>
          {!medication ? (
            <FormField label="Stock inicial" required hint={`Se descuenta en ventas y dispensación (${form.unit || 'unidad'}).`}>
              <input required type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="field-input" />
            </FormField>
          ) : (
            <FormField label="Stock actual" hint="Use Entrada o Salida para modificarlo.">
              <input disabled value={`${medication.stock} ${medication.unit}`} className="field-input" />
            </FormField>
          )}
          <FormField label="Stock mínimo" required hint="Activa la alerta de reposición.">
            <input required type="number" min={0} value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="field-input" />
          </FormField>
        </div>
        <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más detalles (opcional)" hint="unidad, lote, vencimiento, ubicación y receta">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Unidad de dispensación">
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="field-input" placeholder="tableta, frasco, caja…" />
            </FormField>
            <FormField label="Lote">
              <input value={form.lot} onChange={(e) => setForm({ ...form, lot: e.target.value })} className="field-input uppercase" placeholder="Ej. AZI-2601" />
            </FormField>
            <FormField label="Fecha de vencimiento">
              <DateField value={form.expiryDate} onChange={(expiryDate) => setForm({ ...form, expiryDate })} quick={['sixMonths', 'oneYear', 'twoYears']} clearable ariaLabel="Fecha de vencimiento" placeholder="Seleccione vencimiento" />
            </FormField>
            <FormField label="Ubicación en almacén">
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="field-input" placeholder="Ej. Estante A-1" />
            </FormField>
            <FormField label="Condición de venta" className="sm:col-span-2">
              <select value={form.requiresPrescription} onChange={(e) => setForm({ ...form, requiresPrescription: e.target.value })} className="field-select">
                <option value="si">Requiere receta médica</option>
                <option value="no">Venta libre / insumo</option>
              </select>
            </FormField>
          </div>
        </FormExtra>
      </form>
    </Modal>
  )
}

function StockModal({ open, mode, medication, onClose }: { open: boolean; mode: 'entrada' | 'salida' | 'ajuste'; medication: Medication | null; onClose: () => void }) {
  const { registerStockEntry, adjustStock } = useClinic()
  const [quantity, setQuantity] = useState('')
  const [lot, setLot] = useState('')
  const [expiryDate, setExpiryDate] = useState(offsetDate(365))
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')

  useEffect(() => {
    if (!open || !medication) return
    setQuantity('')
    setLot(medication.lot)
    setExpiryDate(medication.expiryDate)
    setReason(mode === 'entrada' ? 'Compra a distribuidora' : mode === 'salida' ? 'Consumo hospitalización' : 'Ajuste por inventario físico')
    setReference('')
  }, [open, mode, medication])

  if (!medication) return null
  const qty = Math.max(0, Number(quantity) || 0)
  const resulting = mode === 'entrada' ? medication.stock + qty : Math.max(0, medication.stock - qty)
  const invalid = qty <= 0 || (mode !== 'entrada' && qty > medication.stock)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (invalid) return
    if (mode === 'entrada') {
      registerStockEntry({ medicationId: medication.id, quantity: qty, lot: lot.trim().toUpperCase(), expiryDate, reason, reference: reference.trim() || undefined })
    } else {
      adjustStock({ medicationId: medication.id, type: mode, quantity: qty, reason: reason.trim() })
    }
    onClose()
  }

  const title = mode === 'entrada' ? 'Registrar entrada de inventario' : mode === 'salida' ? 'Registrar salida de inventario' : 'Ajustar stock por inventario'
  const desc = mode === 'entrada' ? 'Actualice el stock y el lote vigente del medicamento.' : mode === 'salida' ? 'Registre una salida por consumo interno, merma o devolución.' : 'Reste unidades tras el conteo físico del almacén.'

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      icon={mode === 'entrada' ? PackagePlus : PackageMinus}
      eyebrow={`${medication.name} · ${medication.location}`}
      title={title}
      description={desc}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="stock-form" className="btn-primary" disabled={invalid}><CheckCircle2 className="h-4 w-4" /> {mode === 'entrada' ? 'Registrar entrada' : mode === 'salida' ? 'Registrar salida' : 'Aplicar ajuste'}</button>
        </>
      }
    >
      <form id="stock-form" onSubmit={submit} className="space-y-4">
        <div className="rounded-2xl border border-line bg-[#fbfaf7] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Stock actual</p>
              <p className="mt-1 font-display text-[30px] leading-none text-ink">{medication.stock} <span className="text-[14px] text-muted">{unitLabel(medication.unit, medication.stock)}</span></p>
            </div>
            <ArrowRight className="h-5 w-5 text-muted" />
            <div className="text-right">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Stock resultante</p>
              <p className={cn('mt-1 font-display text-[30px] leading-none', invalid ? 'text-muted' : mode === 'entrada' ? 'text-brand-700' : 'text-coral-600')}>{invalid ? '—' : resulting} <span className="text-[14px] text-muted">{invalid ? '' : unitLabel(medication.unit, resulting)}</span></p>
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={`Cantidad (${medication.unit})`} required hint={mode !== 'entrada' ? `Disponible: ${medication.stock} ${unitLabel(medication.unit, medication.stock)}` : undefined}>
            <input required autoFocus type="number" min={1} max={mode !== 'entrada' ? medication.stock : undefined} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="field-input" placeholder="0" />
          </FormField>
          <FormField label="Motivo" required>
            {mode === 'entrada' ? (
              <select value={reason} onChange={(e) => setReason(e.target.value)} className="field-select">
                <option>Compra a distribuidora</option>
                <option>Transferencia desde otra sede</option>
                <option>Donación</option>
                <option>Devolución de paciente</option>
              </select>
            ) : (
              <input required value={reason} onChange={(e) => setReason(e.target.value)} className="field-input" placeholder={mode === 'salida' ? 'Ej. Consumo UCI, merma…' : 'Ej. Conteo físico mensual'} />
            )}
          </FormField>
          {mode === 'entrada' && (
            <>
              <FormField label="Lote" required>
                <input required value={lot} onChange={(e) => setLot(e.target.value)} className="field-input uppercase" />
              </FormField>
              <FormField label="Fecha de vencimiento" required>
                <DateField value={expiryDate} onChange={setExpiryDate} required quick={['sixMonths', 'oneYear', 'twoYears']} ariaLabel="Fecha de vencimiento" placeholder="Seleccione vencimiento" />
              </FormField>
              <FormField label="Documento de referencia" hint="Opcional (factura, guía de remisión, acta)." className="sm:col-span-2">
                <input value={reference} onChange={(e) => setReference(e.target.value)} className="field-input uppercase" placeholder="Ej. FAC-002245" />
              </FormField>
            </>
          )}
        </div>
        {invalid && quantity !== '' && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[11.5px] font-bold text-red-700">{mode !== 'entrada' && qty > medication.stock ? 'La cantidad supera el stock disponible.' : 'Ingrese una cantidad mayor a cero.'}</p>}
        <p className="text-[11.5px] leading-relaxed text-muted">El movimiento queda registrado con fecha, usuario responsable y referencia para la trazabilidad del inventario.</p>
      </form>
    </Modal>
  )
}

function NewSaleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, registerSale } = useClinic()
  const [customerName, setCustomerName] = useState('')
  const [patientId, setPatientId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<Sale['paymentMethod']>('Efectivo')
  const [medicationId, setMedicationId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [cart, setCart] = useState<{ medicationId: string; quantity: number }[]>([])

  useEffect(() => {
    if (!open) return
    setCustomerName(''); setPatientId(''); setPaymentMethod('Efectivo'); setMedicationId(''); setQuantity('1'); setCart([])
  }, [open])

  const selectedMed = state.medications.find((m) => m.id === medicationId)
  const total = cart.reduce((sum, item) => {
    const med = state.medications.find((m) => m.id === item.medicationId)
    return sum + (med ? med.price * item.quantity : 0)
  }, 0)

  const addItem = () => {
    if (!selectedMed) return
    const qty = Math.max(1, Number(quantity) || 1)
    setCart((prev) => {
      const existing = prev.find((i) => i.medicationId === selectedMed.id)
      const nextQty = Math.min(selectedMed.stock, (existing?.quantity ?? 0) + qty)
      if (existing) return prev.map((i) => (i.medicationId === selectedMed.id ? { ...i, quantity: nextQty } : i))
      return [...prev, { medicationId: selectedMed.id, quantity: nextQty }]
    })
    setMedicationId('')
    setQuantity('1')
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const ok = registerSale({
      customerName: customerName.trim(), patientId: patientId || undefined, paymentMethod,
      items: cart.map((i) => ({ medicationId: i.medicationId, quantity: i.quantity })),
    })
    if (ok) onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={ShoppingCart}
      eyebrow="Farmacia"
      title="Registrar venta directa"
      description="Agregue los productos vendidos. Al confirmar se descuenta el stock y se registra el movimiento de salida."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="new-sale-form" className="btn-primary" disabled={cart.length === 0 || !customerName.trim()}><CheckCircle2 className="h-4 w-4" /> Cobrar {currency(total)}</button>
        </>
      }
    >
      <form id="new-sale-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Cliente" required>
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="field-input" placeholder="Nombre del cliente" />
          </FormField>
          <FormField label="Paciente registrado" hint="Opcional. Completa el nombre del cliente.">
            <PatientSearchSelect
              patients={state.patients}
              value={patientId}
              onChange={(id) => {
                setPatientId(id)
                const patient = state.patients.find((p) => p.id === id)
                if (patient) setCustomerName(patient.name)
              }}
              clearable
              placeholder="Venta a particular"
              ariaLabel="Paciente registrado"
            />
          </FormField>
        </div>

        <div className="rounded-2xl border border-line bg-[#fbfaf7] p-4">
          <p className="field-label">Agregar producto</p>
          <div className="grid gap-2 sm:grid-cols-[1fr_96px_auto]">
            <SearchSelect
              value={medicationId}
              onChange={setMedicationId}
              placeholder="Seleccione un producto…"
              searchPlaceholder="Buscar medicamento o insumo…"
              emptyMessage="Pruebe con otro nombre, genérico o categoría."
              ariaLabel="Producto"
              options={state.medications.map((m) => ({
                value: m.id,
                label: m.name,
                sublabel: `${m.generic} · ${currency(m.price)} · stock ${m.stock} ${m.unit}`,
                searchText: `${m.name} ${m.generic} ${m.category} ${m.lot}`,
                disabled: m.stock === 0,
              }))}
            />
            <input type="number" min={1} max={selectedMed?.stock ?? 1} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="field-input" aria-label="Cantidad" />
            <button type="button" onClick={addItem} disabled={!selectedMed} className="btn-primary"><Plus className="h-4 w-4" /> Agregar</button>
          </div>
          {selectedMed && <p className="mt-2 text-[11px] font-semibold text-muted">Stock disponible: {selectedMed.stock} {unitLabel(selectedMed.unit, selectedMed.stock)} · Precio unitario {currency(selectedMed.price)}</p>}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="field-label !mb-0">Detalle de la venta</span>
            <span className="text-[11px] font-semibold text-muted">{plural(cart.length, 'producto', 'productos')}</span>
          </div>
          {cart.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[12px] font-semibold text-muted">Aún no ha agregado productos a la venta.</div>
          ) : (
            <div className="divide-y divide-line-soft rounded-2xl border border-line">
              {cart.map((item) => {
                const med = state.medications.find((m) => m.id === item.medicationId)
                if (!med) return null
                return (
                  <div key={item.medicationId} className="flex items-center gap-3 px-3.5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><PillIcon className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-extrabold text-ink">{med.name}</p>
                      <p className="text-[10.5px] font-semibold text-muted">{item.quantity} × {currency(med.price)}</p>
                    </div>
                    <span className="text-[12.5px] font-extrabold text-ink">{currency(item.quantity * med.price)}</span>
                    <button type="button" aria-label={`Quitar ${med.name}`} onClick={() => setCart((prev) => prev.filter((i) => i.medicationId !== item.medicationId))} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-coral-50 hover:text-coral-700"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                )
              })}
              <div className="flex items-center justify-between bg-[#fbfaf7] px-3.5 py-3">
                <span className="text-[12px] font-extrabold text-ink-soft">Total a pagar</span>
                <span className="font-display text-[24px] leading-none text-ink">{currency(total)}</span>
              </div>
            </div>
          )}
        </div>

        <FormField label="Método de pago" required>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(['Efectivo', 'Tarjeta', 'Yape / Plin', 'Transferencia'] as Sale['paymentMethod'][]).map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setPaymentMethod(method)}
                className={cn('rounded-xl border px-3 py-2.5 text-[12px] font-bold transition', paymentMethod === method ? 'border-brand-700 bg-brand-900 text-white' : 'border-line bg-white text-ink-soft hover:border-brand-200')}
              >
                {method}
              </button>
            ))}
          </div>
        </FormField>
      </form>
    </Modal>
  )
}

function RxDetailDrawer({ prescriptionId, onClose }: { prescriptionId: string | null; onClose: () => void }) {
  const { state, dispensePrescription } = useClinic()
  const navigate = useNavigate()
  const rx = state.prescriptions.find((r) => r.id === prescriptionId)
  if (!rx) return null
  const patient = state.patients.find((p) => p.id === rx.patientId)
  const doctor = state.doctors.find((d) => d.id === rx.doctorId)
  const meta = prescriptionStatusMeta[rx.status]
  const pending = rx.status === 'pendiente' || rx.status === 'parcial'
  const hasShortage = rx.items.some((item) => {
    const med = itemStock(state.medications, item.medication)
    return !med || med.stock < item.quantity
  })
  const dispensedLog = state.inventoryMovements.find((m) => m.type === 'dispensación' && m.reference === rx.code)

  return (
    <Drawer
      open={!!prescriptionId}
      onClose={onClose}
      size="xl"
      eyebrow={<div className="flex flex-wrap items-center gap-2"><span className="eyebrow text-brand-600">Receta médica</span><Pill tone={meta.tone}>{meta.label}</Pill><Pill tone="neutral">{rx.origin}</Pill></div>}
      title={rx.code}
      subtitle={`${formatDateTime(rx.date)} · ${doctor?.name} · ${doctor?.specialty}`}
      footer={
        pending ? (
          <>
            <button className="btn-secondary" onClick={onClose}>Cerrar</button>
            <button className="btn-primary" onClick={() => dispensePrescription(rx.id)}><CheckCircle2 className="h-4 w-4" /> {hasShortage ? 'Dispensar disponible' : rx.status === 'parcial' ? 'Completar dispensación' : 'Dispensar receta'}</button>
          </>
        ) : (
          <>
            <button className="btn-secondary" onClick={onClose}>Cerrar</button>
            <button className="btn-primary" onClick={() => { onClose(); navigate('/farmacia?tab=movimientos') }}><History className="h-4 w-4" /> Ver movimiento</button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {patient && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-[#fbfaf6] p-3.5">
            <PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · DNI ${patient.dni} · ${patient.insurer}`} />
            <button onClick={() => { onClose(); navigate(`/historias/${patient.id}`) }} className="btn-secondary btn-sm"><Eye className="h-3.5 w-3.5" /> Historia clínica</button>
          </div>
        )}
        <div className="overflow-x-auto rounded-2xl border border-line">
          <table className="table-base table-compact table-dense min-w-[720px]">
            <thead>
              <tr><th>Medicamento</th><th>Presentación</th><th>Dosis</th><th>Frecuencia</th><th>Duración</th><th>Cant.</th><th>Stock en farmacia</th></tr>
            </thead>
            <tbody>
              {rx.items.map((item) => {
                const med = itemStock(state.medications, item.medication)
                const enough = !!med && med.stock >= item.quantity
                return (
                  <tr key={item.id}>
                    <td className="text-[12px] font-semibold text-ink">{item.medication}</td>
                    <td className="text-[11.5px] font-medium text-muted">{item.presentation}</td>
                    <td className="text-[11.5px] font-medium text-ink-soft">{item.dose}</td>
                    <td className="text-[11.5px] font-medium text-ink-soft">{item.frequency}</td>
                    <td className="text-[11.5px] font-medium text-ink-soft">{item.duration}</td>
                    <td className="text-[12px] font-semibold text-ink">{item.quantity}</td>
                    <td>{pending ? <Pill tone={enough ? 'brand' : 'red'}>{enough ? `Disponible: ${med?.stock}` : med ? `Insuficiente: ${med.stock}` : 'No registrado'}</Pill> : <span className="text-[11px] font-semibold text-brand-700">Stock actualizado</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {rx.notes && <p className="rounded-xl bg-[#fbfaf7] px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-soft"><span className="font-semibold text-ink">Indicaciones al paciente: </span>{rx.notes}</p>}
        <div className="rounded-2xl border border-line p-3.5 text-[11.5px] leading-relaxed text-muted">
          <Info className="mr-1.5 inline h-3.5 w-3.5 text-brand-600" />
          {pending
            ? (hasShortage ? 'Hay stock insuficiente para completar todos los ítems. La dispensación quedará como parcial.' : 'Al dispensar se descuenta el stock, se registra el movimiento de kardex y se actualiza el estado de la receta. Si el paciente está hospitalizado, se agrega el cargo a su cuenta.')
            : `Receta dispensada · inventario actualizado${dispensedLog ? ` · ${formatDateTime(dispensedLog.date)}` : ''}.`}
        </div>
      </div>
    </Drawer>
  )
}

export function Pharmacy() {
  const { state, dispensePrescription } = useClinic()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<PharmacyTab>('recetas')
  const [rxFilter, setRxFilter] = useState<RxFilter>('pendientes')
  const [rxQuery, setRxQuery] = useState('')
  const [stockQuery, setStockQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'todas' | MedicationCategory>('todas')
  const [stockFilter, setStockFilter] = useState<StockFilter>('todos')
  const [movementQuery, setMovementQuery] = useState('')
  const [movementType, setMovementType] = useState<'todos' | InventoryMovement['type']>('todos')
  const [medModalOpen, setMedModalOpen] = useState(false)
  const [editingMed, setEditingMed] = useState<Medication | null>(null)
  const [stockModal, setStockModal] = useState<{ open: boolean; mode: 'entrada' | 'salida' | 'ajuste'; medication: Medication | null }>({ open: false, mode: 'entrada', medication: null })
  const [saleOpen, setSaleOpen] = useState(false)
  const [selectedRxId, setSelectedRxId] = useState<string | null>(null)

  useEffect(() => {
    const tabParam = searchParams.get('tab') as PharmacyTab | null
    if (tabParam && ['recetas', 'inventario', 'movimientos', 'ventas'].includes(tabParam)) {
      setTab(tabParam)
      const next = new URLSearchParams(searchParams)
      next.delete('tab')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const today = dateKey()
  const pendingRx = state.prescriptions.filter((r) => r.status === 'pendiente' || r.status === 'parcial')
  const { outOfStock, lowStock, expiring } = getStockAlerts(state)
  const stockAlertCount = outOfStock.length + lowStock.length + expiring.length

  const prescriptions = useMemo(() => {
    return state.prescriptions
      .filter((rx) => {
        const patient = state.patients.find((p) => p.id === rx.patientId)
        const matchesFilter = rxFilter === 'todas' || (rxFilter === 'pendientes' ? ['pendiente', 'parcial'].includes(rx.status) : rx.status === 'dispensada')
        const q = rxQuery.trim().toLowerCase()
        const matchesQuery = !q || `${rx.code} ${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${rx.items.map((i) => i.medication).join(' ')}`.toLowerCase().includes(q)
        return matchesFilter && matchesQuery
      })
      .sort((a, b) => {
        const order: Record<Prescription['status'], number> = { pendiente: 0, parcial: 1, dispensada: 2, vencida: 3 }
        return order[a.status] - order[b.status] || new Date(b.date).getTime() - new Date(a.date).getTime()
      })
  }, [state.prescriptions, state.patients, rxFilter, rxQuery])

  const medications = useMemo(() => {
    return state.medications
      .filter((m) => {
        const q = stockQuery.trim().toLowerCase()
        const matchesQuery = !q || `${m.name} ${m.generic} ${m.lot} ${m.location} ${m.presentation}`.toLowerCase().includes(q)
        const matchesCategory = categoryFilter === 'todas' || m.category === categoryFilter
        const expiringSoon = daysUntil(m.expiryDate) <= 120
        const matchesStock = stockFilter === 'todos' || (stockFilter === 'bajo' ? m.stock > 0 && m.stock <= m.minStock : stockFilter === 'agotados' ? m.stock === 0 : expiringSoon)
        return matchesQuery && matchesCategory && matchesStock
      })
      .sort((a, b) => {
        const rank = (m: Medication) => (m.stock === 0 ? 0 : m.stock <= m.minStock ? 1 : daysUntil(m.expiryDate) <= 120 ? 2 : 3)
        return rank(a) - rank(b) || a.name.localeCompare(b.name)
      })
  }, [state.medications, stockQuery, categoryFilter, stockFilter])

  const movements = useMemo(() => {
    return [...state.inventoryMovements]
      .filter((m) => {
        const q = movementQuery.trim().toLowerCase()
        const matchesQuery = !q || `${m.medicationName} ${m.reason} ${m.lot} ${m.reference ?? ''} ${m.user}`.toLowerCase().includes(q)
        const matchesType = movementType === 'todos' || m.type === movementType
        return matchesQuery && matchesType
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [state.inventoryMovements, movementQuery, movementType])

  const sales = [...state.sales].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const salesToday = sales.filter((s) => dateKey(s.date) === today)
  const salesTodayTotal = salesToday.reduce((sum, s) => sum + s.total, 0)

  const freeStockAlerts = outOfStock.length + lowStock.length

  const rxPager = usePagination(prescriptions, 10, `${tab}|${rxFilter}|${rxQuery}`)
  const medsPager = usePagination(medications, 10, `${tab}|${stockQuery}|${categoryFilter}|${stockFilter}`)
  const movPager = usePagination(movements, 10, `${tab}|${movementQuery}|${movementType}`)
  const salesPager = usePagination(sales, 10, tab)

  const toggleStockFilter = (value: StockFilter) => {
    setTab('inventario')
    setStockFilter(value)
  }

  return (
    <ModulePage>
      <ModuleHeader
        title="Farmacia"
        description="Recetas, inventario, ventas y movimientos."
        actions={
          <>
            <button className="btn-secondary" onClick={() => setSaleOpen(true)}><ShoppingCart className="h-4 w-4" /> Registrar venta</button>
            <button className="btn-primary" onClick={() => { setEditingMed(null); setMedModalOpen(true) }}><Plus className="h-4 w-4" /> Nuevo medicamento</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: ReceiptText, tone: 'brand', label: 'Recetas por dispensar', value: pendingRx.length, hint: `${plural(pendingRx.filter((r) => r.status === 'parcial').length, 'parcial', 'parciales')}`, onClick: () => { setTab('recetas'); setRxFilter('pendientes') }, active: tab === 'recetas' },
          { icon: Boxes, tone: 'blue', label: 'Productos en catálogo', value: state.medications.length, hint: `${state.medications.reduce((sum, m) => sum + m.stock, 0).toLocaleString('es-PE')} unidades`, onClick: () => { setTab('inventario'); setStockFilter('todos') }, active: tab === 'inventario' && stockFilter === 'todos' },
          { icon: AlertTriangle, tone: 'coral', label: 'Alertas de stock', value: stockAlertCount, hint: `${outOfStock.length} agotados · ${lowStock.length} bajo mínimo`, onClick: () => toggleStockFilter('bajo'), active: tab === 'inventario' && stockFilter === 'bajo' },
          { icon: CalendarClock, tone: 'amber', label: 'Lotes próximos a vencer', value: expiring.length, hint: 'próximos 120 días', onClick: () => toggleStockFilter('vencer'), active: tab === 'inventario' && stockFilter === 'vencer' },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-col gap-2 border-b border-line px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Tabs
              size="sm"
              active={tab}
              onChange={(value) => setTab(value as PharmacyTab)}
              tabs={[
                { id: 'recetas', label: 'Recetas médicas', count: pendingRx.length, icon: ReceiptText },
                { id: 'inventario', label: 'Catálogo e inventario', count: state.medications.length, icon: Boxes },
                { id: 'movimientos', label: 'Movimientos', count: state.inventoryMovements.length, icon: History },
                { id: 'ventas', label: 'Ventas', count: state.sales.length, icon: ShoppingCart },
              ]}
            />
            {tab === 'recetas' && (
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
                <SearchField value={rxQuery} onChange={setRxQuery} placeholder="Buscar receta, paciente…" className="w-full sm:w-52" inputClassName="!h-9 !text-[12px]" />
                <div className="flex items-center gap-1 rounded-xl border border-line bg-[#f4f1ea] p-1">
                  {([['pendientes', 'Por dispensar'], ['dispensadas', 'Dispensadas'], ['todas', 'Todas']] as [RxFilter, string][]).map(([value, label]) => (
                    <button key={value} onClick={() => setRxFilter(value)} className={cn('rounded-lg px-2 py-1 text-[10.5px] font-semibold transition', rxFilter === value ? 'bg-white text-brand-900 shadow-sm' : 'text-muted hover:text-ink')}>{label}</button>
                  ))}
                </div>
              </div>
            )}
            {tab === 'inventario' && (
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
                <SearchField value={stockQuery} onChange={setStockQuery} placeholder="Buscar medicamento, lote…" className="w-full sm:w-52" inputClassName="!h-9 !text-[12px]" />
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'todas' | MedicationCategory)} className="field-select !h-9 w-full sm:w-[168px] !text-[12px]">
                  <option value="todas">Todas las categorías</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            )}
            {tab === 'movimientos' && (
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
                <SearchField value={movementQuery} onChange={setMovementQuery} placeholder="Buscar producto, motivo, referencia…" className="w-full sm:w-56" inputClassName="!h-9 !text-[12px]" />
                <select value={movementType} onChange={(e) => setMovementType(e.target.value as 'todos' | InventoryMovement['type'])} className="field-select !h-9 w-full sm:w-[150px] !text-[12px]">
                  <option value="todos">Todos los tipos</option>
                  {Object.keys(movementMeta).map((type) => <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>)}
                </select>
              </div>
            )}
            {tab === 'ventas' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-soft"><ShoppingCart className="h-3 w-3 text-brand-600" /> {plural(salesToday.length, 'venta', 'ventas')} hoy</span>
                <span className="text-[11px] font-medium text-muted">Recaudado hoy: <span className="font-semibold text-ink">{currency(salesTodayTotal)}</span></span>
              </div>
            )}
          </div>
          {tab === 'inventario' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <button onClick={() => setStockFilter('todos')} className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition', stockFilter === 'todos' ? 'bg-brand-900 text-white' : 'text-muted hover:bg-white hover:text-ink')}>Todos ({state.medications.length})</button>
                <button onClick={() => setStockFilter('bajo')} className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition', stockFilter === 'bajo' ? 'bg-amber-500 text-white' : 'text-amber-700 hover:bg-white')}><AlertTriangle className="h-3 w-3" /> Stock bajo ({lowStock.length})</button>
                <button onClick={() => setStockFilter('agotados')} className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition', stockFilter === 'agotados' ? 'bg-red-600 text-white' : 'text-red-700 hover:bg-white')}>Agotados ({outOfStock.length})</button>
                <button onClick={() => setStockFilter('vencer')} className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition', stockFilter === 'vencer' ? 'bg-coral-600 text-white' : 'text-coral-700 hover:bg-white')}><CalendarClock className="h-3 w-3" /> Por vencer ({expiring.length})</button>
              </div>
              <span className="text-[10.5px] font-medium text-muted">{plural(medications.length, 'producto', 'productos')} · {freeStockAlerts} alertas de stock</span>
            </div>
          )}
        </div>

        {tab === 'recetas' && (
          <>
            <TableScroll>
              {prescriptions.length === 0 ? (
                <EmptyState icon={CheckCircle2} title={rxFilter === 'pendientes' ? 'No hay recetas pendientes de dispensación' : 'Sin recetas para mostrar'} description={rxFilter === 'pendientes' ? 'Todas las prescripciones ya fueron dispensadas.' : 'Ajuste el filtro o el buscador para ver otras recetas.'} action={<button className="btn-secondary" onClick={() => { setRxFilter('todas'); setRxQuery('') }}>Ver todas las recetas</button>} />
              ) : (
                <table className="table-base table-compact table-dense min-w-[900px]">
                  <thead>
                    <tr><th>Receta</th><th>Paciente</th><th>Medicamentos</th><th>Fecha y médico</th><th>Stock</th><th className="text-right">Acciones</th></tr>
                  </thead>
                  <tbody>
                    {rxPager.items.map((rx) => {
                      const patient = state.patients.find((p) => p.id === rx.patientId)
                      const doctor = state.doctors.find((d) => d.id === rx.doctorId)
                      const meta = prescriptionStatusMeta[rx.status]
                      const pending = rx.status === 'pendiente' || rx.status === 'parcial'
                      const hasShortage = rx.items.some((item) => {
                        const med = itemStock(state.medications, item.medication)
                        return !med || med.stock < item.quantity
                      })
                      if (!patient) return null
                      return (
                        <tr key={rx.id} className="cursor-pointer" onClick={() => setSelectedRxId(rx.id)}>
                          <td>
                            <div className="flex flex-col items-start gap-1">
                              <span className="font-display text-[18px] font-bold leading-none tracking-[-0.035em] text-ink">{rx.code}</span>
                              <div className="flex flex-wrap gap-1">
                                <Pill tone={meta.tone}>{meta.label}</Pill>
                                <Pill tone="neutral">{rx.origin}</Pill>
                              </div>
                            </div>
                          </td>
                          <td><PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · ${patient.insurer}`} /></td>
                          <td>
                            <p className="max-w-[210px] truncate text-[11.5px] font-semibold text-ink">{rx.items[0]?.medication}</p>
                            <p className="text-[10px] font-medium text-muted">{rx.items.length > 1 ? `+${plural(rx.items.length - 1, 'medicamento', 'medicamentos')}` : '1 medicamento'}</p>
                          </td>
                          <td className="whitespace-nowrap">
                            <p className="text-[11.5px] font-semibold text-ink">{formatDate(rx.date, 'short')} · {formatTime(rx.date)}</p>
                            <p className="text-[10px] font-medium text-muted">{doctor?.name}</p>
                          </td>
                          <td>
                            {pending
                              ? <Pill tone={hasShortage ? 'red' : 'brand'}>{hasShortage ? 'Stock insuficiente' : 'Stock disponible'}</Pill>
                              : <span className="text-[10.5px] font-semibold text-brand-700">Inventario actualizado</span>}
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1.5">
                              {pending && <button onClick={(e) => { e.stopPropagation(); dispensePrescription(rx.id) }} className="btn-primary btn-sm whitespace-nowrap !px-2.5 !py-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Dispensar</button>}
                              <button onClick={(e) => { e.stopPropagation(); setSelectedRxId(rx.id) }} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700" title="Ver detalle de receta" aria-label={`Ver detalle de ${rx.code}`}><Eye className="h-3.5 w-3.5" /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {prescriptions.length > 0 && <Pagination page={rxPager.page} totalPages={rxPager.totalPages} total={rxPager.total} from={rxPager.from} to={rxPager.to} onPageChange={rxPager.setPage} label="recetas" />}
          </>
        )}

        {tab === 'inventario' && (
          <>
            <TableScroll>
              <table className="table-base table-compact table-dense min-w-[1000px] [&_tbody_td]:!py-1">
                <thead>
                  <tr><th>Medicamento / insumo</th><th>Ubicación</th><th>Lote</th><th>Vencimiento</th><th>Stock disponible</th><th>Precio</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                  {medsPager.items.map((med) => {
                    const days = daysUntil(med.expiryDate)
                    const agotado = med.stock === 0
                    const bajo = med.stock > 0 && med.stock <= med.minStock
                    const porVencer = days <= 120
                    return (
                      <tr key={med.id} className={cn(agotado && 'bg-red-50/30')}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border', agotado ? 'border-red-100 bg-red-50 text-red-600' : bajo ? 'border-amber-100 bg-amber-50 text-amber-700' : 'border-brand-100 bg-brand-50 text-brand-700')}>
                              <PillIcon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-semibold text-ink">{med.name}</p>
                              <p className="truncate text-[10px] font-medium text-muted">{med.generic} · {med.presentation} · <span className="text-[9px] font-medium text-muted">{med.category}</span></p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-[11px] font-medium text-ink-soft">{med.location}</td>
                        <td className="whitespace-nowrap font-mono text-[10.5px] font-semibold text-ink-soft">{med.lot}</td>
                        <td className="whitespace-nowrap">
                          <p className="text-[11.5px] font-semibold text-ink">{formatDate(med.expiryDate, 'short')}</p>
                          {porVencer ? <p className={cn('mt-0.5 text-[9px] font-semibold', days <= 60 ? 'text-coral-700' : 'text-amber-700')}>{days <= 0 ? 'Vencido' : `Vence en ${days} días`}</p> : <p className="text-[9.5px] font-medium text-muted">Vigente</p>}
                        </td>
                        <td>
                          <div className="w-[124px]">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className={cn('text-[12.5px] font-semibold', agotado ? 'text-red-700' : bajo ? 'text-amber-700' : 'text-ink')}>{med.stock} <span className="text-[9.5px] font-medium text-muted">{unitLabel(med.unit, med.stock)}</span></span>
                              <span className="text-[9px] font-medium text-muted">mín. {med.minStock}</span>
                            </div>
                            <Progress value={Math.min(100, pct(med.stock, Math.max(med.minStock * 3, med.stock || 1)))} tone={agotado ? 'red' : bajo ? 'amber' : 'brand'} className="mt-1 h-1" />
                            {(agotado || bajo) && <p className={cn('mt-0.5 text-[9px] font-semibold', agotado ? 'text-red-600' : 'text-amber-700')}>{agotado ? 'Agotado · reponer urgente' : 'Por debajo del mínimo'}</p>}
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-[12px] font-semibold text-ink">{currency(med.price)}<span className="block text-[9.5px] font-medium text-muted">por {med.unit}</span></td>
                        <td>
                          <div className="flex items-center gap-1">
                            <button onClick={() => setStockModal({ open: true, mode: 'entrada', medication: med })} className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1.5 text-[10.5px] font-semibold text-brand-800 transition hover:bg-brand-100" title="Registrar entrada"><PackagePlus className="h-3.5 w-3.5" /> Entrada</button>
                            <button onClick={() => setStockModal({ open: true, mode: 'salida', medication: med })} disabled={agotado} className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2 py-1.5 text-[10.5px] font-semibold text-ink-soft transition hover:border-amber-200 hover:bg-amber-50 disabled:opacity-40" title="Registrar salida"><PackageMinus className="h-3.5 w-3.5" /> Salida</button>
                            <button onClick={() => setStockModal({ open: true, mode: 'ajuste', medication: med })} disabled={agotado} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-40" title="Ajustar stock por conteo físico" aria-label={`Ajustar stock de ${med.name}`}><Scale className="h-3.5 w-3.5" /></button>
                            <button onClick={() => { setEditingMed(med); setMedModalOpen(true) }} className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800" title="Editar medicamento" aria-label={`Editar ${med.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {medications.length === 0 && <EmptyState icon={Search} title="Sin productos que coincidan" description="Pruebe con otro término o cambie los filtros de categoría y stock." action={<button className="btn-secondary" onClick={() => { setStockQuery(''); setCategoryFilter('todas'); setStockFilter('todos') }}>Limpiar filtros</button>} />}
            </TableScroll>
            {medications.length > 0 && <Pagination page={medsPager.page} totalPages={medsPager.totalPages} total={medsPager.total} from={medsPager.from} to={medsPager.to} onPageChange={medsPager.setPage} label="productos" />}
          </>
        )}

        {tab === 'movimientos' && (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 border-b border-line-soft bg-[#fbfaf7] px-4 py-2 text-[11px] font-medium text-muted">
              <History className="h-3.5 w-3.5 text-brand-600" /> {plural(movements.length, 'movimiento', 'movimientos')} · entradas, salidas, dispensaciones, ventas y ajustes
            </div>
            <TableScroll>
              <table className="table-base table-compact table-dense min-w-[900px]">
                <thead>
                  <tr><th>Fecha y hora</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Lote</th><th>Motivo / referencia</th><th>Responsable</th></tr>
                </thead>
                <tbody>
                  {movPager.items.map((mov) => {
                    const meta = movementMeta[mov.type]
                    return (
                      <tr key={mov.id}>
                        <td className="whitespace-nowrap text-[11.5px] font-semibold text-ink">{formatDate(mov.date, 'short')} · {formatTime(mov.date)}</td>
                        <td className="text-[11.5px] font-semibold text-ink">{mov.medicationName}</td>
                        <td><Pill tone={meta.tone}>{mov.type.charAt(0).toUpperCase() + mov.type.slice(1)}</Pill></td>
                        <td className={cn('whitespace-nowrap text-[12px] font-semibold', meta.sign === '+' ? 'text-brand-700' : 'text-ink')}>{meta.sign}{mov.quantity}</td>
                        <td className="whitespace-nowrap font-mono text-[10.5px] font-semibold text-ink-soft">{mov.lot}</td>
                        <td>
                          <p className="max-w-[230px] truncate text-[11.5px] font-medium text-ink-soft">{mov.reason}</p>
                          {mov.reference && <p className="text-[10px] font-semibold text-muted">{mov.reference}</p>}
                        </td>
                        <td className="whitespace-nowrap text-[10.5px] font-medium text-muted">{mov.user}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {movements.length === 0 && <EmptyState icon={History} title="Sin movimientos" description="No hay movimientos que coincidan con el filtro seleccionado." action={<button className="btn-secondary" onClick={() => { setMovementQuery(''); setMovementType('todos') }}>Limpiar filtros</button>} />}
            </TableScroll>
            {movements.length > 0 && <Pagination page={movPager.page} totalPages={movPager.totalPages} total={movPager.total} from={movPager.from} to={movPager.to} onPageChange={movPager.setPage} label="movimientos" />}
          </>
        )}

        {tab === 'ventas' && (
          <>
            <TableScroll>
              <table className="table-base table-compact table-dense min-w-[860px]">
                <thead>
                  <tr><th>Comprobante</th><th>Fecha y hora</th><th>Cliente</th><th>Productos</th><th>Total</th><th>Método de pago</th><th>Farmacéutico</th></tr>
                </thead>
                <tbody>
                  {salesPager.items.map((sale) => (
                    <tr key={sale.id}>
                      <td><span className="font-display text-[18px] font-bold leading-none tracking-[-0.035em] text-ink">{sale.code}</span></td>
                      <td className="whitespace-nowrap text-[11.5px] font-semibold text-ink-soft">{formatDate(sale.date, 'short')} · {formatTime(sale.date)}</td>
                      <td>
                        <p className="text-[11.5px] font-semibold text-ink">{sale.customerName}</p>
                        {sale.patientId && <p className="text-[10px] font-medium text-muted">Paciente registrado</p>}
                      </td>
                      <td>
                        <p className="max-w-[200px] truncate text-[11.5px] font-medium text-ink-soft">{sale.items[0]?.name}</p>
                        <p className="text-[10px] font-medium text-muted">{sale.items.length > 1 ? `+${plural(sale.items.length - 1, 'producto', 'productos')} · ` : ''}{plural(sale.items.reduce((sum, i) => sum + i.quantity, 0), 'unidad', 'unidades')}</p>
                      </td>
                      <td className="whitespace-nowrap text-[12.5px] font-semibold text-ink">{currency(sale.total)}</td>
                      <td><Pill tone={paymentTone[sale.paymentMethod]}>{sale.paymentMethod}</Pill></td>
                      <td className="whitespace-nowrap text-[10.5px] font-medium text-muted">{sale.pharmacist}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {sales.length === 0 && <EmptyState icon={ShoppingCart} title="Aún no hay ventas registradas" description="Registre la primera venta directa en farmacia." action={<button className="btn-primary" onClick={() => setSaleOpen(true)}><Plus className="h-4 w-4" /> Registrar venta</button>} />}
            </TableScroll>
            {sales.length > 0 && <Pagination page={salesPager.page} totalPages={salesPager.totalPages} total={salesPager.total} from={salesPager.from} to={salesPager.to} onPageChange={salesPager.setPage} label="ventas" />}
          </>
        )}
      </ModuleWorkspace>

      <RxDetailDrawer prescriptionId={selectedRxId} onClose={() => setSelectedRxId(null)} />
      <MedicationFormModal open={medModalOpen} onClose={() => setMedModalOpen(false)} medication={editingMed} />
      <StockModal open={stockModal.open} mode={stockModal.mode} medication={stockModal.medication} onClose={() => setStockModal({ ...stockModal, open: false })} />
      <NewSaleModal open={saleOpen} onClose={() => setSaleOpen(false)} />
    </ModulePage>
  )
}
