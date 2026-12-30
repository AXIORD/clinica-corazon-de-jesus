import { addDays, dateKey } from '../../lib/utils'
import { demoPatients } from '../../data/people'
import type {
  Affiliation, AuditEvent, CashMovement, CashSession, CoveragePlan, EmergencyCase, EmergencyNote, EmergencyStatus,
  Insurer, Receipt, SessionUser, TriageLevel, TriageLevelInfo,
} from '../contracts'

export interface ServiceData {
  emergencyCases: EmergencyCase[]
  cashSessions: CashSession[]
  cashMovements: CashMovement[]
  receipts: Receipt[]
  insurers: Insurer[]
  plans: CoveragePlan[]
  affiliations: Affiliation[]
  auditEvents: AuditEvent[]
}

export const DEMO_USER: SessionUser = {
  id: 'u-1',
  name: 'Dra. Valeria Quispe',
  role: 'Directora médica',
  documentId: 'CMP 42871',
}

export const TRIAGE_LEVELS: TriageLevelInfo[] = [
  { level: 1, name: 'Rojo', targetMinutes: 0, summary: 'Atención inmediata', criteria: 'Riesgo vital inminente: paro cardiorrespiratorio, shock, insuficiencia respiratoria grave o trauma severo.' },
  { level: 2, name: 'Naranja', targetMinutes: 10, summary: 'Emergencia', criteria: 'Riesgo alto que requiere valoración inmediata: dolor torácico, disnea marcada o déficit neurológico agudo.' },
  { level: 3, name: 'Amarillo', targetMinutes: 30, summary: 'Urgencia', criteria: 'Condición potencialmente seria que exige evaluación pronta y vigilancia clínica.' },
  { level: 4, name: 'Verde', targetMinutes: 60, summary: 'Menor urgencia', criteria: 'Cuadro leve o localizado, estable, que puede esperar evaluación médica.' },
  { level: 5, name: 'Azul', targetMinutes: 120, summary: 'No urgente', criteria: 'Síntomas crónicos sin complicación o trámites administrativos de salud.' },
]

const patientName = (id: string) => demoPatients.find((p) => p.id === id)?.name ?? 'Paciente'

/* -------------------------------------------------------------------------- */
/*                         Marcas de tiempo relativas a hoy                   */
/* -------------------------------------------------------------------------- */

const buildClock = () => {
  const now = new Date()
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 45).getTime()
  const nowMs = Math.max(now.getTime(), dayStart + 60_000)

  /** Instante de hoy a una hora fija; si aún no ocurre, se limita a hace 30 min como máximo. */
  const atTime = (hour: number, minute: number) => {
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0).getTime()
    const fallback = Math.max(dayStart, nowMs - 30 * 60_000)
    return Math.min(target, fallback)
  }

  /** Instante de hoy `minutes` minutos antes de ahora, sin salir del día actual. */
  const minutesAgo = (minutes: number) => Math.max(dayStart, nowMs - minutes * 60_000)
  const clamp = (ms: number) => Math.min(nowMs, Math.max(dayStart, ms))
  const iso = (ms: number) => new Date(clamp(ms)).toISOString()

  return { nowMs, dayStart, atTime, minutesAgo, clamp, iso }
}

/* -------------------------------------------------------------------------- */
/*                              Semilla: emergencia                           */
/* -------------------------------------------------------------------------- */

interface SeedCase {
  id: string
  patientId: string
  minutes: number
  level: TriageLevel
  status: EmergencyStatus
  reason: string
  room?: string
  doctorId?: string
  vitals: EmergencyCase['vitals']
  notes: { kind: EmergencyNote['kind']; text: string; offsetMin?: number }[]
  startedOffset?: number
  observationOffset?: number
  closedOffset?: number
  admissionId?: string
}

