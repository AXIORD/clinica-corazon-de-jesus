import type {
  AccountMovement, AutomationRule, ChargeCategory, Discharge, InventoryMovement, NotificationLog, NursingTask, Sale,
} from '../types'
import { at, dateKey, offsetDate, parseDateKey } from '../lib/utils'
import { dailyRates, demoBeds } from './people'
import { demoAdmissions, getAdmissionDayOffset } from './clinical'

const movement = (
  id: string, patientId: string, admissionId: string, date: string, type: AccountMovement['type'],
  category: ChargeCategory, description: string, quantity: number, unitPrice: number,
  createdBy = 'Caja Central', source?: string,
): AccountMovement => ({
  id, patientId, admissionId, date, type, category, description, quantity, unitPrice,
  amount: Number((quantity * unitPrice).toFixed(2)), createdBy, source,
})

const extras: Record<string, [ChargeCategory, string, number, number][]> = {
  adm1: [
    ['Consulta', 'Interconsulta con Cardiología', 1, 120],
    ['Medicamento', 'Furosemida 40 mg EV', 8, 4.2],
    ['Laboratorio', 'Panel cardiorrenal y NT-proBNP', 1, 145],
    ['Imágenes', 'Ecocardiograma transtorácico', 1, 280],
  ],
  adm2: [
    ['Medicamento', 'Ceftriaxona 1 g EV', 3, 18.5],
    ['Laboratorio', 'Hemograma y proteína C reactiva', 1, 95],
    ['Imágenes', 'Radiografía de tórax (PA y lateral)', 1, 85],
  ],
  adm3: [
    ['Procedimiento', 'Atención de parto por cesárea', 1, 1250],
    ['Medicamento', 'Ketoprofeno 100 mg EV', 6, 9.5],
    ['Insumo', 'Kit de curación de herida operatoria', 1, 45],
  ],
  adm4: [
    ['Medicamento', 'Sales de rehidratación oral', 6, 4.5],
    ['Laboratorio', 'Hemograma y electrolitos', 1, 65],
  ],
  adm5: [
    ['Procedimiento', 'Drenaje biliar percutáneo', 1, 1450],
    ['Medicamento', 'Meropenem 1 g EV', 9, 62],
    ['Medicamento', 'Vancomicina 1 g EV', 6, 45],
    ['Insumo', 'Catéter venoso central', 1, 320],
    ['Laboratorio', 'Panel séptico y gases arteriales', 1, 420],
    ['Imágenes', 'Tomografía abdominal contrastada', 1, 480],
  ],
  adm6: [
    ['Procedimiento', 'Osteosíntesis de tibia derecha', 1, 3200],
    ['Insumo', 'Material de osteosíntesis', 1, 1850],
    ['Medicamento', 'Enoxaparina 40 mg SC', 5, 32],
    ['Laboratorio', 'Hemograma y coagulación', 1, 130],
    ['Imágenes', 'Radiografía de control de tibia', 1, 110],
  ],
  adm7: [
    ['Medicamento', 'Insulina glargina pluma', 1, 78],
    ['Insumo', 'Equipo de infusión y monitorización', 1, 60],
    ['Laboratorio', 'Gases venosos y electrolitos', 1, 210],
  ],
  adm8: [
    ['Imágenes', 'Tomografía cerebral simple', 1, 420],
    ['Procedimiento', 'Valoración neurológica seriada (NIHSS)', 1, 180],
    ['Medicamento', 'Clopidogrel y atorvastatina', 1, 95],
    ['Laboratorio', 'Perfil metabólico y coagulación', 1, 190],
  ],
  adm9: [
    ['Medicamento', 'Salbutamol nebulizado', 6, 12],
    ['Medicamento', 'Budesonida nebulizada', 4, 18],
    ['Insumo', 'Set de nebulización pediátrica', 1, 38],
    ['Laboratorio', 'Hemograma y PCR', 1, 85],
  ],
  adm10: [
    ['Medicamento', 'Prednisona 20 mg VO', 10, 1.8],
    ['Medicamento', 'Azitromicina 500 mg VO', 5, 8],
    ['Laboratorio', 'Hemograma y gasometría arterial', 1, 185],
    ['Imágenes', 'Radiografía de tórax', 1, 85],
  ],
  adm11: [
    ['Procedimiento', 'Atención de parto vaginal', 1, 950],
    ['Insumo', 'Kit de parto', 1, 120],
    ['Laboratorio', 'Hemograma y grupo sanguíneo', 1, 70],
  ],
  adm12: [
    ['Medicamento', 'Paracetamol 500 mg VO', 12, 0.6],
    ['Laboratorio', 'Hemograma seriado', 1, 140],
  ],
  adm13: [
    ['Procedimiento', 'Colecistectomía laparoscópica', 1, 2400],
    ['Insumo', 'Material laparoscópico', 1, 680],
    ['Medicamento', 'Analgesia y antibiótico profiláctico', 1, 65],
    ['Laboratorio', 'Hemograma y perfil hepático', 1, 130],
    ['Imágenes', 'Ecografía abdominal', 1, 140],
  ],
  adm14: [
    ['Procedimiento', 'Artroscopía de rodilla derecha', 1, 2100],
    ['Insumo', 'Material artroscópico', 1, 420],
    ['Medicamento', 'Analgesia postoperatoria', 1, 90],
    ['Laboratorio', 'Hemograma y coagulación', 1, 80],
  ],
}

