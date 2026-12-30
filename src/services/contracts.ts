/**
 * Contratos de servicios de la clínica.
 *
 * Estos tipos definen la frontera entre la interfaz y el origen de datos.
 * Todas las operaciones son asíncronas (Promise) para que el adaptador local
 * pueda sustituirse por un backend REST/RPC sin modificar componentes ni páginas.
 */

export class ServiceError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'ServiceError'
    this.code = code
  }
}

/** Respuesta paginada opcional para cuando los listados se resuelvan en servidor. */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/* -------------------------------------------------------------------------- */
/*                              Emergencia y triaje                           */
/* -------------------------------------------------------------------------- */

export type TriageLevel = 1 | 2 | 3 | 4 | 5
export type EmergencyStatus = 'en_espera' | 'en_atencion' | 'observacion' | 'hospitalizado' | 'alta'

export interface TriageLevelInfo {
  level: TriageLevel
  name: 'Rojo' | 'Naranja' | 'Amarillo' | 'Verde' | 'Azul'
  targetMinutes: number
  summary: string
  criteria: string
}

export interface EmergencyVitals {
  pa: string
  fc: number
  fr: number
  temp: number
  spo2: number
  pain: number
  glucose?: number
}

export type EmergencyNoteKind = 'Apertura' | 'Evolución' | 'Procedimiento' | 'Indicación' | 'Cambio de estado' | 'Cierre'

export interface EmergencyNote {
  id: string
  date: string
  author: string
  kind: EmergencyNoteKind
  text: string
}

export interface EmergencyCase {
  id: string
  code: string
  patientId: string
  arrivedAt: string
  reason: string
  triageLevel: TriageLevel
  status: EmergencyStatus
  vitals: EmergencyVitals
  room?: string
  doctorId?: string
  notes: EmergencyNote[]
  createdAt: string
  updatedAt: string
  startedAt?: string
  observationAt?: string
  closedAt?: string
  hospitalizationAdmissionId?: string
}

export interface EmergencyFilter {
  /** 'activos' = en espera, en atención u observación. 'todos' = sin filtro de estado. */
  status?: EmergencyStatus | 'activos' | 'todos'
  level?: TriageLevel
  query?: string
  /** Clave local YYYY-MM-DD para limitar a un día. */
  date?: string
}

export interface RegisterEmergencyArrivalInput {
  patientId: string
  reason: string
  triageLevel: TriageLevel
  vitals: EmergencyVitals
  room?: string
  doctorId?: string
  initialNote?: string
}

export interface UpdateEmergencyStatusInput {
  caseId: string
  status: EmergencyStatus
  note?: string
  room?: string
  doctorId?: string
  hospitalizationAdmissionId?: string
}

export interface AddEmergencyNoteInput {
  caseId: string
  kind: EmergencyNoteKind
  text: string
}

export interface EmergencyService {
  getTriageLevels(): Promise<TriageLevelInfo[]>
  listCases(filter?: EmergencyFilter): Promise<EmergencyCase[]>
  registerArrival(input: RegisterEmergencyArrivalInput): Promise<EmergencyCase>
  updateStatus(input: UpdateEmergencyStatusInput): Promise<EmergencyCase>
  addNote(input: AddEmergencyNoteInput): Promise<EmergencyCase>
}

/* -------------------------------------------------------------------------- */
/*                              Caja y comprobantes                           */
/* -------------------------------------------------------------------------- */

export type PaymentMethod = 'Efectivo' | 'Tarjeta' | 'Yape / Plin' | 'Transferencia'
export const PAYMENT_METHODS: PaymentMethod[] = ['Efectivo', 'Tarjeta', 'Yape / Plin', 'Transferencia']
export type CashMovementType = 'ingreso' | 'egreso'

export interface CashSession {
  id: string
  code: string
  openedAt: string
  openedBy: string
  openingAmount: number
  status: 'abierta' | 'cerrada'
  closedAt?: string
  closedBy?: string
  countedAmount?: number
  expectedAmount?: number
  difference?: number
  closingNotes?: string
}

export interface CashSessionSummary extends CashSession {
  cashIncomes: number
  cashExpenses: number
  cashReceipts: number
  otherIncomeReceipts: number
  receiptsByMethod: Record<PaymentMethod, number>
  expectedCash: number
  movementsCount: number
  receiptsCount: number
}

export interface CashMovement {
  id: string
  sessionId: string
  date: string
  type: CashMovementType
  category: string
  description: string
  amount: number
  method: PaymentMethod
  reference?: string
  createdBy: string
}

export interface AddCashMovementInput {
  sessionId: string
  type: CashMovementType
  category: string
  description: string
  amount: number
  method: PaymentMethod
  reference?: string
}

export interface OpenCashSessionInput {
  openingAmount: number
  notes?: string
}

export interface CloseCashSessionInput {
  sessionId: string
  countedAmount: number
  notes?: string
}

export type ReceiptType = 'boleta' | 'factura'
export type ReceiptStatus = 'pagado' | 'pendiente' | 'anulado'

export interface Receipt {
  id: string
  sessionId: string
  date: string
  paidAt?: string
  patientId: string
  admissionId?: string
  receiptType: ReceiptType
  series: string
  number: string
  code: string
  concept: string
  amount: number
  method: PaymentMethod
  status: ReceiptStatus
  createdBy: string
  voidedAt?: string
  voidReason?: string
  notes?: string
}

