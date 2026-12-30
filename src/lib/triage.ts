import type { EmergencyStatus, TriageLevel, TriageLevelInfo } from '../services/contracts'
import type { Tone } from './tone'

export const TRIAGE_ROMAN: Record<TriageLevel, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V' }

export const TRIAGE_NAMES: Record<TriageLevel, TriageLevelInfo['name']> = {
  1: 'Rojo', 2: 'Naranja', 3: 'Amarillo', 4: 'Verde', 5: 'Azul',
}

/** Metadatos de presentación; los tiempos objetivo se leen del contrato de servicios. */
export const triageTone: Record<TriageLevel, Tone> = { 1: 'red', 2: 'coral', 3: 'amber', 4: 'green', 5: 'blue' }

export const triageCard: Record<TriageLevel, string> = {
  1: 'border-red-200 bg-red-50/80',
  2: 'border-coral-200 bg-coral-50/80',
  3: 'border-amber-200 bg-amber-50/80',
  4: 'border-emerald-200 bg-emerald-50/70',
  5: 'border-sky-200 bg-sky-50/70',
}

export const FALLBACK_TRIAGE_LEVELS: TriageLevelInfo[] = [
  { level: 1, name: 'Rojo', targetMinutes: 0, summary: 'Atención inmediata', criteria: 'Riesgo vital inminente.' },
  { level: 2, name: 'Naranja', targetMinutes: 10, summary: 'Emergencia', criteria: 'Riesgo alto; requiere valoración inmediata.' },
  { level: 3, name: 'Amarillo', targetMinutes: 30, summary: 'Urgencia', criteria: 'Condición potencialmente seria.' },
  { level: 4, name: 'Verde', targetMinutes: 60, summary: 'Menor urgencia', criteria: 'Cuadro leve o localizado.' },
  { level: 5, name: 'Azul', targetMinutes: 120, summary: 'No urgente', criteria: 'Síntomas crónicos sin complicación.' },
]

export const EMERGENCY_STATUSES: EmergencyStatus[] = ['en_espera', 'en_atencion', 'observacion', 'hospitalizado', 'alta']

export const emergencyStatusMeta: Record<EmergencyStatus, { label: string; tone: Tone }> = {
  en_espera: { label: 'En espera', tone: 'amber' },
  en_atencion: { label: 'En atención', tone: 'blue' },
  observacion: { label: 'En observación', tone: 'violet' },
  hospitalizado: { label: 'Hospitalizado', tone: 'brand' },
  alta: { label: 'Alta', tone: 'green' },
}

export const isActiveEmergency = (status: EmergencyStatus) => status === 'en_espera' || status === 'en_atencion' || status === 'observacion'

export const minutesSince = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))

export const formatElapsed = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}