const payments: Record<string, [number, number, string][]> = {
  adm1: [[-4, 500, 'Abono inicial · Tarjeta']],
  adm2: [[-2, 300, 'Abono inicial · Efectivo']],
  adm3: [[-1, 600, 'Abono inicial · Yape / Plin']],
  adm4: [[-2, 150, 'Abono inicial · Efectivo']],
  adm5: [[-3, 3500, 'Abono inicial · Transferencia']],
  adm6: [[-5, 4000, 'Abono inicial · Tarjeta']],
  adm7: [[-2, 450, 'Abono inicial · Yape / Plin']],
  adm8: [[-1, 1200, 'Abono inicial · Tarjeta']],
  adm9: [[-1, 250, 'Abono inicial · Efectivo']],
  adm10: [[-6, 400, 'Abono inicial · Efectivo']],
  adm11: [[0, 300, 'Abono inicial · Yape / Plin']],
  adm12: [[-2, 200, 'Abono inicial · Efectivo']],
  adm13: [[-18, 4495, 'Liquidación de cuenta · Tarjeta']],
  adm14: [[-10, 3230, 'Liquidación de cuenta · Transferencia']],
}

const buildAccountMovements = (): AccountMovement[] => {
  const result: AccountMovement[] = []
  let seq = 0
  for (const admission of demoAdmissions) {
    const bed = demoBeds.find((item) => item.id === admission.bedId)
    const area = bed?.area ?? 'Hospitalización'
    let days: number
    if (admission.dischargedAt) {
      const a = parseDateKey(dateKey(admission.admittedAt))
      const b = parseDateKey(dateKey(admission.dischargedAt))
      days = Math.max(1, Math.round((b.getTime() - a.getTime()) / 86400000))
    } else {
      days = getAdmissionDayOffset(admission.admittedAt) + 1
    }
    const rate = dailyRates[area]
    const dayOffset = admission.dischargedAt ? -(days) : 0
    result.push(movement(
      `cm${++seq}`, admission.patientId, admission.id, at(dayOffset, 10, 0), 'cargo', 'Habitación',
      `Habitación ${area} · ${bed?.code ?? 'Sin cama'} (${days} ${days === 1 ? 'día' : 'días'})`,
      days, rate, 'Facturación', undefined,
    ))
    let extraOffset = dayOffset
    ;(extras[admission.id] ?? []).forEach(([category, description, quantity, unitPrice], index) => {
      if (index % 2 === 0) extraOffset = Math.min(extraOffset + 1, admission.dischargedAt ? -1 : 0)
      result.push(movement(
        `cm${++seq}`, admission.patientId, admission.id, at(extraOffset, 11 + (index % 6), 15), 'cargo',
        category, description, quantity, unitPrice, 'Facturación',
      ))
    })
    ;(payments[admission.id] ?? []).forEach(([offset, amount, label]) => {
      result.push(movement(
        `cm${++seq}`, admission.patientId, admission.id, at(offset, 12, 30), 'pago', 'Otro', label, 1, amount, 'Caja Central', 'Caja',
      ))
    })
  }
  return result
}

export const demoAccountMovements: AccountMovement[] = buildAccountMovements()

