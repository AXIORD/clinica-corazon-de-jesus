import { dateKey, nowIso, uid } from '../../lib/utils'
import { demoPatients } from '../../data/people'
import {
  ServiceError,
  type AddCashMovementInput, type AddEmergencyNoteInput, type Affiliation, type AffiliationFilter,
  type AuditEvent, type AuditFilter, type CashMovement, type CashSession, type CashSessionSummary,
  type CloseCashSessionInput, type CoveragePlan, type EmergencyCase, type EmergencyFilter, type EmergencyService,
  type EmergencyStatus, type NextReceiptNumber, type OpenCashSessionInput,
  type PaymentMethod, type Receipt, type ReceiptFilter, type ReceiptType, type RecordAuditInput,
  type RegisterEmergencyArrivalInput, type RegisterReceiptInput, type SaveAffiliationInput, type Services,
  type UpdateEmergencyStatusInput,
} from '../contracts'
import { DEMO_USER, TRIAGE_LEVELS, type ServiceData } from './seed'
import { readLocalData, resetLocalData as resetStore, updateLocalData } from './store'

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
const clone = <T,>(value: T): T => structuredClone(value)

const ACTIVE_STATUSES: EmergencyStatus[] = ['en_espera', 'en_atencion', 'observacion']

/** Resuelve el nombre del paciente para mensajes de auditoría (solo adaptador local). */
const patientName = (patientId: string): string => {
  const seeded = demoPatients.find((p) => p.id === patientId)
  if (seeded) return seeded.name
  try {
    const raw = localStorage.getItem('ccj-clinica-state-v6')
    if (raw) {
      const parsed = JSON.parse(raw) as { data?: { patients?: { id: string; name: string }[] } }
      const found = parsed.data?.patients?.find((p) => p.id === patientId)
      if (found) return found.name
    }
  } catch {
    // Si el estado clínico no está disponible se usa una etiqueta genérica.
  }
  return 'Paciente'
}

const pushAudit = (draft: ServiceData, input: RecordAuditInput): AuditEvent => {
  const event: AuditEvent = {
    id: uid('au'),
    date: nowIso(),
    userId: input.userId ?? DEMO_USER.id,
    userName: input.userName ?? DEMO_USER.name,
    userRole: input.userRole ?? DEMO_USER.role,
    module: input.module,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    detail: input.detail,
    severity: input.severity ?? 'info',
  }
  draft.auditEvents.unshift(event)
  return event
}

const audit = (input: RecordAuditInput) => updateLocalData((draft) => pushAudit(draft, input))

/* -------------------------------------------------------------------------- */
/*                         Implementación: emergencia                         */
/* -------------------------------------------------------------------------- */