export interface RegisterReceiptInput {
  patientId: string
  admissionId?: string
  receiptType: ReceiptType
  concept: string
  amount: number
  method: PaymentMethod
  /** Por defecto 'pagado'. 'pendiente' emite el comprobante sin mover caja hasta cobrarlo. */
  status?: Extract<ReceiptStatus, 'pagado' | 'pendiente'>
  notes?: string
}

export interface ReceiptFilter {
  query?: string
  type?: ReceiptType | 'todos'
  status?: ReceiptStatus | 'todos'
  date?: string
}

export interface NextReceiptNumber {
  series: string
  number: string
  code: string
}

export interface CashService {
  getOpenSession(): Promise<CashSession | null>
  listSessions(): Promise<CashSession[]>
  getSessionSummary(sessionId: string): Promise<CashSessionSummary>
  openSession(input: OpenCashSessionInput): Promise<CashSession>
  closeSession(input: CloseCashSessionInput): Promise<CashSessionSummary>
  listMovements(sessionId?: string): Promise<CashMovement[]>
  addMovement(input: AddCashMovementInput): Promise<CashMovement>
  listReceipts(filter?: ReceiptFilter): Promise<Receipt[]>
  getNextReceiptNumber(type: ReceiptType): Promise<NextReceiptNumber>
  registerReceipt(input: RegisterReceiptInput): Promise<Receipt>
  settleReceipt(receiptId: string, method: PaymentMethod): Promise<Receipt>
  voidReceipt(receiptId: string, reason: string): Promise<Receipt>
}

/* -------------------------------------------------------------------------- */
/*                           Coberturas y seguros                             */
/* -------------------------------------------------------------------------- */

export type InsurerKind = 'público' | 'seguro' | 'particular' | 'convenio'
export type CopayMode = 'ninguno' | 'monto_fijo' | 'porcentaje'
export type AffiliationStatus = 'activo' | 'suspendido' | 'vencido'

export interface Insurer {
  id: string
  name: string
  shortName: string
  kind: InsurerKind
  code: string
  contact?: string
  active: boolean
}

export interface CoveragePlan {
  id: string
  insurerId: string
  name: string
  code: string
  coveragePercent: number
  copayMode: CopayMode
  copayValue: number
  consultationCoverage: number
  emergencyCoverage: number
  hospitalizationCoverage: number
  waitingPeriodDays?: number
  maxAnnualAmount?: number
  description: string
  active: boolean
}

export interface Affiliation {
  id: string
  patientId: string
  insurerId: string
  planId: string
  memberCode: string
  status: AffiliationStatus
  validFrom: string
  validUntil?: string
  verifiedAt?: string
  notes?: string
}

export interface SaveAffiliationInput {
  id?: string
  patientId: string
  insurerId: string
  planId: string
  memberCode: string
  status: AffiliationStatus
  validFrom: string
  validUntil?: string
  notes?: string
}

export interface AffiliationFilter {
  query?: string
  insurerId?: string | 'todos'
  status?: AffiliationStatus | 'todos'
}

export interface InsuranceService {
  listInsurers(): Promise<Insurer[]>
  listPlans(): Promise<CoveragePlan[]>
  listAffiliations(filter?: AffiliationFilter): Promise<Affiliation[]>
  saveAffiliation(input: SaveAffiliationInput): Promise<Affiliation>
  updateAffiliationStatus(id: string, status: AffiliationStatus): Promise<Affiliation>
}

/* -------------------------------------------------------------------------- */
/*                                 Auditoría                                  */
/* -------------------------------------------------------------------------- */

export type AuditModule =
  | 'Emergencia'
  | 'Caja'
  | 'Comprobantes'
  | 'Coberturas'
  | 'Auditoría'
  | 'Hospitalización'
  | 'Cuentas'
  | 'Farmacia'
  | 'Laboratorio'
  | 'Agenda'
  | 'Pacientes'
  | 'Altas'
  | 'Evoluciones'
  | 'Enfermería'
  | 'Sistema'

export type AuditSeverity = 'info' | 'advertencia' | 'crítica'

export interface AuditEvent {
  id: string
  date: string
  userId: string
  userName: string
  userRole: string
  module: AuditModule
  action: string
  entity: string
  entityId?: string
  detail: string
  severity: AuditSeverity
}

export interface AuditFilter {
  query?: string
  module?: AuditModule | 'todos'
  severity?: AuditSeverity | 'todos'
  date?: string
}

export interface RecordAuditInput {
  module: AuditModule
  action: string
  entity: string
  entityId?: string
  detail: string
  severity?: AuditSeverity
  userId?: string
  userName?: string
  userRole?: string
}

export interface AuditService {
  listEvents(filter?: AuditFilter): Promise<AuditEvent[]>
  record(input: RecordAuditInput): Promise<AuditEvent>
}

/* -------------------------------------------------------------------------- */
/*                             Sesión y fachada                               */
/* -------------------------------------------------------------------------- */

export interface SessionUser {
  id: string
  name: string
  role: string
  documentId?: string
}

export interface SessionService {
  getCurrentUser(): Promise<SessionUser>
}

export interface Services {
  session: SessionService
  emergency: EmergencyService
  cash: CashService
  insurance: InsuranceService
  audit: AuditService
  /** Utilidad exclusiva del adaptador local para restablecer los datos persistidos. */
  resetLocalData?: () => Promise<void>
}