export const demoNursingTasks: NursingTask[] = [
  { id: 'nt1', time: '07:00', title: 'Balance hídrico y control de diuresis', patientId: 'p5', category: 'Control', done: true },
  { id: 'nt2', time: '08:00', title: 'Curación de herida operatoria', patientId: 'p3', category: 'Procedimiento', done: true },
  { id: 'nt3', time: '09:00', title: 'Control de glucemia capilar', patientId: 'p7', category: 'Control', done: false },
  { id: 'nt4', time: '10:00', title: 'Cambio de posición y aseo en cama', patientId: 'p8', category: 'Cuidado', done: false },
  { id: 'nt5', time: '11:00', title: 'Educación en lactancia materna', patientId: 'p11', category: 'Educación', done: false },
  { id: 'nt6', time: '12:00', title: 'Aspiración de secreciones y control de SpO₂', patientId: 'p2', category: 'Cuidado', done: false },
  { id: 'nt7', time: '14:00', title: 'Preparar muestra para laboratorio', patientId: 'p10', category: 'Coordinación', done: false },
]

export const accountTotals = (movements: AccountMovement[], admissionId: string) => {
  const rows = movements.filter((m) => m.admissionId === admissionId)
  const charges = rows.filter((m) => m.type === 'cargo').reduce((sum, m) => sum + m.amount, 0)
  const discounts = rows.filter((m) => m.type === 'descuento').reduce((sum, m) => sum + m.amount, 0)
  const paid = rows.filter((m) => m.type === 'pago').reduce((sum, m) => sum + m.amount, 0)
  return { charges, discounts, paid, balance: Number((charges - discounts - paid).toFixed(2)), rows }
}

const totalFor = (admissionId: string) => accountTotals(demoAccountMovements, admissionId).charges

export const demoDischarges: Discharge[] = [
  {
    id: 'dsc1', patientId: 'p13', admissionId: 'adm13', date: at(-14, 11, 0), doctorId: 'd4',
    diagnosis: 'Postoperatorio de colecistectomía laparoscópica', cie10: 'K80.1',
    summary: 'Paciente de 63 años ingresada para colecistectomía laparoscópica programada por colelitiasis sintomática. Procedimiento realizado sin complicaciones, con evolución postoperatoria favorable, tolerancia oral adecuada y herida operatoria limpia. Se indica alta médica con control ambulatorio.',
    indications: [
      'Dieta hipolipídica durante 2 semanas; luego dieta normocalórica fraccionada.',
      'No realizar esfuerzos físicos mayores a 5 kg ni ejercicios abdominales por 21 días.',
      'Curación de herida operatoria cada 48 horas; mantener seca y limpia.',
      'Control por consultorio de Cirugía General en 7 días o antes si presenta fiebre, dolor intenso o secreción por la herida.',
    ],
    prescriptionId: 'rx5', responsible: 'Miguel Aguilar León', relationship: 'Hermano',
    accountClosed: true, totalAccount: totalFor('adm13'),
  },
  {
    id: 'dsc2', patientId: 'p16', admissionId: 'adm14', date: at(-9, 10, 10), doctorId: 'd6',
    diagnosis: 'Postoperatorio de artroscopía de rodilla derecha', cie10: 'M23.2',
    summary: 'Paciente de 38 años ingresado para artroscopía de rodilla derecha por lesión meniscal. Procedimiento artroscópico sin incidencias, con buena evolución dolorosa y movilidad progresiva. Se brindó educación en ejercicios de rehabilitación y signos de alarma.',
    indications: [
      'Reposo relativo con carga parcial según tolerancia por 48 horas.',
      'Frío local 20 minutos cada 4 horas durante los primeros 3 días.',
      'Iniciar terapia física ambulatoria a las 72 horas.',
      'Control por consultorio de Traumatología en 10 días; acudir a emergencia si presenta aumento de volumen o fiebre.',
    ],
    responsible: 'Rocío Chumpitaz Arce', relationship: 'Hermana',
    accountClosed: true, totalAccount: totalFor('adm14'),
  },
]

const inv = (
  id: string, medicationId: string, medicationName: string, date: string, type: InventoryMovement['type'],
  quantity: number, lot: string, reason: string, user: string, reference?: string,
): InventoryMovement => ({ id, medicationId, medicationName, date, type, quantity, lot, reason, reference, user })