const seedCaseDefinitions: SeedCase[] = [
  {
    id: 'em-01', patientId: 'p13', minutes: 18, level: 1, status: 'en_atencion',
    reason: 'Hematemesis de 2 episodios y palidez marcada', room: 'Box 1 · Reanimación', doctorId: 'd4',
    vitals: { pa: '86/54', fc: 122, fr: 26, temp: 36.4, spo2: 93, pain: 6, glucose: 118 },
    startedOffset: 16,
    notes: [
      { kind: 'Apertura', text: 'Ingresa por emergencia con hematemesis, piel pálida y llenado capilar > 3 s. Se activa protocolo de shock.' },
      { kind: 'Evolución', text: 'Vía venosa periférica doble, cristaloides en carga y solicitud de hemograma, coagulación y grupo sanguíneo. Monitorización continua.', offsetMin: 12 },
      { kind: 'Indicación', text: 'Omeprazol 40 mg EV en bolo, luego infusión. Reserva de paquetes globulares según Hb.', offsetMin: 10 },
    ],
  },
  {
    id: 'em-02', patientId: 'p18', minutes: 31, level: 2, status: 'en_atencion',
    reason: 'Dolor torácico opresivo de 40 minutos de evolución', room: 'Box 2 · Emergencia', doctorId: 'd1',
    vitals: { pa: '148/92', fc: 98, fr: 22, temp: 36.8, spo2: 95, pain: 7, glucose: 132 },
    startedOffset: 27,
    notes: [
      { kind: 'Apertura', text: 'Dolor retroesternal opresivo irradiado a brazo izquierdo. Antecedente de hipertensión arterial.' },
      { kind: 'Evolución', text: 'ECG inicial sin supradesnivel del ST. Se toma troponina I y se inicia monitorización cardíaca.', offsetMin: 24 },
      { kind: 'Indicación', text: 'AAS 300 mg VO masticado, clopidogrel 300 mg VO, atorvastatina 80 mg VO. Control de troponina en 3 h.', offsetMin: 20 },
    ],
  },
  {
    id: 'em-03', patientId: 'p21', minutes: 74, level: 2, status: 'observacion',
    reason: 'Dificultad respiratoria y sibilancias de 6 horas', room: 'Observación pediátrica', doctorId: 'd3',
    vitals: { pa: '100/64', fc: 128, fr: 34, temp: 37.2, spo2: 91, pain: 1 },
    startedOffset: 66, observationOffset: 38,
    notes: [
      { kind: 'Apertura', text: 'Madre refiere tos seca y sibilancias progresivas. Antecedente de cuadros virales frecuentes.' },
      { kind: 'Evolución', text: 'Se administran 3 nebulizaciones con salbutamol + bromuro de ipratropio. SpO2 asciende a 95% con aire ambiente.', offsetMin: 47 },
      { kind: 'Indicación', text: 'Observación por 2 horas, budesonida nebulizada c/8 h y reevaluación clínica.', offsetMin: 36 },
    ],
  },
  {
    id: 'em-04', patientId: 'p20', minutes: 102, level: 3, status: 'observacion',
    reason: 'Cefalea intensa con vómitos y fotofobia', room: 'Observación adultos', doctorId: 'd2',
    vitals: { pa: '142/88', fc: 88, fr: 18, temp: 36.9, spo2: 97, pain: 8, glucose: 104 },
    startedOffset: 91, observationOffset: 62,
    notes: [
      { kind: 'Apertura', text: 'Paciente con migraña conocida; refiere cefalea holocraneana intensa de 5 horas que no cede a analgésico oral.' },
      { kind: 'Evolución', text: 'Examen neurológico sin signos focales. Se administra ketoprofeno EV y metoclopramida con mejoría parcial del dolor.', offsetMin: 74 },
      { kind: 'Evolución', text: 'Dolor 8/10 → 3/10. Tolerando vía oral. Se mantiene en observación para completar hidratación EV.', offsetMin: 28 },
    ],
  },
  {
    id: 'em-05', patientId: 'p15', minutes: 22, level: 3, status: 'en_espera',
    reason: 'Gestante de 28 semanas con cefalea y edema de manos', doctorId: 'd5',
    vitals: { pa: '146/94', fc: 92, fr: 19, temp: 36.7, spo2: 98, pain: 4 },
    notes: [
      { kind: 'Apertura', text: 'Gestante de 28 semanas, control prenatal en la clínica. Refiere cefalea frontal y edema de manos desde ayer.' },
      { kind: 'Evolución', text: 'Se prioriza evaluación por Ginecología y Obstetricia. Solicitud de proteinuria y perfil preeclámptico.', offsetMin: 14 },
    ],
  },
  {
    id: 'em-06', patientId: 'p11', minutes: 206, level: 3, status: 'hospitalizado',
    reason: 'Trabajo de parto activo en gestante a término', room: 'Sala de partos', doctorId: 'd5', admissionId: 'adm11',
    vitals: { pa: '118/74', fc: 84, fr: 18, temp: 36.8, spo2: 99, pain: 5 },
    startedOffset: 198, observationOffset: 176, closedOffset: 160,
    notes: [
      { kind: 'Apertura', text: 'Ingresa acompañada de su padre con contracciones uterinas regulares cada 4 minutos.' },
      { kind: 'Evolución', text: 'Tacto vaginal: dilatación 6 cm, borramiento 80%. Frecuencia cardíaca fetal 142 lpm. Se traslada a sala de partos.', offsetMin: 188 },
      { kind: 'Cierre', text: 'Parto vaginal eutócico. Puerperio inmediato estable; pasa a hospitalización en Maternidad MAT-02 con cuenta abierta.', offsetMin: 164 },
    ],
  },
  {
    id: 'em-07', patientId: 'p14', minutes: 46, level: 4, status: 'en_espera',
    reason: 'Lumbalgia mecánica tras esfuerzo físico', vitals: { pa: '128/80', fc: 78, fr: 16, temp: 36.5, spo2: 98, pain: 5 },
    notes: [{ kind: 'Apertura', text: 'Dolor lumbar izquierdo desencadenado tras levantar peso. Sin déficit motor ni alteración de esfínteres.' }],
  },
  {
    id: 'em-08', patientId: 'p19', minutes: 58, level: 4, status: 'en_espera',
    reason: 'Náuseas y dolor abdominal leve de 1 día', vitals: { pa: '110/70', fc: 82, fr: 16, temp: 37.4, spo2: 99, pain: 3 },
    notes: [{ kind: 'Apertura', text: 'Abdomen blando, doloroso a la palpación superficial en epigastrio. Buena tolerancia oral.' }],
  },
  {
    id: 'em-09', patientId: 'p17', minutes: 96, level: 5, status: 'en_espera',
    reason: 'Malestar general leve y solicitud de certificado médico', vitals: { pa: '112/72', fc: 72, fr: 15, temp: 37.0, spo2: 99, pain: 1 },
    notes: [{ kind: 'Apertura', text: 'Cuadro de rinorrea y odinofagia de 2 días. Solicita evaluación y certificado para su centro laboral.' }],
  },
  {
    id: 'em-10', patientId: 'p16', minutes: 172, level: 4, status: 'alta',
    reason: 'Control de herida quirúrgica y retiro de puntos', doctorId: 'd6',
    vitals: { pa: '124/78', fc: 74, fr: 16, temp: 36.6, spo2: 98, pain: 2 },
    startedOffset: 164, closedOffset: 128,
    notes: [
      { kind: 'Apertura', text: 'Acude para control post artroscopía de rodilla derecha. Herida operatoria sin signos de infección.' },
      { kind: 'Procedimiento', text: 'Curación plana y retiro de puntos. Se indica continuar con ejercicios de rehabilitación.', offsetMin: 148 },
      { kind: 'Cierre', text: 'Alta de emergencia con indicaciones y control por consultorio externo en 7 días.', offsetMin: 130 },
    ],
  },
]

