import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic']
const MONTHS_LONG = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre',
]
const DAYS_LONG = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

export const currency = (value: number) =>
  new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2 }).format(value)

export const compactCurrency = (value: number) => {
  if (Math.abs(value) >= 1000) return `S/ ${(value / 1000).toFixed(1)}k`
  return `S/ ${value.toFixed(0)}`
}

export const toDate = (value: string | Date) => (value instanceof Date ? value : new Date(value))

/** Local YYYY-MM-DD key (never UTC-shifted). */
export const dateKey = (value: string | Date = new Date()) => {
  const d = toDate(value)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const parseDateKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export const offsetDate = (days: number, base: Date = new Date()) => {
  const d = new Date(base)
  d.setDate(d.getDate() + days)
  return dateKey(d)
}

export const addDays = (key: string, days: number) => {
  const d = parseDateKey(key)
  d.setDate(d.getDate() + days)
  return dateKey(d)
}

/** ISO timestamp relative to now at a given hour/minute. */
export const at = (dayOffset: number, hour = 9, minute = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export const nowIso = () => new Date().toISOString()

export const formatDate = (value: string | Date, style: 'short' | 'medium' | 'long' = 'medium') => {
  const d = toDate(value)
  const day = String(d.getDate()).padStart(2, '0')
  const month = MONTHS_SHORT[d.getMonth()]
  if (style === 'short') return `${day} ${month}`
  if (style === 'long') return `${d.getDate()} de ${MONTHS_LONG[d.getMonth()]} de ${d.getFullYear()}`
  return `${day} ${month} ${d.getFullYear()}`
}

export const formatLongDay = (value: string | Date) => {
  const d = toDate(value)
  const text = `${DAYS_LONG[d.getDay()]}, ${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const formatLongDate = (value: string | Date) => {
  const d = toDate(value)
  const text = `${DAYS_LONG[d.getDay()]}, ${d.getDate()} de ${MONTHS_LONG[d.getMonth()]} de ${d.getFullYear()}`
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export const formatDateTime = (value: string | Date) => {
  const d = toDate(value)
  return `${formatDate(d, 'medium')} · ${formatTime(d)}`
}

export const formatTime = (value: string | Date) => {
  const d = toDate(value)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export const monthShort = (index: number) => MONTHS_SHORT[index]
export const monthLong = (index: number) => MONTHS_LONG[index]

export const relativeDay = (value: string | Date) => {
  const d = toDate(value)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(d)
  target.setHours(0, 0, 0, 0)
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Mañana'
  if (diff === -1) return 'Ayer'
  if (diff > 1 && diff < 7) return `En ${diff} días`
  return formatDate(d, 'medium')
}

export const timeAgo = (value: string | Date) => {
  const diff = Date.now() - toDate(value).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Ahora'
  if (mins < 60) return `Hace ${mins} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `Hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Ayer'
  if (days < 7) return `Hace ${days} días`
  return formatDate(value, 'medium')
}

export const ageFromBirthDate = (birthDate: string) => {
  const birth = parseDateKey(birthDate)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--
  return age
}

export const ageLabel = (birthDate: string) => {
  const years = ageFromBirthDate(birthDate)
  if (years < 1) {
    const birth = parseDateKey(birthDate)
    const months = (new Date().getFullYear() - birth.getFullYear()) * 12 + (new Date().getMonth() - birth.getMonth())
    return `${Math.max(months, 0)} meses`
  }
  return `${years} años`
}

export const initials = (name: string) =>
  name
    .replace(/^(Dra?\.|Lic\.|Enf\.)\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

export const shortName = (name: string) => {
  const clean = name.replace(/^(Dra?\.|Lic\.)\s*/i, '')
  const parts = clean.split(' ')
  if (parts.length <= 2) return clean
  return `${parts[0]} ${parts[1]}`
}

export const firstName = (name: string) => name.replace(/^(Dra?\.|Lic\.)\s*/i, '').split(' ')[0]

export const daysBetween = (from: string | Date, to: string | Date = new Date()) => {
  const a = toDate(from)
  const b = toDate(to)
  const ms = Math.max(0, b.getTime() - a.getTime())
  return Math.max(1, Math.floor(ms / 86400000) + (ms > 0 && ms < 86400000 ? 1 : 0))
}

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`

export const localDateTimeInput = (value: string | Date = new Date()) => {
  const d = toDate(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const pct = (part: number, total: number) => (total <= 0 ? 0 : Math.round((part / total) * 100))

export const plural = (count: number, singular: string, pluralForm: string) => `${count} ${count === 1 ? singular : pluralForm}`

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
