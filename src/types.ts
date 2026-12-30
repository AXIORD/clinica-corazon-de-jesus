export type Sex = 'Femenino' | 'Masculino'
export type Insurer = 'SIS' | 'EsSalud' | 'Particular' | 'EPS' | 'Sanidad'

export interface Patient {
  id: string
  historyNumber: string
  dni: string
  name: string
  birthDate: string
  sex: Sex
  phone: string
  email: string
  address: string
  bloodType: string
  insurer: Insurer
  emergencyContact: { name: string; phone: string; relationship: string }
  allergies: string[]
  antecedents: { id: string; type: string; description: string; year?: string }[]
  registeredAt: string
  avatarTone?: string
}

export interface Doctor {
  id: string
  name: string
  specialty: string
  cmp: string
  color: string
  initials: string
  schedule: string
  room: string
}

export type BedStatus = 'ocupada' | 'disponible' | 'limpieza' | 'reservada'
export interface Bed {
  id: string
  code: string
  room: string
  floor: number
  area: 'Hospitalización' | 'UCI' | 'Maternidad' | 'Pediatría' | 'Aislamiento'
  status: BedStatus
  patientId?: string
  admissionId?: string
}

export type AdmissionStatus = 'hospitalizado' | 'egresado'
export type Severity = 'estable' | 'observación' | 'crítico' | 'recuperación'

export interface Admission {
  id: string
  patientId: string
  bedId: string
  doctorId: string
  service: string
  diagnosis: string
  cie10: string
  reason: string
  admittedAt: string
  dischargedAt?: string
  status: AdmissionStatus
  severity: Severity
  diet: string
}

export type EvolutionType = 'Ingreso' | 'Evolución' | 'Interconsulta' | 'Procedimiento' | 'Alta'
export interface Evolution {
  id: string
  patientId: string
  admissionId?: string
  doctorId: string
  date: string
  type: EvolutionType
  diagnosis: string
  subjective: string
  objective: string
  assessment: string
  plan: string
  indications: string[]
  procedures: string[]
}

export interface Indication {
  id: string
  patientId: string
  doctorId: string
  date: string
  medication: string
  dose: string
  route: string
  frequency: string
  duration: string
  status: 'activa' | 'suspendida' | 'cumplida'
  notes?: string
}

export interface VitalRecord {
  id: string
  patientId: string
  date: string
  pa: string
  fc: number
  fr: number
  temp: number
  spo2: number
  pain: number
  glucose?: number
  weight?: number
  by: string
}

export interface MedAdministration {
  id: string
  patientId: string
  medication: string
  dose: string
  route: string
  scheduledAt: string
  administeredAt?: string
  status: 'pendiente' | 'administrado' | 'omitido'
  nurse: string
  lot?: string
}

export interface NursingNote {
  id: string
  patientId: string
  date: string
  shift: 'Mañana' | 'Tarde' | 'Noche'
  note: string
  nurse: string
  category: 'Evolución' | 'Procedimiento' | 'Observación' | 'Educación'
}

export interface NursingTask {
  id: string
  time: string
  title: string
  patientId: string
  category: string
  done: boolean
}

export type MovementType = 'cargo' | 'pago' | 'descuento'
export type ChargeCategory =
  | 'Habitación'
  | 'Procedimiento'
  | 'Medicamento'
  | 'Insumo'
  | 'Laboratorio'
  | 'Imágenes'
  | 'Consulta'
  | 'Otro'

export interface AccountMovement {
  id: string
  patientId: string
  admissionId?: string
  date: string
  type: MovementType
  category: ChargeCategory
  description: string
  quantity: number
  unitPrice: number
  amount: number
  source?: string
  createdBy: string
}

export interface PrescriptionItem {
  id: string
  medication: string
  presentation: string
  dose: string
  frequency: string
  duration: string
  quantity: number
}

export type PrescriptionStatus = 'pendiente' | 'dispensada' | 'parcial' | 'vencida'
export interface Prescription {
  id: string
  code: string
  patientId: string
  doctorId: string
  date: string
  status: PrescriptionStatus
  items: PrescriptionItem[]
  origin: 'Consulta externa' | 'Alta hospitalaria' | 'Hospitalización'
  notes?: string
}