export const demoInventoryMovements: InventoryMovement[] = [
  inv('im1', 'm1', 'Paracetamol 500 mg', at(-6, 9, 0), 'entrada', 200, 'PAR-2601', 'Compra a distribuidora MedFarma', 'QF. Renzo Aliaga', 'FAC-002184'),
  inv('im2', 'm4', 'Ceftriaxona 1 g', at(-5, 10, 0), 'entrada', 40, 'CEF-2603', 'Compra a distribuidora MedFarma', 'QF. Renzo Aliaga', 'FAC-002184'),
  inv('im3', 'm5', 'Meropenem 1 g', at(-4, 8, 30), 'salida', 6, 'MER-2602', 'Consumo hospitalización · UCI', 'Enf. Lucía Tapia', 'REC-0231'),
  inv('im4', 'm1', 'Paracetamol 500 mg', at(-4, 12, 5), 'dispensación', 60, 'PAR-2601', 'Dispensación de receta hospitalaria', 'QF. Renzo Aliaga', 'RX-00838'),
  inv('im5', 'm2', 'Furosemida 40 mg', at(-4, 12, 6), 'dispensación', 10, 'FUR-2602', 'Dispensación de receta hospitalaria', 'QF. Renzo Aliaga', 'RX-00838'),
  inv('im6', 'm17', 'Amoxicilina 500 mg', at(-3, 11, 0), 'salida', 120, 'AMO-2602', 'Dispensación de receta · stock agotado', 'QF. Renzo Aliaga', 'RX-00825'),
  inv('im7', 'm10', 'Atorvastatina 20 mg', at(-2, 9, 0), 'entrada', 100, 'ATO-2602', 'Compra a distribuidora MedFarma', 'QF. Renzo Aliaga', 'FAC-002201'),
  inv('im8', 'm15', 'Guantes de nitrilo M', at(-2, 14, 0), 'salida', 8, 'GUA-2601', 'Consumo almacén central', 'Enf. Carlos Muñoz', 'REQ-0117'),
  inv('im9', 'm6', 'Insulina glargina 100 UI/mL', at(-1, 8, 20), 'salida', 2, 'INS-2601', 'Consumo hospitalización · Medicina', 'Enf. Lucía Tapia', 'REC-0236'),
  inv('im10', 'm18', 'Ibuprofeno 400 mg', at(-1, 11, 5), 'venta', 10, 'IBU-2601', 'Venta directa en farmacia', 'QF. Renzo Aliaga', 'V-000479'),
  inv('im11', 'm9', 'Omeprazol 20 mg', at(-1, 16, 40), 'venta', 6, 'OME-2601', 'Venta directa en farmacia', 'QF. Renzo Aliaga', 'V-000478'),
  inv('im12', 'm7', 'Salbutamol inhalador 100 mcg', at(0, 8, 40), 'venta', 1, 'SAL-2601', 'Venta directa en farmacia', 'QF. Renzo Aliaga', 'V-000481'),
  inv('im13', 'm9', 'Omeprazol 20 mg', at(0, 9, 12), 'venta', 10, 'OME-2601', 'Venta directa en farmacia', 'QF. Renzo Aliaga', 'V-000482'),
  inv('im14', 'm1', 'Paracetamol 500 mg', at(0, 9, 12), 'venta', 12, 'PAR-2601', 'Venta directa en farmacia', 'QF. Renzo Aliaga', 'V-000482'),
  inv('im15', 'm4', 'Ceftriaxona 1 g', at(0, 10, 5), 'ajuste', 1, 'CEF-2603', 'Merma por frasco roto en almacén', 'QF. Renzo Aliaga', 'AJU-0042'),
]

