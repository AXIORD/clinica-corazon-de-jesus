import { AlertTriangle, BellRing, CalendarClock, FlaskConical, MailWarning, PackageX, Pill, TimerReset, type LucideIcon } from 'lucide-react'
import type { ClinicState } from '../types'
import { dateKey, parseDateKey, plural } from './utils'
import type { Tone } from './tone'

export interface ClinicAlert {
  id: string
  tag: string
  title: string
  description: string
  tone: Tone
  icon: LucideIcon
  to: string
}

export const daysUntil = (date: string) => {
  const target = parseDateKey(date)
  const today = parseDateKey(dateKey())
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export const getStockAlerts = (state: ClinicState) => {
  const outOfStock = state.medications.filter((m) => m.stock === 0)
  const lowStock = state.medications.filter((m) => m.stock > 0 && m.stock <= m.minStock)
  const expiring = state.medications.filter((m) => {
    const days = daysUntil(m.expiryDate)
    return days > 0 && days <= 120
  })
  return { outOfStock, lowStock, expiring }
}

export function getClinicAlerts(state: ClinicState): ClinicAlert[] {
  const alerts: ClinicAlert[] = []
  const { outOfStock, lowStock, expiring } = getStockAlerts(state)
  const today = dateKey()

  const criticalLabs = state.labOrders.filter((o) => o.status !== 'publicado' && o.tests.some((t) => t.flag === 'crítico'))
  criticalLabs.forEach((order) => {
    const patient = state.patients.find((p) => p.id === order.patientId)
    alerts.push({
      id: `alert-crit-${order.id}`, tag: 'Laboratorio', tone: 'red', icon: AlertTriangle, to: '/laboratorio',
      title: `Resultado crítico en ${order.code}`,
      description: `${patient?.name ?? 'Paciente'} · valores críticos requieren validación y comunicación inmediata.`,
    })
  })

  const toValidate = state.labOrders.filter((o) => o.status === 'validando' && !o.tests.some((t) => t.flag === 'crítico'))
  if (toValidate.length > 0) {
    alerts.push({
      id: 'alert-validate', tag: 'Laboratorio', tone: 'violet', icon: FlaskConical, to: '/laboratorio',
      title: `${plural(toValidate.length, 'orden espera', 'órdenes esperan')} validación`,
      description: `${toValidate.map((o) => o.code).join(', ')} · resultados listos para revisión del biólogo.`,
    })
  }

  if (outOfStock.length > 0) {
    alerts.push({
      id: 'alert-out-stock', tag: 'Farmacia', tone: 'red', icon: PackageX, to: '/farmacia',
      title: `${plural(outOfStock.length, 'medicamento agotado', 'medicamentos agotados')}`,
      description: `${outOfStock.map((m) => m.name).join(', ')} · se requiere reposición urgente.`,
    })
  }

  if (lowStock.length > 0) {
    alerts.push({
      id: 'alert-low-stock', tag: 'Farmacia', tone: 'amber', icon: Pill, to: '/farmacia',
      title: `${plural(lowStock.length, 'medicamento por debajo', 'medicamentos por debajo')} del stock mínimo`,
      description: `${lowStock.map((m) => `${m.name} (${m.stock} ${m.unit})`).join(' · ')}.`,
    })
  }

  if (expiring.length > 0) {
    alerts.push({
      id: 'alert-expiry', tag: 'Farmacia', tone: 'coral', icon: TimerReset, to: '/farmacia',
      title: `${plural(expiring.length, 'lote próximo', 'lotes próximos')} a vencer`,
      description: `${expiring.map((m) => `${m.name} · vence en ${daysUntil(m.expiryDate)} días`).join(' · ')}.`,
    })
  }

  const pendingRx = state.prescriptions.filter((r) => r.status === 'pendiente' || r.status === 'parcial')
  if (pendingRx.length > 0) {
    alerts.push({
      id: 'alert-rx', tag: 'Farmacia', tone: 'brand', icon: BellRing, to: '/farmacia',
      title: `${plural(pendingRx.length, 'receta pendiente', 'recetas pendientes')} de dispensación`,
      description: 'Prescripciones generadas en consulta, hospitalización y alta están listas para revisión.',
    })
  }

  const unconfirmed = state.appointments.filter((a) => a.date === today && a.status === 'programada')
  if (unconfirmed.length > 0) {
    alerts.push({
      id: 'alert-appt', tag: 'Agenda', tone: 'blue', icon: CalendarClock, to: '/agenda',
      title: `${plural(unconfirmed.length, 'cita de hoy aún sin confirmar', 'citas de hoy aún sin confirmar')}`,
      description: 'Recepción puede confirmar o enviar un recordatorio manual desde la agenda diaria.',
    })
  }

  const failed = state.notificationLogs.filter((n) => n.status === 'fallido')
  if (failed.length > 0) {
    alerts.push({
      id: 'alert-mail', tag: 'Recordatorios', tone: 'amber', icon: MailWarning, to: '/recordatorios',
      title: `${plural(failed.length, 'correo no pudo entregarse', 'correos no pudieron entregarse')}`,
      description: 'Revise el historial de notificaciones y reenvíe el aviso al paciente.',
    })
  }

  return alerts
}