const buildEmergencyCases = (clock: ReturnType<typeof buildClock>): EmergencyCase[] =>
  seedCaseDefinitions.map((item, index) => {
    const arrivedMs = clock.minutesAgo(item.minutes)
    const arrivedAt = clock.iso(arrivedMs)
    const notes: EmergencyNote[] = item.notes.map((note, noteIndex) => {
      const offset = note.offsetMin !== undefined ? arrivedMs + note.offsetMin * 60_000 : arrivedMs + 2 * 60_000
      return {
        id: `${item.id}-n${noteIndex + 1}`,
        date: clock.iso(Math.min(offset, clock.nowMs - 60_000)),
        author: DEMO_USER.name,
        kind: note.kind,
        text: note.text,
      }
    })
    const startedAt = item.startedOffset !== undefined ? clock.iso(arrivedMs + item.startedOffset * 60_000) : undefined
    const observationAt = item.observationOffset !== undefined ? clock.iso(arrivedMs + item.observationOffset * 60_000) : undefined
    const closedAt = item.closedOffset !== undefined ? clock.iso(arrivedMs + item.closedOffset * 60_000) : undefined
    return {
      id: item.id,
      code: `EM-${String(101 + index).padStart(4, '0')}`,
      patientId: item.patientId,
      arrivedAt,
      reason: item.reason,
      triageLevel: item.level,
      status: item.status,
      vitals: item.vitals,
      room: item.room,
      doctorId: item.doctorId,
      notes,
      createdAt: arrivedAt,
      updatedAt: notes[notes.length - 1]?.date ?? arrivedAt,
      startedAt,
      observationAt,
      closedAt,
      hospitalizationAdmissionId: item.admissionId,
    }
  }).sort((a, b) => new Date(b.arrivedAt).getTime() - new Date(a.arrivedAt).getTime())

