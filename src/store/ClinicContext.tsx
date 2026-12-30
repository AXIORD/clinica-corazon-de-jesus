import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  AccountMovement, Admission, Appointment, AppointmentStatus, BedStatus, ChargeCategory, ClinicState, Discharge,
  EvolutionType, InventoryMovement, LabOrder, LabTest, Medication, NotificationLog, NotificationType, Patient,
  Prescription, PrescriptionItem, Sale, Severity, Toast,
} from '../types'
import { createDemoState } from '../data/demo'
import { accountTotals } from '../data/operations'
import { getServices, resetServicesData } from '../services'
import { addDays, currency, dateKey, formatLongDay, formatLongDate, nowIso, parseDateKey, plural, uid } from '../lib/utils'

const STORAGE_KEY = 'ccj-clinica-state-v6'
const TONES = ['teal', 'coral', 'amber', 'blue', 'plum', 'sage', 'rose']

type ToastInput = Omit<Toast, 'id'>

interface ClinicContextValue {
  state: ClinicState
  toasts: Toast[]
  pushToast: (toast: ToastInput) => void
  dismissToast: (id: string) => void
  resetDemo: () => void
  addPatient: (input: {
    name: string; dni: string; birthDate: string; sex: Patient['sex']; phone: string; email: string; address: string;
    bloodType: string; insurer: Patient['insurer']; emergencyName: string; emergencyPhone: string; emergencyRelationship: string;
    allergies: string[]; antecedents: Patient['antecedents']
  }) => Patient
  updatePatient: (id: string, patch: Partial<Patient>) => void
  addEvolution: (input: {
    patientId: string; admissionId?: string; doctorId: string; type: EvolutionType; diagnosis: string;
    subjective: string; objective: string; assessment: string; plan: string; indications: string[]; procedures: string[];
  }) => void
  addIndication: (input: { patientId: string; doctorId: string; medication: string; dose: string; route: string; frequency: string; duration: string; notes?: string }) => void
  updateIndicationStatus: (id: string, status: 'activa' | 'suspendida' | 'cumplida') => void
  updateAdmissionSeverity: (id: string, severity: Severity) => void
  admitPatient: (input: { patientId: string; bedId: string; doctorId: string; service: string; diagnosis: string; cie10: string; reason: string; severity: Severity; diet: string }) => boolean
  completeDischarge: (input: {
    admissionId: string; doctorId: string; diagnosis: string; cie10: string; summary: string; indications: string[];
    prescriptionItems: PrescriptionItem[]; responsible: string; relationship: string; accountClosed: boolean
  }) => boolean
  setBedStatus: (bedId: string, status: BedStatus) => void
  addVital: (input: { patientId: string; pa: string; fc: number; fr: number; temp: number; spo2: number; pain: number; glucose?: number; weight?: number; by?: string }) => void
  administerMedication: (id: string) => void
  omitMedication: (id: string) => void
  addNursingNote: (input: { patientId: string; shift: 'Mañana' | 'Tarde' | 'Noche'; category: 'Evolución' | 'Procedimiento' | 'Observación' | 'Educación'; note: string; nurse?: string }) => void
  toggleNursingTask: (id: string) => void
  addNursingTask: (input: { time: string; title: string; patientId: string; category: string }) => void
  addCharge: (input: { patientId: string; admissionId?: string; category: ChargeCategory; description: string; quantity: number; unitPrice: number; source?: string }) => void
  addPayment: (input: { patientId: string; admissionId?: string; amount: number; description: string }) => void
  addDiscount: (input: { patientId: string; admissionId: string; amount: number; description: string }) => void
  addMedication: (input: Omit<Medication, 'id'>) => void
  updateMedication: (id: string, patch: Partial<Medication>) => void
  registerStockEntry: (input: { medicationId: string; quantity: number; lot: string; expiryDate: string; reason: string; reference?: string }) => void
  adjustStock: (input: { medicationId: string; type: 'salida' | 'ajuste'; quantity: number; reason: string }) => void
  dispensePrescription: (id: string) => boolean
  registerSale: (input: { customerName: string; patientId?: string; paymentMethod: Sale['paymentMethod']; items: { medicationId: string; quantity: number }[] }) => boolean
  createLabOrder: (input: { patientId: string; doctorId: string; tests: string[]; priority: LabOrder['priority']; sampleType: string; observations?: string }) => void
  collectLabSample: (id: string) => void
  startLabProcessing: (id: string) => void
  saveLabResults: (id: string, tests: LabTest[], observations?: string) => void
  publishLabResults: (id: string, tests?: LabTest[], observations?: string) => void
  createAppointment: (input: { patientId: string; doctorId: string; date: string; time: string; durationMin: number; reason: string; channel: Appointment['channel'] }) => boolean
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void
  rescheduleAppointment: (id: string, date: string, time: string) => boolean
  sendNotification: (input: { type: NotificationType; patientId: string; appointmentId?: string; templateId?: string }) => void
  updateTemplate: (id: string, patch: { name: string; subject: string; body: string }) => void
  toggleTemplateActive: (id: string) => void
  toggleAutomation: (id: string) => void
}

const ClinicContext = createContext<ClinicContextValue | null>(null)

const loadState = (): ClinicState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as { savedOn?: string; data?: ClinicState }
      // The demo dataset is generated around "today"; refresh it when the calendar day changes.
      if (parsed.savedOn === dateKey() && parsed.data && Array.isArray(parsed.data.patients) && Array.isArray(parsed.data.appointments)) {
        return parsed.data
      }
    }
  } catch {
    // Ignore corrupted storage and start from demo data.
  }
  return createDemoState()
}

const minutesFromTime = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