export const demoSales: Sale[] = [
  {
    id: 'sale1', code: 'V-000482', date: at(0, 9, 12), customerName: 'María Elena Soto',
    items: [
      { medicationId: 'm1', name: 'Paracetamol 500 mg', quantity: 12, price: 0.6 },
      { medicationId: 'm9', name: 'Omeprazol 20 mg', quantity: 10, price: 1.5 },
    ],
    total: 22.2, paymentMethod: 'Efectivo', pharmacist: 'QF. Renzo Aliaga',
  },
  {
    id: 'sale2', code: 'V-000481', date: at(0, 8, 40), customerName: 'José Antonio Ramos',
    items: [{ medicationId: 'm7', name: 'Salbutamol inhalador 100 mcg', quantity: 1, price: 28 }],
    total: 28, paymentMethod: 'Tarjeta', pharmacist: 'QF. Renzo Aliaga',
  },
  {
    id: 'sale3', code: 'V-000480', date: at(-1, 17, 25), patientId: 'p20', customerName: 'Rosa María Delgado Paredes',
    items: [
      { medicationId: 'm18', name: 'Ibuprofeno 400 mg', quantity: 10, price: 0.8 },
      { medicationId: 'm1', name: 'Paracetamol 500 mg', quantity: 10, price: 0.6 },
    ],
    total: 14, paymentMethod: 'Yape / Plin', pharmacist: 'QF. Renzo Aliaga',
  },
  {
    id: 'sale4', code: 'V-000479', date: at(-1, 11, 5), customerName: 'Luis Fernando Prada',
    items: [{ medicationId: 'm16', name: 'Jeringa 5 mL', quantity: 1, price: 29 }],
    total: 29, paymentMethod: 'Efectivo', pharmacist: 'QF. Renzo Aliaga',
  },
]

export const demoNotificationLogs: NotificationLog[] = [
  { id: 'nl1', patientId: 'p14', appointmentId: 'ap1', recipientName: 'Carlos Eduardo Mejía Rivas', recipientEmail: 'carlos.mejia@correo.com', type: 'Recordatorio', subject: 'Le recordamos su cita del ' + offsetDate(0) + ' — Clínica Corazón de Jesús', templateId: 'tpl-reminder', status: 'abierto', sentAt: at(-1, 8, 0) },
  { id: 'nl2', patientId: 'p15', appointmentId: 'ap2', recipientName: 'Valeria Nicole Sánchez Ponce', recipientEmail: 'valeria.sanchez@correo.com', type: 'Recordatorio', subject: 'Le recordamos su cita del ' + offsetDate(0) + ' — Clínica Corazón de Jesús', templateId: 'tpl-reminder', status: 'abierto', sentAt: at(-1, 8, 30) },
  { id: 'nl3', patientId: 'p16', appointmentId: 'ap3', recipientName: 'Luis Miguel Chumpitaz Arce', recipientEmail: 'luis.chumpitaz@correo.com', type: 'Recordatorio', subject: 'Le recordamos su cita del ' + offsetDate(0) + ' — Clínica Corazón de Jesús', templateId: 'tpl-reminder', status: 'entregado', sentAt: at(-1, 9, 0) },
  { id: 'nl4', patientId: 'p13', appointmentId: 'ap4', recipientName: 'Teresa de Jesús Aguilar León', recipientEmail: 'teresa.aguilar@correo.com', type: 'Confirmación', subject: 'Cita confirmada · Cirugía General — Clínica Corazón de Jesús', templateId: 'tpl-confirm', status: 'entregado', sentAt: at(-2, 9, 2) },
  { id: 'nl5', patientId: 'p17', appointmentId: 'ap5', recipientName: 'Micaela Antonella Prado Soto', recipientEmail: 'micaela.prado@correo.com', type: 'Confirmación', subject: 'Cita confirmada · Nutrición — Clínica Corazón de Jesús', templateId: 'tpl-confirm', status: 'abierto', sentAt: at(-2, 9, 4) },
  { id: 'nl6', patientId: 'p18', appointmentId: 'ap6', recipientName: 'Víctor Raúl Castillo Núñez', recipientEmail: 'victor.castillo@correo.com', type: 'Recordatorio', subject: 'Le recordamos su cita del ' + offsetDate(0) + ' — Clínica Corazón de Jesús', templateId: 'tpl-reminder', status: 'entregado', sentAt: at(-1, 10, 30) },
  { id: 'nl7', patientId: 'p19', appointmentId: 'ap7', recipientName: 'Daniela Alexandra Vega Morales', recipientEmail: 'daniela.vega@correo.com', type: 'Confirmación', subject: 'Cita confirmada · Medicina General — Clínica Corazón de Jesús', templateId: 'tpl-confirm', status: 'entregado', sentAt: at(-2, 10, 0) },
  { id: 'nl8', patientId: 'p20', appointmentId: 'ap8', recipientName: 'Rosa María Delgado Paredes', recipientEmail: 'rosa.delgado@correo.com', type: 'Confirmación', subject: 'Cita confirmada · Oftalmología — Clínica Corazón de Jesús', templateId: 'tpl-confirm', status: 'programado', sentAt: at(0, 14, 0) },
  { id: 'nl9', patientId: 'p14', appointmentId: 'ap9', recipientName: 'Carlos Eduardo Mejía Rivas', recipientEmail: 'carlos.mejia@correo.com', type: 'Cancelación', subject: 'Cancelación de cita · Medicina General', templateId: 'tpl-cancel', status: 'abierto', sentAt: at(-1, 16, 20) },
  { id: 'nl10', patientId: 'p20', appointmentId: 'ap16', recipientName: 'Rosa María Delgado Paredes', recipientEmail: 'rosa.delgado@correo.com', type: 'Recordatorio', subject: 'Le recordamos su cita del ' + offsetDate(-1) + ' — Clínica Corazón de Jesús', templateId: 'tpl-reminder', status: 'fallido', sentAt: at(-2, 12, 0) },
  { id: 'nl11', patientId: 'p21', appointmentId: 'ap18', recipientName: 'Thiago Alonso Reyes Campos', recipientEmail: 'familia.reyes@correo.com', type: 'Cancelación', subject: 'Cancelación de cita · Pediatría', templateId: 'tpl-cancel', status: 'entregado', sentAt: at(-2, 17, 5) },
  { id: 'nl12', patientId: 'p13', recipientName: 'Teresa de Jesús Aguilar León', recipientEmail: 'teresa.aguilar@correo.com', type: 'Resultado listo', subject: 'Sus resultados de laboratorio ya están disponibles', templateId: 'tpl-results', status: 'entregado', sentAt: at(-14, 12, 5) },
  { id: 'nl13', patientId: 'p14', recipientName: 'Carlos Eduardo Mejía Rivas', recipientEmail: 'carlos.mejia@correo.com', type: 'Resultado listo', subject: 'Sus resultados de laboratorio ya están disponibles', templateId: 'tpl-results', status: 'abierto', sentAt: at(-1, 16, 25) },
  { id: 'nl14', patientId: 'p21', appointmentId: 'ap32', recipientName: 'Thiago Alonso Reyes Campos', recipientEmail: 'familia.reyes@correo.com', type: 'Reprogramación', subject: 'Su cita fue reprogramada para el ' + offsetDate(4), templateId: 'tpl-reprog', status: 'entregado', sentAt: at(0, 10, 15) },
]