/* -------------------------------------------------------------------------- */
/*                          Semilla: caja y comprobantes                      */
/* -------------------------------------------------------------------------- */

const buildCashData = (clock: ReturnType<typeof buildClock>) => {
  const openedMs = Math.max(clock.dayStart, Math.min(clock.atTime(7, 45), clock.nowMs - 45 * 60_000))
  const span = Math.max(clock.nowMs - openedMs, 60_000)
  const at = (fraction: number) => clock.iso(openedMs + span * fraction)
  const sessionId = `cs-${dateKey()}`

  const session: CashSession = {
    id: sessionId,
    code: `CJ-${dateKey().replaceAll('-', '')}-01`,
    openedAt: new Date(openedMs).toISOString(),
    openedBy: DEMO_USER.name,
    openingAmount: 150,
    status: 'abierta',
  }

  const movements: CashMovement[] = [
    { id: 'cm-01', sessionId, date: at(0.08), type: 'ingreso', category: 'Aporte de cambio', description: 'Aporte de sencillo para inicio de turno', amount: 100, method: 'Efectivo', createdBy: DEMO_USER.name },
    { id: 'cm-02', sessionId, date: at(0.22), type: 'egreso', category: 'Movilidad', description: 'Movilidad y mensajería bancaria', amount: 18, method: 'Efectivo', reference: 'REC-0142', createdBy: DEMO_USER.name },
    { id: 'cm-03', sessionId, date: at(0.41), type: 'ingreso', category: 'Devolución de caja chica', description: 'Reembolso de saldo de caja chica de farmacia', amount: 40, method: 'Efectivo', createdBy: DEMO_USER.name },
    { id: 'cm-04', sessionId, date: at(0.58), type: 'egreso', category: 'Insumos', description: 'Compra de insumos de oficina y tóner', amount: 35.5, method: 'Efectivo', reference: 'FAC-00871', createdBy: DEMO_USER.name },
    { id: 'cm-05', sessionId, date: at(0.72), type: 'egreso', category: 'Proveedores', description: 'Pago a proveedor de gases medicinales', amount: 280, method: 'Transferencia', reference: 'OP-773201', createdBy: DEMO_USER.name },
  ]

  const receiptBase = (
    id: string, fraction: number, patientId: string, receiptType: Receipt['receiptType'], series: string, number: string,
    concept: string, amount: number, method: Receipt['method'], status: Receipt['status'], extra: Partial<Receipt> = {},
  ): Receipt => {
    const date = at(fraction)
    return {
      id, sessionId, date, paidAt: status === 'pagado' ? date : undefined, patientId, receiptType, series, number, code: `${series}-${number}`,
      concept, amount, method, status, createdBy: DEMO_USER.name, ...extra,
    }
  }

  const receipts: Receipt[] = [
    receiptBase('rc-01', 0.15, 'p14', 'boleta', 'B001', '00000418', 'Consulta de emergencia · Medicina General', 90, 'Efectivo', 'pagado'),
    receiptBase('rc-02', 0.2, 'p19', 'boleta', 'B001', '00000419', 'Consulta de emergencia · Medicina General', 90, 'Yape / Plin', 'pagado', { notes: 'OP-902144' }),
    receiptBase('rc-03', 0.31, 'p20', 'boleta', 'B001', '00000420', 'Medicación EV y terapia de hidratación', 165, 'Efectivo', 'pagado'),
    receiptBase('rc-04', 0.37, 'p21', 'boleta', 'B001', '00000421', 'Nebulizaciones pediátricas (3 sesiones)', 110, 'Tarjeta', 'pagado', { notes: 'Voucher 004812' }),
    receiptBase('rc-05', 0.44, 'p15', 'boleta', 'B001', '00000422', 'Ecografía obstétrica de control', 140, 'Transferencia', 'pagado', { notes: 'OP-551903' }),
    receiptBase('rc-06', 0.5, 'p13', 'factura', 'F001', '00000131', 'Atención de emergencia nivel I · estabilización inicial', 320, 'Efectivo', 'pagado', { notes: 'Factura a nombre de familiar directo' }),
    receiptBase('rc-07', 0.56, 'p18', 'boleta', 'B001', '00000423', 'Electrocardiograma y troponina I', 185, 'Yape / Plin', 'pagado', { notes: 'OP-902187' }),
    receiptBase('rc-08', 0.63, 'p17', 'boleta', 'B001', '00000424', 'Consulta de emergencia y certificado médico', 60, 'Efectivo', 'pagado'),
    receiptBase('rc-09', 0.69, 'p11', 'factura', 'F001', '00000132', 'Atención de parto vaginal · cobertura SIS en trámite', 950, 'Transferencia', 'pendiente', { notes: 'Pendiente de reembolso SIS' }),
    receiptBase('rc-10', 0.76, 'p16', 'boleta', 'B001', '00000425', 'Retiro de puntos y curación de herida', 45, 'Efectivo', 'pagado'),
    receiptBase('rc-11', 0.82, 'p1', 'boleta', 'B001', '00000426', 'Furosemida 40 mg EV (8 ampollas)', 33.6, 'Efectivo', 'pagado', { admissionId: 'adm1' }),
    receiptBase('rc-12', 0.87, 'p8', 'boleta', 'B001', '00000427', 'Tomografía cerebral de control', 420, 'Tarjeta', 'anulado', { voidedAt: at(0.9), voidReason: 'Comprobante duplicado; se emitió la factura F001-00000133.' }),
  ]

  return { session, movements, receipts }
}

