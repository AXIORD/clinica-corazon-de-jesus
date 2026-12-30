import type {
  Admission, AppointmentStatus, BedStatus, LabStatus, NotificationType, PrescriptionStatus, Severity,
} from '../types'
import type { Tone } from './tone'

export const bedStatusMeta: Record<BedStatus, { label: string; tone: Tone }> = {
  ocupada: { label: 'Ocupada', tone: 'coral' },
  disponible: { label: 'Disponible', tone: 'brand' },
  limpieza: { label: 'En limpieza', tone: 'amber' },
  reservada: { label: 'Reservada', tone: 'blue' },
}

export const severityMeta: Record<Severity, { label: string; tone: Tone }> = {
  estable: { label: 'Estable', tone: 'brand' },
  observación: { label: 'En observación', tone: 'amber' },
  crítico: { label: 'Crítico', tone: 'red' },
  recuperación: { label: 'En recuperación', tone: 'blue' },
}

export const appointmentStatusMeta: Record<AppointmentStatus, { label: string; tone: Tone }> = {
  programada: { label: 'Programada', tone: 'neutral' },
  confirmada: { label: 'Confirmada', tone: 'brand' },
  en_espera: { label: 'En sala de espera', tone: 'amber' },
  atendida: { label: 'Atendida', tone: 'green' },
  cancelada: { label: 'Cancelada', tone: 'red' },
  reprogramada: { label: 'Reprogramada', tone: 'violet' },
  no_asistió: { label: 'No asistió', tone: 'coral' },
}

export const admissionStatusMeta: Record<Admission['status'], { label: string; tone: Tone }> = {
  hospitalizado: { label: 'Hospitalizado', tone: 'brand' },
  egresado: { label: 'Egresado', tone: 'neutral' },
}

export const labStatusMeta: Record<LabStatus, { label: string; tone: Tone }> = {
  solicitado: { label: 'Solicitado', tone: 'neutral' },
  muestra: { label: 'Muestra tomada', tone: 'amber' },
  procesando: { label: 'En proceso', tone: 'blue' },
  validando: { label: 'Por validar', tone: 'violet' },
  publicado: { label: 'Publicado', tone: 'brand' },
}

export const labFlagMeta: Record<string, { label: string; tone: Tone }> = {
  normal: { label: 'Normal', tone: 'brand' },
  alto: { label: 'Alto', tone: 'coral' },
  bajo: { label: 'Bajo', tone: 'amber' },
  crítico: { label: 'Crítico', tone: 'red' },
  pendiente: { label: 'Pendiente', tone: 'neutral' },
}

export const prescriptionStatusMeta: Record<PrescriptionStatus, { label: string; tone: Tone }> = {
  pendiente: { label: 'Por dispensar', tone: 'amber' },
  dispensada: { label: 'Dispensada', tone: 'brand' },
  parcial: { label: 'Dispensación parcial', tone: 'violet' },
  vencida: { label: 'Vencida', tone: 'neutral' },
}

export const notifStatusMeta: Record<string, { label: string; tone: Tone }> = {
  enviado: { label: 'Enviado', tone: 'blue' },
  entregado: { label: 'Entregado', tone: 'brand' },
  abierto: { label: 'Abierto', tone: 'green' },
  fallido: { label: 'Fallido', tone: 'red' },
  programado: { label: 'Programado', tone: 'amber' },
}

export const notifTypeTone: Record<NotificationType, Tone> = {
  'Confirmación': 'brand',
  'Recordatorio': 'blue',
  'Reprogramación': 'violet',
  'Cancelación': 'red',
  'Resultado listo': 'amber',
  'Receta lista': 'coral',
}

export const evolutionTypeMeta: Record<string, { label: string; tone: Tone }> = {
  Ingreso: { label: 'Nota de ingreso', tone: 'blue' },
  'Evolución': { label: 'Evolución médica', tone: 'brand' },
  Interconsulta: { label: 'Interconsulta', tone: 'violet' },
  Procedimiento: { label: 'Procedimiento', tone: 'amber' },
  Alta: { label: 'Nota de alta', tone: 'green' },
}

export const insurerTone: Record<string, Tone> = {
  SIS: 'brand',
  EsSalud: 'blue',
  Particular: 'amber',
  EPS: 'violet',
  Sanidad: 'neutral',
}

export const shiftTone: Record<string, Tone> = {
  'Mañana': 'amber',
  'Tarde': 'blue',
  'Noche': 'violet',
}

export const categoryTone: Record<string, Tone> = {
  'Habitación': 'blue',
  'Procedimiento': 'violet',
  'Medicamento': 'coral',
  'Insumo': 'amber',
  'Laboratorio': 'brand',
  'Imágenes': 'teal',
  'Consulta': 'green',
  'Otro': 'neutral',
}