export interface Discharge {
  id: string
  patientId: string
  admissionId: string
  date: string
  doctorId: string
  diagnosis: string
  cie10: string
  summary: string
  indications: string[]
  prescriptionId?: string
  responsible: string
  relationship: string
  accountClosed: boolean
  totalAccount: number
}

export type MedicationCategory =
  | 'Analgésico'
  | 'Antibiótico'
  | 'Antiinflamatorio'
  | 'Cardiovascular'
  | 'Endocrino'
  | 'Gastrointestinal'
  | 'Respiratorio'
  | 'Insumo'
  | 'Otro'

export interface Medication {
  id: string
  name: string
  generic: string
  presentation: string
  category: MedicationCategory
  stock: number
  minStock: number
  unit: string
  lot: string
  expiryDate: string
  price: number
  location: string
  requiresPrescription: boolean
}

export interface InventoryMovement {
  id: string
  medicationId: string
  medicationName: string
  date: string
  type: 'entrada' | 'salida' | 'ajuste' | 'dispensación' | 'venta'
  quantity: number
  lot: string
  reason: string
  reference?: string
  user: string
}

export interface SaleItem {
  medicationId: string
  name: string
  quantity: number
  price: number
}

export interface Sale {
  id: string
  code: string
  date: string
  patientId?: string
  customerName: string
  items: SaleItem[]
  total: number
  paymentMethod: 'Efectivo' | 'Tarjeta' | 'Yape / Plin' | 'Transferencia'
  prescriptionId?: string
  pharmacist: string
}

export type LabPriority = 'Rutinario' | 'Urgente'
export type LabStatus = 'solicitado' | 'muestra' | 'procesando' | 'validando' | 'publicado'

export interface LabTest {
  id: string
  name: string
  result: string
  unit: string
  reference: string
  flag: 'normal' | 'alto' | 'bajo' | 'crítico' | 'pendiente'
}

export interface LabOrder {
  id: string
  code: string
  patientId: string
  doctorId: string
  date: string
  tests: LabTest[]
  priority: LabPriority
  status: LabStatus
  sampleType: string
  sampleId?: string
  collectedAt?: string
  processingAt?: string
  validatingAt?: string
  publishedAt?: string
  validatedBy?: string
  observations?: string
}

export type AppointmentStatus =
  | 'programada'
  | 'confirmada'
  | 'en_espera'
  | 'atendida'
  | 'cancelada'
  | 'reprogramada'
  | 'no_asistió'

export interface Appointment {
  id: string
  patientId: string
  doctorId: string
  specialty: string
  date: string
  time: string
  durationMin: number
  reason: string
  status: AppointmentStatus
  channel: 'Presencial' | 'Telemedicina'
  reminderSent: boolean
  createdAt: string
  checkedInAt?: string
  attendedAt?: string
}

export interface EmailTemplate {
  id: string
  name: string
  type: NotificationType
  subject: string
  body: string
  active: boolean
  updatedAt: string
}

export type NotificationType =
  | 'Confirmación'
  | 'Recordatorio'
  | 'Reprogramación'
  | 'Cancelación'
  | 'Resultado listo'
  | 'Receta lista'

export interface NotificationLog {
  id: string
  patientId?: string
  appointmentId?: string
  recipientName: string
  recipientEmail: string
  type: NotificationType
  subject: string
  templateId?: string
  status: 'enviado' | 'entregado' | 'abierto' | 'fallido' | 'programado'
  sentAt: string
}

export interface AutomationRule {
  id: string
  name: string
  description: string
  trigger: string
  timing: string
  active: boolean
  templateId: string
  sentCount: number
}

export interface Toast {
  id: string
  title: string
  description?: string
  variant: 'success' | 'info' | 'warning' | 'error'
}

export interface ClinicState {
  patients: Patient[]
  doctors: Doctor[]
  beds: Bed[]
  admissions: Admission[]
  evolutions: Evolution[]
  indications: Indication[]
  vitals: VitalRecord[]
  medAdministrations: MedAdministration[]
  nursingNotes: NursingNote[]
  nursingTasks: NursingTask[]
  accountMovements: AccountMovement[]
  prescriptions: Prescription[]
  discharges: Discharge[]
  medications: Medication[]
  inventoryMovements: InventoryMovement[]
  sales: Sale[]
  labOrders: LabOrder[]
  appointments: Appointment[]
  templates: EmailTemplate[]
  notificationLogs: NotificationLog[]
  automationRules: AutomationRule[]
}