/* -------------------------------------------------------------------------- */
/*                           Semilla: coberturas y seguros                    */
/* -------------------------------------------------------------------------- */

const buildInsuranceData = () => {
  const today = dateKey()
  const insurers: Insurer[] = [
    { id: 'ins-sis', name: 'Seguro Integral de Salud', shortName: 'SIS', kind: 'público', code: 'SIS', contact: 'Central 0800-10-100', active: true },
    { id: 'ins-essalud', name: 'EsSalud · Seguro Social de Salud', shortName: 'EsSalud', kind: 'seguro', code: 'ESSALUD', contact: 'Central 411-8000', active: true },
    { id: 'ins-particular', name: 'Atención particular', shortName: 'Particular', kind: 'particular', code: 'PART', contact: 'Caja central · (01) 581-3115', active: true },
    { id: 'ins-eps', name: 'EPS Pacífico Salud', shortName: 'EPS Pacífico', kind: 'seguro', code: 'EPS-PAC', contact: 'Central 513-5000', active: true },
    { id: 'ins-unca', name: 'Convenio Docente UNCA', shortName: 'Convenio UNCA', kind: 'convenio', code: 'CONV-UNCA', contact: 'Bienestar universitario · anexo 204', active: true },
  ]

  const plans: CoveragePlan[] = [
    {
      id: 'plan-sis-gratuito', insurerId: 'ins-sis', name: 'SIS Gratuito', code: 'SIS-GRAT', coveragePercent: 100, copayMode: 'ninguno', copayValue: 0,
      consultationCoverage: 100, emergencyCoverage: 100, hospitalizationCoverage: 100, waitingPeriodDays: 0, maxAnnualAmount: 0,
      description: 'Cobertura integral al 100% en servicios incluidos del plan, sin copago para el asegurado.', active: true,
    },
    {
      id: 'plan-sis-emprendedor', insurerId: 'ins-sis', name: 'SIS Emprendedor', code: 'SIS-EMPR', coveragePercent: 70, copayMode: 'monto_fijo', copayValue: 15,
      consultationCoverage: 70, emergencyCoverage: 100, hospitalizationCoverage: 80, waitingPeriodDays: 30, maxAnnualAmount: 12000,
      description: 'Cobertura del 70% en consulta externa con copago fijo de S/ 15; emergencia cubierta al 100%.', active: true,
    },
    {
      id: 'plan-essalud-regular', insurerId: 'ins-essalud', name: 'Asegurado Regular', code: 'ESS-REG', coveragePercent: 90, copayMode: 'monto_fijo', copayValue: 10,
      consultationCoverage: 90, emergencyCoverage: 100, hospitalizationCoverage: 95, waitingPeriodDays: 0, maxAnnualAmount: 0,
      description: 'Cobertura vigente para asegurados regulares con copago fijo en consulta externa.', active: true,
    },
    {
      id: 'plan-essalud-vida', insurerId: 'ins-essalud', name: 'EsSalud Vida', code: 'ESS-VIDA', coveragePercent: 95, copayMode: 'ninguno', copayValue: 0,
      consultationCoverage: 95, emergencyCoverage: 100, hospitalizationCoverage: 100, waitingPeriodDays: 15, maxAnnualAmount: 25000,
      description: 'Plan complementario sin copago en atenciones cubiertas; tope anual de S/ 25,000.', active: true,
    },
    {
      id: 'plan-particular-general', insurerId: 'ins-particular', name: 'Tarifa General', code: 'PART-GRAL', coveragePercent: 0, copayMode: 'ninguno', copayValue: 0,
      consultationCoverage: 0, emergencyCoverage: 0, hospitalizationCoverage: 0, waitingPeriodDays: 0, maxAnnualAmount: 0,
      description: 'Atención particular con pago directo según tarifario institucional vigente.', active: true,
    },
    {
      id: 'plan-particular-familiar', insurerId: 'ins-particular', name: 'Plan Familiar', code: 'PART-FAM', coveragePercent: 15, copayMode: 'ninguno', copayValue: 0,
      consultationCoverage: 20, emergencyCoverage: 15, hospitalizationCoverage: 10, waitingPeriodDays: 0, maxAnnualAmount: 0,
      description: 'Beneficio de hasta 20% en consultas y 10% en hospitalización para grupos familiares inscritos.', active: true,
    },
    {
      id: 'plan-eps-total', insurerId: 'ins-eps', name: 'EPS Salud Total', code: 'EPS-TOTAL', coveragePercent: 90, copayMode: 'monto_fijo', copayValue: 15,
      consultationCoverage: 85, emergencyCoverage: 90, hospitalizationCoverage: 95, waitingPeriodDays: 20, maxAnnualAmount: 30000,
      description: 'Cobertura ambulatoria y hospitalaria con copago fijo por consulta y tope anual.', active: true,
    },
    {
      id: 'plan-convenio-unca', insurerId: 'ins-unca', name: 'Convenio Docente UNCA', code: 'UNCA-DOC', coveragePercent: 75, copayMode: 'monto_fijo', copayValue: 20,
      consultationCoverage: 75, emergencyCoverage: 80, hospitalizationCoverage: 85, waitingPeriodDays: 0, maxAnnualAmount: 15000,
      description: 'Cobertura para personal docente y administrativo de la UNCA con copago fijo de S/ 20.', active: true,
    },
  ]

  const planByPatient = (patient: (typeof demoPatients)[number]): { insurerId: string; planId: string; prefix: string } => {
    if (patient.id === 'p14' || patient.id === 'p19') return { insurerId: 'ins-unca', planId: 'plan-convenio-unca', prefix: 'UNCA' }
    if (patient.insurer === 'SIS') {
      return patient.id === 'p20'
        ? { insurerId: 'ins-sis', planId: 'plan-sis-emprendedor', prefix: 'SIS-EMP' }
        : { insurerId: 'ins-sis', planId: 'plan-sis-gratuito', prefix: 'SIS' }
    }
    if (patient.insurer === 'EsSalud') {
      return patient.id === 'p16'
        ? { insurerId: 'ins-essalud', planId: 'plan-essalud-vida', prefix: 'ESS-VIDA' }
        : { insurerId: 'ins-essalud', planId: 'plan-essalud-regular', prefix: 'ESS' }
    }
    if (patient.insurer === 'EPS') return { insurerId: 'ins-eps', planId: 'plan-eps-total', prefix: 'EPS' }
    return { insurerId: 'ins-particular', planId: 'plan-particular-general', prefix: 'PART' }
  }

  const specialStatus: Record<string, Affiliation['status']> = { p20: 'suspendido', p17: 'suspendido', p12: 'vencido' }
  const affiliations: Affiliation[] = demoPatients.map((patient, index) => {
    const target = planByPatient(patient)
    const status = specialStatus[patient.id] ?? 'activo'
    const padded = String(2401 + index * 37).padStart(6, '0')
    const memberCode = target.prefix === 'SIS' || target.prefix === 'SIS-EMP'
      ? `${target.prefix}-${patient.dni.slice(-6)}`
      : target.prefix === 'PART'
        ? `PART-${patient.historyNumber.replace(/\D/g, '')}`
        : target.prefix === 'UNCA'
          ? `UNCA-${padded.slice(-4)}`
          : `${target.prefix}-${padded}`
    const expired = status === 'vencido'
    return {
      id: `af-${patient.id}`,
      patientId: patient.id,
      insurerId: target.insurerId,
      planId: target.planId,
      memberCode,
      status,
      validFrom: addDays(today, -(120 + ((index * 23) % 400))),
      validUntil: expired ? addDays(today, -9) : target.planId === 'plan-particular-general' ? undefined : addDays(today, 300 - ((index * 17) % 120)),
      verifiedAt: addDays(today, -((index * 3) % 12)),
      notes: status === 'suspendido'
        ? 'Afiliación suspendida temporalmente por falta de acreditación de derecho.'
        : expired
          ? 'Cobertura vencida; paciente debe tramitar renovación antes de la atención.'
          : undefined,
    }
  })

  return { insurers, plans, affiliations }
}

