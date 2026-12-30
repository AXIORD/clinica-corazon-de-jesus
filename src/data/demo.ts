import type { ClinicState } from '../types'
import { demoBeds, demoDoctors, demoMedications, demoPatients, demoTemplates } from './people'
import {
  demoAdmissions, demoAppointments, demoEvolutions, demoIndications, demoLabOrders, demoMedAdministrations,
  demoNursingNotes, demoPrescriptions, demoVitals,
} from './clinical'
import {
  demoAccountMovements, demoAutomationRules, demoDischarges, demoInventoryMovements, demoNotificationLogs, demoNursingTasks, demoSales,
} from './operations'

export const createDemoState = (): ClinicState =>
  structuredClone({
    patients: demoPatients,
    doctors: demoDoctors,
    beds: demoBeds,
    admissions: demoAdmissions,
    evolutions: demoEvolutions,
    indications: demoIndications,
    vitals: demoVitals,
    medAdministrations: demoMedAdministrations,
    nursingNotes: demoNursingNotes,
    nursingTasks: demoNursingTasks,
    accountMovements: demoAccountMovements,
    prescriptions: demoPrescriptions,
    discharges: demoDischarges,
    medications: demoMedications,
    inventoryMovements: demoInventoryMovements,
    sales: demoSales,
    labOrders: demoLabOrders,
    appointments: demoAppointments,
    templates: demoTemplates,
    notificationLogs: demoNotificationLogs,
    automationRules: demoAutomationRules,
  })