const emergencyService: EmergencyService = {
  async getTriageLevels() {
    return clone(TRIAGE_LEVELS)
  },

  async listCases(filter: EmergencyFilter = {}): Promise<EmergencyCase[]> {
    const query = filter.query?.trim().toLowerCase() ?? ''
    const rows = readLocalData().emergencyCases.filter((item) => {
      if (filter.date && dateKey(item.arrivedAt) !== filter.date) return false
      if (filter.level && item.triageLevel !== filter.level) return false
      if (filter.status && filter.status !== 'todos') {
        if (filter.status === 'activos') {
          if (!ACTIVE_STATUSES.includes(item.status)) return false
        } else if (item.status !== filter.status) return false
      }
      if (query) {
        const text = `${item.code} ${item.reason} ${item.room ?? ''} ${item.patientId}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })
    return clone(rows.sort(sortEmergencyCases))
  },

  async registerArrival(input: RegisterEmergencyArrivalInput): Promise<EmergencyCase> {
    const reason = input.reason.trim()
    if (!input.patientId) throw new ServiceError('VALIDATION', 'Seleccione al paciente.')
    if (!reason) throw new ServiceError('VALIDATION', 'Indique el motivo de consulta.')
    if (![1, 2, 3, 4, 5].includes(input.triageLevel)) throw new ServiceError('VALIDATION', 'Seleccione un nivel de triaje válido.')
    const v = input.vitals
    if (!v.pa.trim() || !Number.isFinite(v.fc) || !Number.isFinite(v.fr) || !Number.isFinite(v.temp) || !Number.isFinite(v.spo2)) {
      throw new ServiceError('VALIDATION', 'Complete los signos vitales obligatorios.')
    }
    const created = updateLocalData((draft) => {
      const maxCode = draft.emergencyCases.reduce((acc, item) => Math.max(acc, Number(item.code.replace(/\D/g, '')) || 0), 100)
      const now = nowIso()
      const level = TRIAGE_LEVELS.find((item) => item.level === input.triageLevel)!
      const noteText = input.initialNote?.trim() || `Ingreso por emergencia. Motivo: ${reason}. Clasificación ${level.name} (nivel ${level.level}, meta ${level.targetMinutes} min).`
      const item: EmergencyCase = {
        id: uid('em'),
        code: `EM-${String(maxCode + 1).padStart(4, '0')}`,
        patientId: input.patientId,
        arrivedAt: now,
        reason,
        triageLevel: input.triageLevel,
        status: 'en_espera',
        vitals: { ...v, pa: v.pa.trim(), pain: Number.isFinite(v.pain) ? v.pain : 0 },
        room: input.room?.trim() || undefined,
        doctorId: input.doctorId || undefined,
        notes: [{ id: uid('en'), date: now, author: DEMO_USER.name, kind: 'Apertura', text: noteText }],
        createdAt: now,
        updatedAt: now,
      }
      draft.emergencyCases.unshift(item)
      pushAudit(draft, {
        module: 'Emergencia',
        action: 'Registro de llegada',
        entity: `Atención ${item.code}`,
        entityId: item.id,
        detail: `Ingreso de ${patientName(input.patientId)} con nivel ${level.level} ${level.name}: ${reason}.`,
        severity: level.level === 1 ? 'crítica' : level.level === 2 ? 'advertencia' : 'info',
      })
      return item
    })
    return clone(created)
  },

  async updateStatus(input: UpdateEmergencyStatusInput): Promise<EmergencyCase> {
    const updated = updateLocalData((draft) => {
      const item = draft.emergencyCases.find((row) => row.id === input.caseId)
      if (!item) throw new ServiceError('NOT_FOUND', 'La atención de emergencia ya no existe.')
      if (item.status === 'alta' || item.status === 'hospitalizado') {
        throw new ServiceError('CLOSED', 'La atención ya fue cerrada; no admite nuevos cambios de estado.')
      }
      if (item.status === input.status) throw new ServiceError('VALIDATION', 'El paciente ya se encuentra en ese estado.')
      const now = nowIso()
      const previous = STATUS_LABEL[item.status]
      const next = STATUS_LABEL[input.status]
      if (input.status === 'en_atencion') item.startedAt = item.startedAt ?? now
      if (input.status === 'observacion') {
        item.startedAt = item.startedAt ?? now
        item.observationAt = item.observationAt ?? now
      }
      if (input.status === 'hospitalizado' || input.status === 'alta') {
        item.startedAt = item.startedAt ?? now
        item.closedAt = now
        item.hospitalizationAdmissionId = input.hospitalizationAdmissionId ?? item.hospitalizationAdmissionId
      }
      if (input.room !== undefined) item.room = input.room.trim() || undefined
      if (input.doctorId !== undefined) item.doctorId = input.doctorId || undefined
      item.status = input.status
      item.updatedAt = now
      const noteText = input.note?.trim() || `Cambio de estado: ${previous} → ${next}.`
      item.notes.push({ id: uid('en'), date: now, author: DEMO_USER.name, kind: input.status === 'alta' || input.status === 'hospitalizado' ? 'Cierre' : 'Cambio de estado', text: noteText })
      pushAudit(draft, {
        module: 'Emergencia',
        action: 'Cambio de estado',
        entity: `Atención ${item.code}`,
        entityId: item.id,
        detail: `${patientName(item.patientId)}: ${previous} → ${next}.${input.note?.trim() ? ` ${input.note.trim()}` : ''}`,
        severity: input.status === 'alta' || input.status === 'hospitalizado' ? 'info' : 'advertencia',
      })
      return item
    })
    return clone(updated)
  },

  async addNote(input: AddEmergencyNoteInput): Promise<EmergencyCase> {
    const text = input.text.trim()
    if (!text) throw new ServiceError('VALIDATION', 'Escriba el contenido de la nota.')
    const updated = updateLocalData((draft) => {
      const item = draft.emergencyCases.find((row) => row.id === input.caseId)
      if (!item) throw new ServiceError('NOT_FOUND', 'La atención de emergencia ya no existe.')
      const now = nowIso()
      item.notes.push({ id: uid('en'), date: now, author: DEMO_USER.name, kind: input.kind, text })
      item.updatedAt = now
      pushAudit(draft, {
        module: 'Emergencia',
        action: 'Nota clínica registrada',
        entity: `Atención ${item.code}`,
        entityId: item.id,
        detail: `${input.kind} · ${patientName(item.patientId)}: ${text.length > 120 ? `${text.slice(0, 117)}…` : text}`,
      })
      return item
    })
    return clone(updated)
  },
}

const STATUS_LABEL: Record<EmergencyStatus, string> = {
  en_espera: 'En espera',
  en_atencion: 'En atención',
  observacion: 'En observación',
  hospitalizado: 'Hospitalizado',
  alta: 'Alta',
}

const STATUS_ORDER: Record<EmergencyStatus, number> = { en_espera: 0, en_atencion: 1, observacion: 2, hospitalizado: 3, alta: 4 }

function sortEmergencyCases(a: EmergencyCase, b: EmergencyCase) {
  const aActive = ACTIVE_STATUSES.includes(a.status) ? 0 : 1
  const bActive = ACTIVE_STATUSES.includes(b.status) ? 0 : 1
  if (aActive !== bActive) return aActive - bActive
  if (a.triageLevel !== b.triageLevel) return a.triageLevel - b.triageLevel
  if (a.status !== b.status) return STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
  return new Date(a.arrivedAt).getTime() - new Date(b.arrivedAt).getTime()
}

/* -------------------------------------------------------------------------- */
/*                            Implementación: caja                            */
/* -------------------------------------------------------------------------- */

const emptyMethodTotals = (): Record<PaymentMethod, number> => ({ Efectivo: 0, Tarjeta: 0, 'Yape / Plin': 0, Transferencia: 0 })

const buildSessionSummary = (draft: ServiceData, session: CashSession): CashSessionSummary => {
  const movements = draft.cashMovements.filter((m) => m.sessionId === session.id)
  const receipts = draft.receipts.filter((r) => r.sessionId === session.id && r.status === 'pagado')
  let cashIncomes = 0
  let cashExpenses = 0
  for (const movement of movements) {
    if (movement.method !== 'Efectivo') continue
    if (movement.type === 'ingreso') cashIncomes += movement.amount
    else cashExpenses += movement.amount
  }
  const receiptsByMethod = emptyMethodTotals()
  for (const receipt of receipts) receiptsByMethod[receipt.method] = round2(receiptsByMethod[receipt.method] + receipt.amount)
  const cashReceipts = receiptsByMethod.Efectivo
  const otherIncomeReceipts = round2(receipts.filter((r) => r.method !== 'Efectivo').reduce((acc, r) => acc + r.amount, 0))
  const computedExpected = round2(session.openingAmount + cashIncomes - cashExpenses + cashReceipts)
  const expectedCash = session.status === 'cerrada' && session.expectedAmount !== undefined ? session.expectedAmount : computedExpected
  const difference = session.status === 'cerrada' && session.countedAmount !== undefined
    ? session.difference ?? round2(session.countedAmount - expectedCash)
    : undefined
  return {
    ...session,
    cashIncomes: round2(cashIncomes),
    cashExpenses: round2(cashExpenses),
    cashReceipts,
    otherIncomeReceipts,
    receiptsByMethod,
    expectedCash,
    difference,
    movementsCount: movements.length,
    receiptsCount: receipts.length,
  }
}

const getOpen = (draft: ServiceData) => draft.cashSessions.find((s) => s.status === 'abierta')

const cashService: Services['cash'] = {
  async getOpenSession() {
    const session = getOpen(readLocalData())
    return session ? clone(session) : null
  },

  async listSessions() {
    return clone([...readLocalData().cashSessions].sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime()))
  },

  async getSessionSummary(sessionId: string) {
    const data = readLocalData()
    const session = data.cashSessions.find((s) => s.id === sessionId)
    if (!session) throw new ServiceError('NOT_FOUND', 'La sesión de caja no existe.')
    return clone(buildSessionSummary(data, session))
  },

  async openSession(input: OpenCashSessionInput): Promise<CashSession> {
    const amount = Number(input.openingAmount)
    if (!Number.isFinite(amount) || amount < 0) throw new ServiceError('VALIDATION', 'Ingrese un monto inicial válido.')
    const created = updateLocalData((draft) => {
      if (getOpen(draft)) throw new ServiceError('SESSION_OPEN', 'Ya existe una caja abierta. Ciérrela antes de abrir una nueva sesión.')
      const today = dateKey()
      const todayCount = draft.cashSessions.filter((s) => dateKey(s.openedAt) === today).length
      const session: CashSession = {
        id: uid('cs'),
        code: `CJ-${today.replaceAll('-', '')}-${String(todayCount + 1).padStart(2, '0')}`,
        openedAt: nowIso(),
        openedBy: DEMO_USER.name,
        openingAmount: round2(amount),
        status: 'abierta',
      }
      draft.cashSessions.unshift(session)
      pushAudit(draft, {
        module: 'Caja',
        action: 'Apertura de caja',
        entity: 'Sesión de caja',
        entityId: session.id,
        detail: `Se abrió la caja ${session.code} con un monto inicial de S/ ${session.openingAmount.toFixed(2)}.`,
      })
      return session
    })
    return clone(created)
  },

  async closeSession(input: CloseCashSessionInput): Promise<CashSessionSummary> {
    const counted = Number(input.countedAmount)
    if (!Number.isFinite(counted) || counted < 0) throw new ServiceError('VALIDATION', 'Ingrese el monto contado al cierre.')
    const summary = updateLocalData((draft) => {
      const session = draft.cashSessions.find((s) => s.id === input.sessionId)
      if (!session) throw new ServiceError('NOT_FOUND', 'La sesión de caja no existe.')
      if (session.status !== 'abierta') throw new ServiceError('SESSION_CLOSED', 'La sesión de caja ya está cerrada.')
      const current = buildSessionSummary(draft, session)
      const difference = round2(counted - current.expectedCash)
      session.status = 'cerrada'
      session.closedAt = nowIso()
      session.closedBy = DEMO_USER.name
      session.countedAmount = round2(counted)
      session.expectedAmount = current.expectedCash
      session.difference = difference
      session.closingNotes = input.notes?.trim() || undefined
      const sign = difference > 0 ? 'sobrante' : difference < 0 ? 'faltante' : 'sin diferencia'
      pushAudit(draft, {
        module: 'Caja',
        action: 'Cierre de caja',
        entity: `Sesión ${session.code}`,
        entityId: session.id,
        detail: `Esperado S/ ${current.expectedCash.toFixed(2)} · Contado S/ ${round2(counted).toFixed(2)} · ${sign} S/ ${Math.abs(difference).toFixed(2)}.`,
        severity: Math.abs(difference) > 0.005 ? 'advertencia' : 'info',
      })
      return buildSessionSummary(draft, session)
    })
    return clone(summary)
  },

  async listMovements(sessionId?: string) {
    const rows = readLocalData().cashMovements.filter((m) => !sessionId || m.sessionId === sessionId)
    return clone(rows.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()))
  },

  async addMovement(input: AddCashMovementInput): Promise<CashMovement> {
    const amount = Number(input.amount)
    if (!Number.isFinite(amount) || amount <= 0) throw new ServiceError('VALIDATION', 'Ingrese un monto mayor a cero.')
    if (!input.description.trim()) throw new ServiceError('VALIDATION', 'Indique la descripción del movimiento.')
    const created = updateLocalData((draft) => {
      const session = draft.cashSessions.find((s) => s.id === input.sessionId)
      if (!session) throw new ServiceError('NOT_FOUND', 'La sesión de caja no existe.')
      if (session.status !== 'abierta') throw new ServiceError('SESSION_CLOSED', 'La caja está cerrada; abra una nueva sesión para registrar movimientos.')
      const movement: CashMovement = {
        id: uid('mv'),
        sessionId: session.id,
        date: nowIso(),
        type: input.type,
        category: input.category,
        description: input.description.trim(),
        amount: round2(amount),
        method: input.method,
        reference: input.reference?.trim() || undefined,
        createdBy: DEMO_USER.name,
      }
      draft.cashMovements.unshift(movement)
      pushAudit(draft, {
        module: 'Caja',
        action: input.type === 'ingreso' ? 'Ingreso de caja' : 'Egreso de caja',
        entity: 'Movimiento de caja',
        entityId: movement.id,
        detail: `${movement.description} · S/ ${movement.amount.toFixed(2)} · ${movement.method}${movement.reference ? ` · ${movement.reference}` : ''}.`,
        severity: input.type === 'egreso' ? 'advertencia' : 'info',
      })
      return movement
    })
    return clone(created)
  },

  async listReceipts(filter: ReceiptFilter = {}) {
    const query = filter.query?.trim().toLowerCase() ?? ''
    const rows = readLocalData().receipts.filter((receipt) => {
      if (filter.type && filter.type !== 'todos' && receipt.receiptType !== filter.type) return false
      if (filter.status && filter.status !== 'todos' && receipt.status !== filter.status) return false
      if (filter.date && dateKey(receipt.date) !== filter.date) return false
      if (query) {
        const text = `${receipt.code} ${receipt.concept} ${patientName(receipt.patientId)} ${receipt.notes ?? ''}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })
    return clone(rows.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()))
  },

  async getNextReceiptNumber(type: ReceiptType): Promise<NextReceiptNumber> {
    const data = readLocalData()
    const series = type === 'boleta' ? 'B001' : 'F001'
    const max = data.receipts
      .filter((r) => r.receiptType === type)
      .reduce((acc, r) => Math.max(acc, Number(r.number.replace(/\D/g, '')) || 0), 0)
    const next = String(max + 1).padStart(8, '0')
    return { series, number: next, code: `${series}-${next}` }
  },

  async registerReceipt(input: RegisterReceiptInput): Promise<Receipt> {
    const concept = input.concept.trim()
    const amount = Number(input.amount)
    if (!input.patientId) throw new ServiceError('VALIDATION', 'Seleccione el paciente.')
    if (!concept) throw new ServiceError('VALIDATION', 'Indique el concepto del comprobante.')
    if (!Number.isFinite(amount) || amount <= 0) throw new ServiceError('VALIDATION', 'Ingrese un importe mayor a cero.')
    const created = updateLocalData((draft) => {
      const session = getOpen(draft)
      if (!session) throw new ServiceError('SESSION_CLOSED', 'Abre la caja del día antes de registrar cobros.')
      const series = input.receiptType === 'boleta' ? 'B001' : 'F001'
      const max = draft.receipts
        .filter((r) => r.receiptType === input.receiptType)
        .reduce((acc, r) => Math.max(acc, Number(r.number.replace(/\D/g, '')) || 0), 0)
      const number = String(max + 1).padStart(8, '0')
      const now = nowIso()
      const status = input.status ?? 'pagado'
      const receipt: Receipt = {
        id: uid('rc'),
        sessionId: session.id,
        date: now,
        paidAt: status === 'pagado' ? now : undefined,
        patientId: input.patientId,
        admissionId: input.admissionId || undefined,
        receiptType: input.receiptType,
        series,
        number,
        code: `${series}-${number}`,
        concept,
        amount: round2(amount),
        method: input.method,
        status,
        createdBy: DEMO_USER.name,
        notes: input.notes?.trim() || undefined,
      }
      draft.receipts.unshift(receipt)
      pushAudit(draft, {
        module: 'Comprobantes',
        action: 'Emisión de comprobante',
        entity: `${input.receiptType === 'boleta' ? 'Boleta' : 'Factura'} ${receipt.code}`,
        entityId: receipt.id,
        detail: `${patientName(receipt.patientId)} · S/ ${receipt.amount.toFixed(2)} · ${receipt.method} · ${status === 'pagado' ? 'pagado' : 'pendiente de cobro'}.`,
      })
      return receipt
    })
    return clone(created)
  },

  async settleReceipt(receiptId: string, method: PaymentMethod): Promise<Receipt> {
    const updated = updateLocalData((draft) => {
      const receipt = draft.receipts.find((r) => r.id === receiptId)
      if (!receipt) throw new ServiceError('NOT_FOUND', 'El comprobante no existe.')
      if (receipt.status !== 'pendiente') throw new ServiceError('VALIDATION', 'Solo se pueden cobrar comprobantes pendientes.')
      const session = getOpen(draft)
      if (!session) throw new ServiceError('SESSION_CLOSED', 'Abre la caja del día para registrar el cobro.')
      receipt.status = 'pagado'
      receipt.method = method
      receipt.paidAt = nowIso()
      receipt.sessionId = session.id
      pushAudit(draft, {
        module: 'Comprobantes',
        action: 'Cobro de comprobante',
        entity: `${receipt.receiptType === 'boleta' ? 'Boleta' : 'Factura'} ${receipt.code}`,
        entityId: receipt.id,
        detail: `Cobro de ${patientName(receipt.patientId)} por S/ ${receipt.amount.toFixed(2)} con ${method}.`,
      })
      return receipt
    })
    return clone(updated)
  },

  async voidReceipt(receiptId: string, reason: string): Promise<Receipt> {
    const cleanReason = reason.trim()
    if (!cleanReason) throw new ServiceError('VALIDATION', 'Indique el motivo de anulación.')
    const updated = updateLocalData((draft) => {
      const receipt = draft.receipts.find((r) => r.id === receiptId)
      if (!receipt) throw new ServiceError('NOT_FOUND', 'El comprobante no existe.')
      if (receipt.status === 'anulado') throw new ServiceError('VALIDATION', 'El comprobante ya está anulado.')
      receipt.status = 'anulado'
      receipt.voidedAt = nowIso()
      receipt.paidAt = undefined
      receipt.voidReason = cleanReason
      pushAudit(draft, {
        module: 'Comprobantes',
        action: 'Anulación de comprobante',
        entity: `${receipt.receiptType === 'boleta' ? 'Boleta' : 'Factura'} ${receipt.code}`,
        entityId: receipt.id,
        detail: `Anulado: ${cleanReason}`,
        severity: 'crítica',
      })
      return receipt
    })
    return clone(updated)
  },
}