export const demoAutomationRules: AutomationRule[] = [
  { id: 'ar1', name: 'Confirmación inmediata de cita', description: 'Envía la confirmación en cuanto recepción registra una cita nueva.', trigger: 'Al crear una cita', timing: 'Inmediato', active: true, templateId: 'tpl-confirm', sentCount: 128 },
  { id: 'ar2', name: 'Recordatorio 24 horas antes', description: 'Recuerda al paciente su cita un día antes de la atención programada.', trigger: 'Cita programada o confirmada', timing: '24 horas antes', active: true, templateId: 'tpl-reminder', sentCount: 96 },
  { id: 'ar3', name: 'Aviso de reprogramación', description: 'Notifica al paciente cuando recepción cambia la fecha u hora de su cita.', trigger: 'Cita reprogramada', timing: 'Inmediato', active: true, templateId: 'tpl-reprog', sentCount: 18 },
  { id: 'ar4', name: 'Aviso de cancelación', description: 'Informa la cancelación y comparte los canales para agendar una nueva cita.', trigger: 'Cita cancelada', timing: 'Inmediato', active: true, templateId: 'tpl-cancel', sentCount: 11 },
  { id: 'ar5', name: 'Resultados de laboratorio listos', description: 'Avisa al paciente cuando un resultado es validado y publicado en su historia.', trigger: 'Resultado publicado', timing: 'Inmediato', active: true, templateId: 'tpl-results', sentCount: 34 },
  { id: 'ar6', name: 'Seguimiento post-consulta', description: 'Envía recomendaciones de cuidado y una encuesta breve después de la atención.', trigger: 'Cita atendida', timing: '24 horas después', active: false, templateId: 'tpl-reminder', sentCount: 42 },
]
