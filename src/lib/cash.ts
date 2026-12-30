import type { AffiliationStatus, CashMovementType, CoveragePlan, InsurerKind, ReceiptStatus, ReceiptType } from '../services/contracts'
import type { Tone } from './tone'

export const RECEIPT_TYPE_LABEL: Record<ReceiptType, string> = { boleta: 'Boleta', factura: 'Factura' }

export const RECEIPT_STATUS_META: Record<ReceiptStatus, { label: string; tone: Tone }> = {
  pagado: { label: 'Pagado', tone: 'green' },
  pendiente: { label: 'Pendiente', tone: 'amber' },
  anulado: { label: 'Anulado', tone: 'red' },
}

export const AFFILIATION_STATUS_META: Record<AffiliationStatus, { label: string; tone: Tone }> = {
  activo: { label: 'Activo', tone: 'green' },
  suspendido: { label: 'Suspendido', tone: 'amber' },
  vencido: { label: 'Vencido', tone: 'red' },
}

export const INSURER_KIND_LABEL: Record<InsurerKind, string> = {
  'público': 'Público',
  seguro: 'Seguro',
  particular: 'Particular',
  convenio: 'Convenio',
}

export const MOVEMENT_TYPE_META: Record<CashMovementType, { label: string; tone: Tone }> = {
  ingreso: { label: 'Ingreso', tone: 'brand' },
  egreso: { label: 'Egreso', tone: 'coral' },
}

export const copayLabel = (plan: CoveragePlan) => {
  if (plan.copayMode === 'ninguno' || plan.copayValue <= 0) return 'Sin copago'
  return plan.copayMode === 'porcentaje' ? `${plan.copayValue}%` : `S/ ${plan.copayValue.toFixed(2)}`
}

export const INCOME_CATEGORIES = ['Aporte de cambio', 'Devolución de caja chica', 'Cobro pendiente', 'Otros ingresos']
export const EXPENSE_CATEGORIES = ['Movilidad', 'Insumos', 'Proveedores', 'Mantenimiento', 'Otros egresos']