/* -------------------------------------------------------------------------- */
/*                         Implementación: coberturas                        */
/* -------------------------------------------------------------------------- */

const planName = (data: ServiceData, planId: string) => data.plans.find((p) => p.id === planId)?.name ?? 'Plan'

const insuranceService: Services['insurance'] = {
  async listInsurers() {
    return clone(readLocalData().insurers)
  },

  async listPlans(): Promise<CoveragePlan[]> {
    return clone(readLocalData().plans)
  },

  async listAffiliations(filter: AffiliationFilter = {}) {
    const query = filter.query?.trim().toLowerCase() ?? ''
    const data = readLocalData()
    const rows = data.affiliations.filter((item) => {
      if (filter.insurerId && filter.insurerId !== 'todos' && item.insurerId !== filter.insurerId) return false
      if (filter.status && filter.status !== 'todos' && item.status !== filter.status) return false
      if (query) {
        const insurer = data.insurers.find((i) => i.id === item.insurerId)
        const text = `${patientName(item.patientId)} ${item.memberCode} ${planName(data, item.planId)} ${insurer?.name ?? ''}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })
    return clone(rows.sort((a, b) => patientName(a.patientId).localeCompare(patientName(b.patientId), 'es', { sensitivity: 'base' })))
  },

  async saveAffiliation(input: SaveAffiliationInput): Promise<Affiliation> {
    const memberCode = input.memberCode.trim().toUpperCase()
    if (!input.patientId) throw new ServiceError('VALIDATION', 'Seleccione el paciente.')
    if (!input.insurerId || !input.planId) throw new ServiceError('VALIDATION', 'Seleccione el seguro y el plan de cobertura.')
    if (!memberCode) throw new ServiceError('VALIDATION', 'Ingrese el código o número de afiliación.')
    if (!input.validFrom) throw new ServiceError('VALIDATION', 'Indique la fecha de inicio de vigencia.')
    if (input.validUntil && input.validUntil < input.validFrom) throw new ServiceError('VALIDATION', 'La fecha de fin no puede ser anterior al inicio de vigencia.')
    const saved = updateLocalData((draft) => {
      const insurer = draft.insurers.find((i) => i.id === input.insurerId)
      const plan = draft.plans.find((p) => p.id === input.planId)
      if (!insurer || !plan) throw new ServiceError('VALIDATION', 'El seguro o plan seleccionado no existe.')
      if (plan.insurerId !== input.insurerId) throw new ServiceError('VALIDATION', 'El plan no pertenece al seguro seleccionado.')
      const duplicate = draft.affiliations.find((a) => a.patientId === input.patientId && a.planId === input.planId && a.id !== input.id)
      if (duplicate && input.status === 'activo') throw new ServiceError('DUPLICATE', 'El paciente ya tiene una afiliación registrada en este plan.')
      const now = nowIso()
      let affiliation: Affiliation
      if (input.id) {
        const existing = draft.affiliations.find((a) => a.id === input.id)
        if (!existing) throw new ServiceError('NOT_FOUND', 'La afiliación no existe.')
        existing.insurerId = input.insurerId
        existing.planId = input.planId
        existing.memberCode = memberCode
        existing.status = input.status
        existing.validFrom = input.validFrom
        existing.validUntil = input.validUntil || undefined
        existing.notes = input.notes?.trim() || undefined
        existing.verifiedAt = now
        affiliation = existing
      } else {
        affiliation = {
          id: uid('af'),
          patientId: input.patientId,
          insurerId: input.insurerId,
          planId: input.planId,
          memberCode,
          status: input.status,
          validFrom: input.validFrom,
          validUntil: input.validUntil || undefined,
          verifiedAt: now,
          notes: input.notes?.trim() || undefined,
        }
        draft.affiliations.push(affiliation)
      }
      pushAudit(draft, {
        module: 'Coberturas',
        action: input.id ? 'Afiliación actualizada' : 'Nueva afiliación',
        entity: 'Afiliación',
        entityId: affiliation.id,
        detail: `${patientName(affiliation.patientId)} · ${plan.name} (${insurer.shortName}) · ${memberCode} · ${STATUS_AFFILIATION[affiliation.status]}.`,
        severity: affiliation.status === 'activo' ? 'info' : 'advertencia',
      })
      return affiliation
    })
    return clone(saved)
  },

  async updateAffiliationStatus(id: string, status: Affiliation['status']): Promise<Affiliation> {
    const updated = updateLocalData((draft) => {
      const affiliation = draft.affiliations.find((a) => a.id === id)
      if (!affiliation) throw new ServiceError('NOT_FOUND', 'La afiliación no existe.')
      if (affiliation.status === status) return affiliation
      const previous = STATUS_AFFILIATION[affiliation.status]
      affiliation.status = status
      affiliation.verifiedAt = nowIso()
      pushAudit(draft, {
        module: 'Coberturas',
        action: 'Cambio de estado de afiliación',
        entity: 'Afiliación',
        entityId: affiliation.id,
        detail: `${patientName(affiliation.patientId)} · ${planName(draft, affiliation.planId)}: ${previous} → ${STATUS_AFFILIATION[status]}.`,
        severity: status === 'activo' ? 'info' : 'advertencia',
      })
      return affiliation
    })
    return clone(updated)
  },
}

const STATUS_AFFILIATION: Record<Affiliation['status'], string> = { activo: 'Activo', suspendido: 'Suspendido', vencido: 'Vencido' }

/* -------------------------------------------------------------------------- */
/*                          Implementación: auditoría                         */
/* -------------------------------------------------------------------------- */

const auditService: Services['audit'] = {
  async listEvents(filter: AuditFilter = {}): Promise<AuditEvent[]> {
    const query = filter.query?.trim().toLowerCase() ?? ''
    const rows = readLocalData().auditEvents.filter((event) => {
      if (filter.module && filter.module !== 'todos' && event.module !== filter.module) return false
      if (filter.severity && filter.severity !== 'todos' && event.severity !== filter.severity) return false
      if (filter.date && dateKey(event.date) !== filter.date) return false
      if (query) {
        const text = `${event.action} ${event.entity} ${event.detail} ${event.userName} ${event.module}`.toLowerCase()
        if (!text.includes(query)) return false
      }
      return true
    })
    return clone(rows.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()))
  },

  async record(input: RecordAuditInput): Promise<AuditEvent> {
    return clone(audit(input))
  },
}

/* -------------------------------------------------------------------------- */
/*                                Fachada local                               */
/* -------------------------------------------------------------------------- */

export const createDemoServices = (): Services => ({
  session: {
    async getCurrentUser() {
      return { ...DEMO_USER }
    },
  },
  emergency: emergencyService,
  cash: cashService,
  insurance: insuranceService,
  audit: auditService,
  async resetLocalData() {
    resetStore()
  },
})