/* -------------------------------------------------------------------------- */
/*                              Semilla: auditoría                            */
/* -------------------------------------------------------------------------- */

const buildAuditEvents = (clock: ReturnType<typeof buildClock>, cases: EmergencyCase[], receipts: Receipt[]): AuditEvent[] => {
  const openMs = Math.max(clock.dayStart, Math.min(clock.atTime(7, 45), clock.nowMs - 45 * 60_000))
  const span = Math.max(clock.nowMs - openMs, 60_000)
  const at = (fraction: number) => clock.iso(openMs + span * fraction)

  const firstCase = (id: string) => cases.find((item) => item.id === id)
  const firstReceipt = (id: string) => receipts.find((item) => item.id === id)
  const event = (
    id: string, fraction: number, module: AuditEvent['module'], action: string, entity: string, detail: string,
    extra: Partial<AuditEvent> = {},
  ): AuditEvent => ({
    id, date: at(fraction), userId: DEMO_USER.id, userName: DEMO_USER.name, userRole: DEMO_USER.role,
    module, action, entity, detail, severity: 'info', ...extra,
  })

  const c1 = firstCase('em-01')
  const c2 = firstCase('em-02')
  const c5 = firstCase('em-05')
  const c6 = firstCase('em-06')
  const r1 = firstReceipt('rc-01')
  const r6 = firstReceipt('rc-06')
  const r9 = firstReceipt('rc-09')
  const r12 = firstReceipt('rc-12')

  const rows: AuditEvent[] = [
    event('au-01', 0.02, 'Sistema', 'Inicio de jornada', 'Sesión de trabajo', `Sesión iniciada por ${DEMO_USER.name} (${DEMO_USER.role}).`),
    event('au-02', 0.04, 'Caja', 'Apertura de caja', 'Sesión de caja', 'Se abrió la caja del día con un monto inicial de S/ 150.00.', { entityId: `cs-${dateKey()}` }),
    event('au-03', 0.06, 'Pacientes', 'Paciente registrado', 'Historia clínica', 'Se registró el paciente Thiago Alonso Reyes Campos · HC-000330.'),
    event('au-04', 0.09, 'Agenda', 'Cita confirmada', 'Agenda médica', 'Confirmación enviada al paciente con cita en Cardiología.'),
    event('au-05', 0.15, 'Comprobantes', 'Emisión de comprobante', r1 ? `Boleta ${r1.code}` : 'Boleta B001-00000418', `Cobro de ${patientName(r1?.patientId ?? 'p14')} por S/ ${(r1?.amount ?? 90).toFixed(2)} con método Efectivo.`, { entityId: r1?.id }),
    event('au-06', 0.18, 'Emergencia', 'Registro de llegada', c1 ? `Atención ${c1.code}` : 'Atención de emergencia', `Ingreso de ${patientName('p13')} con nivel I Rojo: hematemesis y palidez marcada.`, { entityId: c1?.id, severity: 'crítica' }),
    event('au-07', 0.24, 'Emergencia', 'Cambio de estado', c2 ? `Atención ${c2.code}` : 'Atención de emergencia', `Paciente ${patientName('p18')} pasa de En espera a En atención en Box 2.`, { entityId: c2?.id, severity: 'advertencia' }),
    event('au-08', 0.3, 'Emergencia', 'Registro de llegada', c5 ? `Atención ${c5.code}` : 'Atención de emergencia', `Ingreso de ${patientName('p15')} con nivel III Amarillo: gestante de 28 semanas con cefalea y edema.`, { entityId: c5?.id }),
    event('au-09', 0.35, 'Comprobantes', 'Emisión de comprobante', r6 ? `Factura ${r6.code}` : 'Factura F001-00000131', `Cobro de ${patientName('p13')} por S/ ${(r6?.amount ?? 320).toFixed(2)} con método Efectivo.`, { entityId: r6?.id }),
    event('au-10', 0.42, 'Cuentas', 'Pago registrado', 'Cuenta hospitalaria', `Abono de S/ 385.00 aplicado a la cuenta de ${patientName('p8')}.`),
    event('au-11', 0.47, 'Hospitalización', 'Ingreso hospitalario', 'Hospitalización', `Ingreso de ${patientName('p11')} en Maternidad · cama MAT-02.`, { severity: 'advertencia' }),
    event('au-12', 0.53, 'Emergencia', 'Cambio de estado', c6 ? `Atención ${c6.code}` : 'Atención de emergencia', `Paciente ${patientName('p11')} pasa a Hospitalizado y se vincula a la estancia adm11.`, { entityId: c6?.id }),
    event('au-13', 0.6, 'Coberturas', 'Verificación de afiliación', 'Afiliación', `Se verificó la cobertura vigente de ${patientName('p20')} (SIS Emprendedor, suspendida).`, { severity: 'advertencia' }),
    event('au-14', 0.66, 'Farmacia', 'Venta registrada', 'Venta directa', 'Venta V-000418 por S/ 64.20 con método Yape / Plin.'),
    event('au-15', 0.71, 'Comprobantes', 'Emisión de comprobante', r9 ? `Factura ${r9.code}` : 'Factura F001-00000132', `Comprobante emitido a ${patientName('p11')} por S/ ${(r9?.amount ?? 950).toFixed(2)}, pendiente de cobro.`, { entityId: r9?.id }),
    event('au-16', 0.77, 'Laboratorio', 'Resultados publicados', 'Orden de laboratorio', 'Resultados de laboratorio validados y publicados en la historia clínica.'),
    event('au-17', 0.83, 'Caja', 'Egreso de caja', 'Movimiento de caja', 'Pago a proveedor de gases medicinales por S/ 280.00 con Transferencia.', { severity: 'advertencia' }),
    event('au-18', 0.88, 'Comprobantes', 'Anulación de comprobante', r12 ? `Boleta ${r12.code}` : 'Boleta B001-00000427', `Comprobante anulado: ${r12?.voidReason ?? 'Comprobante duplicado.'}`, { entityId: r12?.id, severity: 'crítica' }),
    event('au-19', 0.93, 'Auditoría', 'Consulta de bitácora', 'Auditoría', 'Revisión de eventos del día por la dirección médica.'),
  ]

  return rows.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

/* -------------------------------------------------------------------------- */
/*                             Semilla completa                               */
/* -------------------------------------------------------------------------- */

export const createSeedData = (): ServiceData => {
  const clock = buildClock()
  const emergencyCases = buildEmergencyCases(clock)
  const { session, movements, receipts } = buildCashData(clock)
  const { insurers, plans, affiliations } = buildInsuranceData()
  const auditEvents = buildAuditEvents(clock, emergencyCases, receipts)
  return {
    emergencyCases,
    cashSessions: [session],
    cashMovements: movements,
    receipts,
    insurers,
    plans,
    affiliations,
    auditEvents,
  }
}