const fillTemplate = (text: string, vars: Record<string, string>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? `{{${key}}}`)

export function ClinicProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ClinicState>(loadState)
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedOn: dateKey(), data: state }))
    } catch {
      // Storage can be unavailable in private mode; the prototype still works in memory.
    }
  }, [state])

  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), [])

  const pushToast = useCallback((toast: ToastInput) => {
    const id = uid('toast')
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4800)
  }, [])

  const value = useMemo<ClinicContextValue>(() => {
    const nextHistoryNumber = () => {
      const max = state.patients.reduce((acc, p) => Math.max(acc, Number(p.historyNumber.replace(/\D/g, '')) || 0), 0)
      return `HC-${String(max + 1).padStart(6, '0')}`
    }

    const makeNotification = (
      prev: ClinicState, type: NotificationType, patientId: string, opts: { appointmentId?: string; date?: string; time?: string; doctorId?: string; templateId?: string } = {},
    ): NotificationLog | null => {
      const patient = prev.patients.find((p) => p.id === patientId)
      if (!patient) return null
      const template = prev.templates.find((t) => t.id === opts.templateId) ?? prev.templates.find((t) => t.type === type)
      if (!template) return null
      const doctor = prev.doctors.find((d) => d.id === opts.doctorId)
      const appointment = opts.appointmentId ? prev.appointments.find((a) => a.id === opts.appointmentId) : undefined
      const date = opts.date ?? appointment?.date ?? dateKey()
      const time = opts.time ?? appointment?.time ?? '--:--'
      const vars = {
        paciente: patient.name,
        fecha: formatLongDay(parseDateKey(date)),
        hora: time,
        medico: doctor?.name ?? 'nuestro equipo médico',
        especialidad: appointment?.specialty ?? doctor?.specialty ?? 'Medicina General',
        clinica: 'Clínica Corazón de Jesús',
      }
      return {
        id: uid('nl'), patientId, appointmentId: opts.appointmentId, recipientName: patient.name, recipientEmail: patient.email,
        type, subject: fillTemplate(template.subject, vars), templateId: template.id, status: 'entregado', sentAt: nowIso(),
      }
    }

    const hasSlotConflict = (prev: ClinicState, doctorId: string, date: string, time: string, duration: number, ignoreId?: string) => {
      const start = minutesFromTime(time)
      const end = start + duration
      return prev.appointments.some((a) => {
        if (a.id === ignoreId) return false
        if (a.doctorId !== doctorId || a.date !== date) return false
        if (a.status === 'cancelada' || a.status === 'no_asistió') return false
        const aStart = minutesFromTime(a.time)
        const aEnd = aStart + a.durationMin
        return start < aEnd && aStart < end
      })
    }

    return {
      state,
      toasts,
      pushToast,
      dismissToast,
      resetDemo: () => {
        localStorage.removeItem(STORAGE_KEY)
        void resetServicesData()
        setState(createDemoState())
        pushToast({ title: 'Datos restablecidos', description: 'La información volvió a su estado inicial.', variant: 'info' })
      },
      addPatient: (input) => {
        const patient: Patient = {
          id: uid('p'), historyNumber: nextHistoryNumber(), name: input.name, dni: input.dni, birthDate: input.birthDate, sex: input.sex,
          phone: input.phone, email: input.email, address: input.address, bloodType: input.bloodType, insurer: input.insurer,
          emergencyContact: { name: input.emergencyName, phone: input.emergencyPhone, relationship: input.emergencyRelationship },
          allergies: input.allergies, antecedents: input.antecedents, registeredAt: nowIso(),
          avatarTone: TONES[state.patients.length % TONES.length],
        }
        setState((prev) => ({ ...prev, patients: [patient, ...prev.patients] }))
        void getServices().audit.record({
          module: 'Pacientes', action: 'Paciente registrado', entity: 'Historia clínica', entityId: patient.id,
          detail: `${patient.name} · ${patient.historyNumber} · DNI ${patient.dni}.`,
        })
        pushToast({ title: 'Paciente registrado', description: `${patient.name} · ${patient.historyNumber}`, variant: 'success' })
        return patient
      },
      updatePatient: (id, patch) => {
        setState((prev) => ({ ...prev, patients: prev.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))
        pushToast({ title: 'Historia clínica actualizada', variant: 'success' })
      },
      addEvolution: (input) => {
        const indications = input.indications.filter(Boolean)
        const patient = state.patients.find((p) => p.id === input.patientId)
        void getServices().audit.record({
          module: 'Evoluciones', action: 'Evolución médica registrada', entity: 'Historia clínica', entityId: input.patientId,
          detail: `${patient?.name ?? 'Paciente'} · ${input.type} · ${input.diagnosis}.`,
        })
        setState((prev) => ({
          ...prev,
          evolutions: [{ id: uid('ev'), ...input, indications, procedures: input.procedures.filter(Boolean), date: nowIso() }, ...prev.evolutions],
          indications: [
            ...indications.map((med, index) => ({
              id: uid(`ind-${index}`), patientId: input.patientId, doctorId: input.doctorId, date: nowIso(),
              medication: med, dose: 'Según indicación', route: 'VO / EV', frequency: 'Según indicación',
              duration: 'Según evolución', status: 'activa' as const,
            })),
            ...prev.indications,
          ],
        }))
        pushToast({ title: 'Evolución médica registrada', description: 'La nota quedó vinculada a la historia clínica del paciente.', variant: 'success' })
      },
      addIndication: (input) => {
        setState((prev) => ({ ...prev, indications: [{ id: uid('ind'), ...input, date: nowIso(), status: 'activa' }, ...prev.indications] }))
        pushToast({ title: 'Indicación médica agregada', description: input.medication, variant: 'success' })
      },
      updateIndicationStatus: (id, status) => {
        setState((prev) => ({ ...prev, indications: prev.indications.map((i) => (i.id === id ? { ...i, status } : i)) }))
        pushToast({ title: 'Estado de indicación actualizado', description: status === 'suspendida' ? 'Medicamento suspendido.' : status === 'cumplida' ? 'Indicación marcada como cumplida.' : 'Indicación reactivada.', variant: 'info' })
      },
      updateAdmissionSeverity: (id, severity) => {
        const admission = state.admissions.find((a) => a.id === id)
        if (!admission) return
        const labels: Record<Severity, string> = { estable: 'Estable', observación: 'En observación', crítico: 'Crítico', recuperación: 'En recuperación' }
        setState((prev) => ({ ...prev, admissions: prev.admissions.map((a) => (a.id === id ? { ...a, severity } : a)) }))
        pushToast({ title: 'Estado clínico actualizado', description: `${labels[severity]} · visible para enfermería y el equipo médico.`, variant: 'success' })
      },
      admitPatient: (input) => {
        const patient = state.patients.find((p) => p.id === input.patientId)
        const bed = state.beds.find((b) => b.id === input.bedId)
        const doctor = state.doctors.find((d) => d.id === input.doctorId)
        if (!patient || !bed || !doctor) {
          pushToast({ title: 'No se pudo registrar el ingreso', description: 'Verifique paciente, cama y médico responsable.', variant: 'error' })
          return false
        }
        if (state.admissions.some((a) => a.patientId === input.patientId && a.status === 'hospitalizado')) {
          pushToast({ title: 'El paciente ya tiene una hospitalización activa', variant: 'error' })
          return false
        }
        if (bed.status !== 'disponible' && bed.status !== 'reservada') {
          pushToast({ title: 'La cama seleccionada no está disponible', variant: 'error' })
          return false
        }
        const admissionId = uid('adm')
        const now = nowIso()
        const admission: Admission = { id: admissionId, ...input, admittedAt: now, status: 'hospitalizado' }
        const evolutionId = uid('ev')
        const chargeId = uid('cm')
        setState((prev) => ({
          ...prev,
          admissions: [admission, ...prev.admissions],
          beds: prev.beds.map((b) => (b.id === input.bedId ? { ...b, status: 'ocupada', patientId: input.patientId, admissionId } : b)),
          evolutions: [{
            id: evolutionId, patientId: input.patientId, admissionId, doctorId: input.doctorId, date: now, type: 'Ingreso', diagnosis: input.diagnosis,
            subjective: input.reason, objective: 'Paciente admitido para evaluación y manejo hospitalario. Signos vitales iniciales registrados por enfermería.',
            assessment: `${input.diagnosis} (${input.cie10}).`, plan: `Manejo en el servicio de ${input.service}. Dieta: ${input.diet}.`,
            indications: [], procedures: [],
          }, ...prev.evolutions],
          accountMovements: [{
            id: chargeId, patientId: input.patientId, admissionId, date: now, type: 'cargo', category: 'Consulta',
            description: 'Valoración médica de ingreso hospitalario', quantity: 1, unitPrice: 120, amount: 120, createdBy: 'Facturación',
          }, ...prev.accountMovements],
        }))
        void getServices().audit.record({
          module: 'Hospitalización', action: 'Ingreso hospitalario', entity: 'Hospitalización', entityId: admissionId,
          detail: `${patient.name} · ${bed.area} ${bed.code} · ${doctor.name} · ${input.diagnosis}.`, severity: 'advertencia',
        })
        pushToast({ title: 'Ingreso hospitalario registrado', description: `${patient.name} · ${bed.area} ${bed.code}`, variant: 'success' })
        return true
      },
      completeDischarge: (input) => {
        const admission = state.admissions.find((a) => a.id === input.admissionId)
        if (!admission) return false
        const patient = state.patients.find((p) => p.id === admission.patientId)
        const bed = state.beds.find((b) => b.id === admission.bedId)
        const doctor = state.doctors.find((d) => d.id === input.doctorId)
        if (!patient || !doctor) {
          pushToast({ title: 'No se pudo completar el alta', variant: 'error' })
          return false
        }
        const now = nowIso()
        const totals = accountTotals(state.accountMovements, admission.id)
        let prescriptionId: string | undefined
        let newPrescription: Prescription | null = null
        if (input.prescriptionItems.length > 0) {
          prescriptionId = uid('rx')
          const nextNumber = state.prescriptions.reduce((acc, r) => Math.max(acc, Number(r.code.replace(/\D/g, '')) || 0), 0) + 1
          newPrescription = {
            id: prescriptionId, code: `RX-${String(nextNumber).padStart(5, '0')}`, patientId: patient.id, doctorId: doctor.id, date: now,
            status: 'pendiente', origin: 'Alta hospitalaria', items: input.prescriptionItems, notes: 'Receta generada al alta hospitalaria.',
          }
        }
        const discharge: Discharge = {
          id: uid('dsc'), patientId: patient.id, admissionId: admission.id, date: now, doctorId: doctor.id, diagnosis: input.diagnosis,
          cie10: input.cie10, summary: input.summary, indications: input.indications, prescriptionId,
          responsible: input.responsible, relationship: input.relationship, accountClosed: input.accountClosed, totalAccount: totals.charges - totals.discounts,
        }
        const nextAdmissionId = admission.id
        setState((prev) => ({
          ...prev,
          admissions: prev.admissions.map((a) => (a.id === nextAdmissionId ? { ...a, status: 'egresado', dischargedAt: now } : a)),
          beds: prev.beds.map((b) => (b.admissionId === nextAdmissionId ? { ...b, status: 'limpieza', patientId: undefined, admissionId: undefined } : b)),
          discharges: [discharge, ...prev.discharges],
          prescriptions: newPrescription ? [newPrescription, ...prev.prescriptions] : prev.prescriptions,
          evolutions: [{
            id: uid('ev'), patientId: patient.id, admissionId: admission.id, doctorId: doctor.id, date: now, type: 'Alta',
            diagnosis: input.diagnosis, subjective: 'Paciente y familiar reciben indicaciones de alta y signos de alarma.',
            objective: 'Paciente en condiciones clínicas adecuadas para continuar manejo ambulatorio.',
            assessment: `Alta médica. Diagnóstico de egreso: ${input.diagnosis} (${input.cie10}).`,
            plan: input.indications.join(' · '), indications: input.indications, procedures: [],
          }, ...prev.evolutions],
        }))
        void getServices().audit.record({
          module: 'Altas', action: 'Alta y egreso registrados', entity: 'Alta médica', entityId: discharge.id,
          detail: `${patient.name} · ${input.diagnosis} · Cuenta ${input.accountClosed ? 'cerrada' : 'pendiente'} por ${currency(discharge.totalAccount)}.`,
        })
        pushToast({
          title: 'Alta y egreso registrados',
          description: `${patient.name} · ${bed ? `${bed.area} ${bed.code}` : 'Habitación'} pasa a limpieza.${newPrescription ? ' Receta enviada a farmacia.' : ''}`,
          variant: 'success',
        })
        return true
      },
      setBedStatus: (bedId, status) => {
        setState((prev) => ({ ...prev, beds: prev.beds.map((b) => (b.id === bedId && b.status !== 'ocupada' ? { ...b, status } : b)) }))
        pushToast({ title: 'Estado de cama actualizado', description: status === 'disponible' ? 'Cama lista para un nuevo ingreso.' : status === 'limpieza' ? 'Cama marcada en limpieza.' : 'Cama reservada.', variant: 'info' })
      },
      addVital: (input) => {
        setState((prev) => ({ ...prev, vitals: [...prev.vitals, { id: uid('v'), ...input, date: nowIso(), by: input.by ?? 'Enf. Lucía Tapia' }] }))
        pushToast({ title: 'Signos vitales registrados', description: `PA ${input.pa} · FC ${input.fc} · T° ${input.temp} °C · SpO2 ${input.spo2}%`, variant: 'success' })
      },
      administerMedication: (id) => {
        setState((prev) => ({ ...prev, medAdministrations: prev.medAdministrations.map((m) => (m.id === id ? { ...m, status: 'administrado', administeredAt: nowIso(), nurse: 'Enf. Lucía Tapia' } : m)) }))
        pushToast({ title: 'Medicamento administrado', description: 'Se registró la hora y la enfermera responsable.', variant: 'success' })
      },
      omitMedication: (id) => {
        setState((prev) => ({ ...prev, medAdministrations: prev.medAdministrations.map((m) => (m.id === id ? { ...m, status: 'omitido', administeredAt: undefined, nurse: 'Enf. Lucía Tapia' } : m)) }))
        pushToast({ title: 'Administración omitida', description: 'Se registró la omisión para revisión médica.', variant: 'warning' })
      },
      addNursingNote: (input) => {
        setState((prev) => ({ ...prev, nursingNotes: [{ id: uid('nn'), ...input, date: nowIso(), nurse: input.nurse ?? 'Enf. Lucía Tapia' }, ...prev.nursingNotes] }))
        pushToast({ title: 'Nota de enfermería registrada', variant: 'success' })
      },
      toggleNursingTask: (id) => {
        setState((prev) => ({ ...prev, nursingTasks: prev.nursingTasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }))
      },
      addNursingTask: (input) => {
        setState((prev) => ({ ...prev, nursingTasks: [...prev.nursingTasks, { id: uid('nt'), ...input, done: false }] }))
        pushToast({ title: 'Actividad agregada al turno', description: `${input.time} · ${input.title}`, variant: 'success' })
      },
      addCharge: (input) => {
        const amount = Number((input.quantity * input.unitPrice).toFixed(2))
        const movement: AccountMovement = {
          id: uid('cm'), patientId: input.patientId, admissionId: input.admissionId, date: nowIso(), type: 'cargo',
          category: input.category, description: input.description, quantity: input.quantity, unitPrice: input.unitPrice, amount,
          createdBy: 'Caja Central', source: input.source,
        }
        setState((prev) => ({ ...prev, accountMovements: [movement, ...prev.accountMovements] }))
        void getServices().audit.record({
          module: 'Cuentas', action: 'Cargo registrado', entity: 'Cuenta hospitalaria', entityId: movement.id,
          detail: `${state.patients.find((p) => p.id === input.patientId)?.name ?? 'Paciente'} · ${input.description} · ${currency(amount)}.`,
        })
        pushToast({ title: 'Cargo registrado en la cuenta', description: `${input.description} · ${currency(amount)}`, variant: 'success' })
      },
      addPayment: (input) => {
        const movement: AccountMovement = {
          id: uid('cm'), patientId: input.patientId, admissionId: input.admissionId, date: nowIso(), type: 'pago', category: 'Otro',
          description: input.description, quantity: 1, unitPrice: input.amount, amount: input.amount, createdBy: 'Caja Central', source: 'Caja',
        }
        setState((prev) => ({ ...prev, accountMovements: [movement, ...prev.accountMovements] }))
        void getServices().audit.record({
          module: 'Cuentas', action: 'Pago registrado', entity: 'Cuenta hospitalaria', entityId: movement.id,
          detail: `${state.patients.find((p) => p.id === input.patientId)?.name ?? 'Paciente'} · ${currency(input.amount)} · ${input.description}.`,
        })
        pushToast({ title: 'Pago registrado', description: `${currency(input.amount)} abonados a la cuenta.`, variant: 'success' })
      },
      addDiscount: (input) => {
        const amount = Number(input.amount.toFixed(2))
        if (amount <= 0) return
        const movement: AccountMovement = {
          id: uid('cm'), patientId: input.patientId, admissionId: input.admissionId, date: nowIso(), type: 'descuento', category: 'Otro',
          description: input.description, quantity: 1, unitPrice: amount, amount, createdBy: 'Caja Central', source: 'Convenio',
        }
        setState((prev) => ({ ...prev, accountMovements: [movement, ...prev.accountMovements] }))
        void getServices().audit.record({
          module: 'Cuentas', action: 'Descuento aplicado', entity: 'Cuenta hospitalaria', entityId: movement.id,
          detail: `${state.patients.find((p) => p.id === input.patientId)?.name ?? 'Paciente'} · ${input.description} · − ${currency(amount)}.`,
        })
        pushToast({ title: 'Descuento aplicado a la cuenta', description: `${input.description} · − ${currency(amount)}`, variant: 'info' })
      },
      addMedication: (input) => {
        setState((prev) => ({ ...prev, medications: [{ id: uid('m'), ...input }, ...prev.medications] }))
        pushToast({ title: 'Medicamento agregado al catálogo', description: input.name, variant: 'success' })
      },
      updateMedication: (id, patch) => {
        setState((prev) => ({ ...prev, medications: prev.medications.map((m) => (m.id === id ? { ...m, ...patch } : m)) }))
        pushToast({ title: 'Medicamento actualizado', variant: 'success' })
      },
      registerStockEntry: (input) => {
        const med = state.medications.find((m) => m.id === input.medicationId)
        if (!med) return
        const movement: InventoryMovement = {
          id: uid('im'), medicationId: med.id, medicationName: med.name, date: nowIso(), type: 'entrada', quantity: input.quantity,
          lot: input.lot, reason: input.reason, reference: input.reference, user: 'QF. Renzo Aliaga',
        }
        setState((prev) => ({
          ...prev,
          medications: prev.medications.map((m) => (m.id === med.id ? { ...m, stock: m.stock + input.quantity, lot: input.lot, expiryDate: input.expiryDate } : m)),
          inventoryMovements: [movement, ...prev.inventoryMovements],
        }))
        pushToast({ title: 'Entrada de inventario registrada', description: `${med.name} · +${input.quantity} ${med.unit}`, variant: 'success' })
      },
      adjustStock: (input) => {
        const med = state.medications.find((m) => m.id === input.medicationId)
        if (!med) return
        if (input.quantity > med.stock) {
          pushToast({ title: 'Stock insuficiente', description: `Solo hay ${med.stock} ${med.unit} disponibles.`, variant: 'error' })
          return
        }
        const movement: InventoryMovement = {
          id: uid('im'), medicationId: med.id, medicationName: med.name, date: nowIso(), type: input.type, quantity: input.quantity,
          lot: med.lot, reason: input.reason, user: 'QF. Renzo Aliaga',
        }
        setState((prev) => ({
          ...prev,
          medications: prev.medications.map((m) => (m.id === med.id ? { ...m, stock: Math.max(0, m.stock - input.quantity) } : m)),
          inventoryMovements: [movement, ...prev.inventoryMovements],
        }))
        pushToast({ title: input.type === 'salida' ? 'Salida de inventario registrada' : 'Ajuste de inventario registrado', description: `${med.name} · −${input.quantity} ${med.unit}`, variant: 'info' })
      },
      dispensePrescription: (id) => {
        const rx = state.prescriptions.find((r) => r.id === id)
        if (!rx) return false
        if (rx.status === 'dispensada') {
          pushToast({ title: 'Esta receta ya fue dispensada', variant: 'warning' })
          return false
        }
        const movements: InventoryMovement[] = []
        const accountCharges: AccountMovement[] = []
        const updates = new Map<string, number>()
        const activeAdmission = state.admissions.find((a) => a.patientId === rx.patientId && a.status === 'hospitalizado')
        let allFulfilled = true
        const shortages: string[] = []
        for (const item of rx.items) {
          const med = state.medications.find((m) => m.name.toLowerCase() === item.medication.toLowerCase())
            ?? state.medications.find((m) => item.medication.toLowerCase().startsWith(m.name.toLowerCase().split(' ')[0]))
          if (!med) {
            allFulfilled = false
            shortages.push(item.medication)
            continue
          }
          const available = Math.max(0, med.stock - (updates.get(med.id) ?? 0))
          const dispensed = Math.min(available, item.quantity)
          if (dispensed < item.quantity) {
            allFulfilled = false
            shortages.push(`${item.medication} (faltan ${item.quantity - dispensed})`)
          }
          if (dispensed > 0) {
            updates.set(med.id, (updates.get(med.id) ?? 0) + dispensed)
            movements.push({
              id: uid('im'), medicationId: med.id, medicationName: med.name, date: nowIso(), type: 'dispensación', quantity: dispensed,
              lot: med.lot, reason: `Dispensación de receta ${rx.code}`, reference: rx.code, user: 'QF. Renzo Aliaga',
            })
            if (activeAdmission) {
              accountCharges.push({
                id: uid('cm'), patientId: rx.patientId, admissionId: activeAdmission.id, date: nowIso(), type: 'cargo', category: 'Medicamento',
                description: `${med.name} · dispensación ${rx.code}`, quantity: dispensed, unitPrice: med.price, amount: Number((dispensed * med.price).toFixed(2)),
                source: 'Farmacia', createdBy: 'QF. Renzo Aliaga',
              })
            }
          }
        }
        const patient = state.patients.find((p) => p.id === rx.patientId)
        setState((prev) => ({
          ...prev,
          prescriptions: prev.prescriptions.map((r) => (r.id === id ? { ...r, status: allFulfilled ? 'dispensada' : 'parcial' } : r)),
          medications: prev.medications.map((m) => (updates.has(m.id) ? { ...m, stock: m.stock - (updates.get(m.id) ?? 0) } : m)),
          inventoryMovements: [...movements, ...prev.inventoryMovements],
          accountMovements: [...accountCharges, ...prev.accountMovements],
        }))
        void getServices().audit.record({
          module: 'Farmacia', action: allFulfilled ? 'Receta dispensada' : 'Dispensación parcial', entity: `Receta ${rx.code}`, entityId: rx.id,
          detail: `${patient?.name ?? 'Paciente'} · ${allFulfilled ? 'medicación entregada completa' : `faltantes: ${shortages.join(', ')}`}.`,
          severity: allFulfilled ? 'info' : 'advertencia',
        })
        pushToast({
          title: allFulfilled ? 'Receta dispensada' : 'Dispensación parcial registrada',
          description: allFulfilled
            ? `${rx.code} · ${patient?.name ?? 'Paciente'} · inventario actualizado${accountCharges.length > 0 ? ' y cargo agregado a la cuenta hospitalaria.' : '.'}`
            : `Stock insuficiente para: ${shortages.join(', ')}.`,
          variant: allFulfilled ? 'success' : 'warning',
        })
        return true
      },
      registerSale: (input) => {
        if (!input.customerName.trim() || input.items.length === 0) {
          pushToast({ title: 'Complete los datos de la venta', description: 'Indique el cliente y al menos un producto.', variant: 'error' })
          return false
        }
        const saleItems: Sale['items'] = []
        const updates = new Map<string, number>()
        for (const item of input.items) {
          const med = state.medications.find((m) => m.id === item.medicationId)
          if (!med || item.quantity <= 0) continue
          if (item.quantity > med.stock) {
            pushToast({ title: 'Stock insuficiente', description: `${med.name}: disponible ${med.stock} ${med.unit}.`, variant: 'error' })
            return false
          }
          if ((updates.get(med.id) ?? 0) + item.quantity > med.stock) {
            pushToast({ title: 'Stock insuficiente', description: `${med.name}: disponible ${med.stock} ${med.unit}.`, variant: 'error' })
            return false
          }
          updates.set(med.id, (updates.get(med.id) ?? 0) + item.quantity)
          saleItems.push({ medicationId: med.id, name: med.name, quantity: item.quantity, price: med.price })
        }
        if (saleItems.length === 0) return false
        const total = Number(saleItems.reduce((sum, i) => sum + i.quantity * i.price, 0).toFixed(2))
        const nextNumber = state.sales.reduce((acc, s) => Math.max(acc, Number(s.code.replace(/\D/g, '')) || 0), 0) + 1
        const sale: Sale = {
          id: uid('sale'), code: `V-${String(nextNumber).padStart(6, '0')}`, date: nowIso(), patientId: input.patientId, customerName: input.customerName,
          items: saleItems, total, paymentMethod: input.paymentMethod, pharmacist: 'QF. Renzo Aliaga',
        }
        const movements: InventoryMovement[] = saleItems.map((item) => {
          const med = state.medications.find((m) => m.id === item.medicationId)!
          return {
            id: uid('im'), medicationId: med.id, medicationName: med.name, date: nowIso(), type: 'venta', quantity: item.quantity,
            lot: med.lot, reason: 'Venta directa en farmacia', reference: sale.code, user: 'QF. Renzo Aliaga',
          }
        })
        setState((prev) => ({
          ...prev,
          sales: [sale, ...prev.sales],
          medications: prev.medications.map((m) => (updates.has(m.id) ? { ...m, stock: m.stock - (updates.get(m.id) ?? 0) } : m)),
          inventoryMovements: [...movements, ...prev.inventoryMovements],
        }))
        void getServices().audit.record({
          module: 'Farmacia', action: 'Venta registrada', entity: `Venta ${sale.code}`, entityId: sale.id,
          detail: `${sale.customerName} · ${currency(total)} · ${input.paymentMethod}.`,
        })
        pushToast({ title: 'Venta registrada', description: `${sale.code} · S/ ${total.toFixed(2)} · ${input.paymentMethod}`, variant: 'success' })
        return true
      },
      createLabOrder: (input) => {
        if (input.tests.length === 0) {
          pushToast({ title: 'Seleccione al menos un examen', variant: 'error' })
          return
        }
        const nextNumber = state.labOrders.reduce((acc, o) => Math.max(acc, Number(o.code.replace(/\D/g, '')) || 0), 0) + 1
        const order: LabOrder = {
          id: uid('lab'), code: `LAB-${String(nextNumber).padStart(4, '0')}`, patientId: input.patientId, doctorId: input.doctorId, date: nowIso(),
          priority: input.priority, status: 'solicitado', sampleType: input.sampleType, observations: input.observations,
          tests: input.tests.map((name) => ({ id: uid('lt'), name, result: '', unit: '', reference: 'Pendiente de procesamiento', flag: 'pendiente' as const })),
        }
        setState((prev) => ({ ...prev, labOrders: [order, ...prev.labOrders] }))
        pushToast({ title: 'Solicitud de laboratorio creada', description: `${order.code} · ${plural(input.tests.length, 'examen', 'exámenes')}`, variant: 'success' })
      },
      collectLabSample: (id) => {
        const count = state.labOrders.length + 419
        setState((prev) => ({
          ...prev,
          labOrders: prev.labOrders.map((o) => (o.id === id ? { ...o, status: 'muestra', sampleId: o.sampleId ?? `M-0${count}`, collectedAt: nowIso() } : o)),
        }))
        pushToast({ title: 'Muestra registrada', description: 'La solicitud pasa a procesamiento.', variant: 'success' })
      },
      startLabProcessing: (id) => {
        setState((prev) => ({ ...prev, labOrders: prev.labOrders.map((o) => (o.id === id ? { ...o, status: 'procesando', processingAt: nowIso() } : o)) }))
        pushToast({ title: 'Procesamiento iniciado', variant: 'info' })
      },
      saveLabResults: (id, tests, observations) => {
        setState((prev) => ({
          ...prev,
          labOrders: prev.labOrders.map((o) => (o.id === id ? { ...o, status: 'validando', tests, observations: observations ?? o.observations, validatingAt: nowIso() } : o)),
        }))
        pushToast({ title: 'Resultados guardados', description: 'La orden queda pendiente de validación.', variant: 'info' })
      },
      publishLabResults: (id, tests, observations) => {
        const order = state.labOrders.find((o) => o.id === id)
        if (!order) return
        const finalTests = tests ?? order.tests
        const finalObservations = observations ?? order.observations
        const hasCritical = finalTests.some((t) => t.flag === 'crítico')
        let log: NotificationLog | null = null
        const rule = state.automationRules.find((r) => r.templateId === 'tpl-results' && r.active)
        if (rule) log = makeNotification(state, 'Resultado listo', order.patientId, { templateId: rule.templateId })
        const activeAdmission = state.admissions.find((a) => a.patientId === order.patientId && a.status === 'hospitalizado')
        const labCharge: AccountMovement | null = activeAdmission ? {
          id: uid('cm'), patientId: order.patientId, admissionId: activeAdmission.id, date: nowIso(), type: 'cargo', category: 'Laboratorio',
          description: `Laboratorio ${order.code} · ${plural(finalTests.length, 'examen', 'exámenes')}`, quantity: finalTests.length, unitPrice: 45,
          amount: finalTests.length * 45, source: 'Laboratorio', createdBy: 'BQ. Sandra Lévano',
        } : null
        setState((prev) => ({
          ...prev,
          labOrders: prev.labOrders.map((o) => (o.id === id ? { ...o, status: 'publicado', tests: finalTests, observations: finalObservations, publishedAt: nowIso(), validatedBy: 'BQ. Sandra Lévano' } : o)),
          notificationLogs: log ? [log, ...prev.notificationLogs] : prev.notificationLogs,
          accountMovements: labCharge ? [labCharge, ...prev.accountMovements] : prev.accountMovements,
        }))
        void getServices().audit.record({
          module: 'Laboratorio', action: 'Resultados publicados', entity: `Orden ${order.code}`, entityId: order.id,
          detail: `${state.patients.find((p) => p.id === order.patientId)?.name ?? 'Paciente'} · ${plural(finalTests.length, 'examen', 'exámenes')} validados${hasCritical ? ' con resultado crítico' : ''}.`,
          severity: hasCritical ? 'advertencia' : 'info',
        })
        pushToast({
          title: 'Resultados validados y publicados',
          description: `${hasCritical ? 'Resultado crítico visible en la historia clínica. Se notificó al paciente.' : 'Vinculados a la historia clínica del paciente.'}${labCharge ? ' Cargo agregado a la cuenta hospitalaria.' : ''}`,
          variant: hasCritical ? 'warning' : 'success',
        })
      },
      createAppointment: (input) => {
        const doctor = state.doctors.find((d) => d.id === input.doctorId)
        const patient = state.patients.find((p) => p.id === input.patientId)
        if (!doctor || !patient) {
          pushToast({ title: 'No se pudo crear la cita', variant: 'error' })
          return false
        }
        if (hasSlotConflict(state, input.doctorId, input.date, input.time, input.durationMin)) {
          pushToast({ title: 'Horario no disponible', description: `${doctor.name} ya tiene una cita en ese bloque. Elija otra fecha u hora.`, variant: 'error' })
          return false
        }
        const appointment: Appointment = {
          id: uid('ap'), patientId: input.patientId, doctorId: input.doctorId, specialty: doctor.specialty, date: input.date, time: input.time,
          durationMin: input.durationMin, reason: input.reason, status: 'programada', channel: input.channel, reminderSent: true, createdAt: nowIso(),
        }
        const rule = state.automationRules.find((r) => r.templateId === 'tpl-confirm' && r.active)
        const log = rule ? makeNotification(state, 'Confirmación', input.patientId, { appointmentId: appointment.id, date: input.date, time: input.time, doctorId: input.doctorId, templateId: rule.templateId }) : null
        setState((prev) => ({
          ...prev, appointments: [appointment, ...prev.appointments],
          notificationLogs: log ? [log, ...prev.notificationLogs] : prev.notificationLogs,
          automationRules: rule ? prev.automationRules.map((r) => (r.id === rule.id ? { ...r, sentCount: r.sentCount + 1 } : r)) : prev.automationRules,
        }))
        void getServices().audit.record({
          module: 'Agenda', action: 'Cita registrada', entity: 'Agenda médica', entityId: appointment.id,
          detail: `${patient.name} · ${doctor.name} · ${formatLongDate(parseDateKey(input.date))} ${input.time}.`,
        })
        pushToast({ title: 'Cita registrada', description: log ? `Se envió confirmación a ${patient.email}.` : `${patient.name} · ${formatLongDate(parseDateKey(input.date))} ${input.time}`, variant: 'success' })
        return true
      },
      updateAppointmentStatus: (id, status) => {
        const appointment = state.appointments.find((a) => a.id === id)
        if (!appointment) return
        let log: NotificationLog | null = null
        if (status === 'confirmada') {
          const rule = state.automationRules.find((r) => r.templateId === 'tpl-confirm' && r.active)
          if (rule && appointment.status !== 'confirmada') log = makeNotification(state, 'Confirmación', appointment.patientId, { appointmentId: id, templateId: rule.templateId, doctorId: appointment.doctorId })
        }
        if (status === 'cancelada') {
          const rule = state.automationRules.find((r) => r.templateId === 'tpl-cancel' && r.active)
          if (rule) log = makeNotification(state, 'Cancelación', appointment.patientId, { appointmentId: id, templateId: rule.templateId, doctorId: appointment.doctorId })
        }
        const extra: Partial<Appointment> = {}
        if (status === 'en_espera') extra.checkedInAt = nowIso()
        if (status === 'atendida') { extra.attendedAt = nowIso(); extra.checkedInAt = appointment.checkedInAt ?? nowIso() }
        setState((prev) => ({
          ...prev,
          appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status, ...extra } : a)),
          notificationLogs: log ? [log, ...prev.notificationLogs] : prev.notificationLogs,
        }))
        const labels: Record<AppointmentStatus, string> = {
          programada: 'Cita marcada como programada', confirmada: 'Cita confirmada', en_espera: 'Paciente registrado en sala de espera',
          atendida: 'Atención completada', cancelada: 'Cita cancelada', reprogramada: 'Cita reprogramada', no_asistió: 'Inasistencia registrada',
        }
        pushToast({ title: labels[status], description: log ? `Se notificó a ${log.recipientEmail}.` : undefined, variant: status === 'cancelada' || status === 'no_asistió' ? 'warning' : 'success' })
      },
      rescheduleAppointment: (id, date, time) => {
        const appointment = state.appointments.find((a) => a.id === id)
        if (!appointment) return false
        if (hasSlotConflict(state, appointment.doctorId, date, time, appointment.durationMin, id)) {
          pushToast({ title: 'Horario no disponible', description: 'El médico ya tiene una cita en ese bloque. Elija otra fecha u hora.', variant: 'error' })
          return false
        }
        const rule = state.automationRules.find((r) => r.templateId === 'tpl-reprog' && r.active)
        const log = rule ? makeNotification(state, 'Reprogramación', appointment.patientId, { appointmentId: id, date, time, doctorId: appointment.doctorId, templateId: rule.templateId }) : null
        setState((prev) => ({
          ...prev,
          appointments: prev.appointments.map((a) => (a.id === id ? { ...a, date, time, status: 'reprogramada', reminderSent: true } : a)),
          notificationLogs: log ? [log, ...prev.notificationLogs] : prev.notificationLogs,
        }))
        pushToast({ title: 'Cita reprogramada', description: log ? `Se envió el aviso a ${log.recipientEmail}.` : `${formatLongDate(parseDateKey(date))} · ${time}`, variant: 'success' })
        return true
      },
      sendNotification: (input) => {
        const template = input.templateId ? state.templates.find((t) => t.id === input.templateId) : state.templates.find((t) => t.type === input.type)
        if (!template) {
          pushToast({ title: 'No hay una plantilla disponible para este aviso', variant: 'error' })
          return
        }
        const log = makeNotification(state, input.type, input.patientId, { appointmentId: input.appointmentId, templateId: template.id })
        if (!log) return
        const appointment = input.appointmentId ? state.appointments.find((a) => a.id === input.appointmentId) : undefined
        setState((prev) => ({
          ...prev,
          notificationLogs: [log, ...prev.notificationLogs],
          appointments: appointment ? prev.appointments.map((a) => (a.id === appointment.id ? { ...a, reminderSent: true } : a)) : prev.appointments,
          automationRules: prev.automationRules.map((r) => (r.templateId === template.id ? { ...r, sentCount: r.sentCount + 1 } : r)),
        }))
        pushToast({ title: 'Correo enviado', description: `${log.type} · ${log.recipientEmail}`, variant: 'success' })
      },
      updateTemplate: (id, patch) => {
        setState((prev) => ({ ...prev, templates: prev.templates.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: nowIso() } : t)) }))
        pushToast({ title: 'Plantilla actualizada', description: 'Los cambios se aplicarán a los próximos envíos.', variant: 'success' })
      },
      toggleTemplateActive: (id) => {
        setState((prev) => ({ ...prev, templates: prev.templates.map((t) => (t.id === id ? { ...t, active: !t.active, updatedAt: nowIso() } : t)) }))
        pushToast({ title: 'Estado de plantilla actualizado', variant: 'info' })
      },
      toggleAutomation: (id) => {
        const rule = state.automationRules.find((r) => r.id === id)
        setState((prev) => ({ ...prev, automationRules: prev.automationRules.map((r) => (r.id === id ? { ...r, active: !r.active } : r)) }))
        if (rule) pushToast({ title: rule.active ? 'Automatización pausada' : 'Automatización activada', description: rule.name, variant: 'info' })
      },
    }
  }, [state, toasts, pushToast, dismissToast])

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>
}

export function useClinic() {
  const ctx = useContext(ClinicContext)
  if (!ctx) throw new Error('useClinic debe usarse dentro de ClinicProvider')
  return ctx
}

export const getNextDays = (count: number) => Array.from({ length: count }, (_, i) => addDays(dateKey(), i))
