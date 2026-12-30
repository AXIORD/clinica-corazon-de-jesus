import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  BellRing, CalendarClock, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, FileHeart, Mail, Plus,
  Stethoscope, UserCheck, UserX, Users, XCircle,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { Appointment, AppointmentStatus } from '../types'
import {
  addDays, cn, dateKey, formatDate, formatDateTime, formatLongDate, formatLongDay, formatTime, monthLong, monthShort,
  parseDateKey, pct, plural, shortName,
} from '../lib/utils'
import { appointmentStatusMeta, notifStatusMeta } from '../lib/status'
import {
  Avatar, ConfirmDialog, Drawer, EmptyState, FormField, FormExtra, InfoRow, Modal, Pill, Progress, SearchField, Segmented,
} from '../components/ui'
import { PatientInline } from '../components/PatientInline'
import { PatientSearchSelect } from '../components/SearchSelect'
import { DateField } from '../components/DateField'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { usePagination } from '../lib/usePagination'

type CalendarView = 'dia' | 'semana' | 'mes' | 'lista'

const START_MINUTES = 7 * 60
const END_MINUTES = 18 * 60
const STEP = 30

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}
const fromMinutes = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`

const SLOT_TIMES = Array.from({ length: (END_MINUTES - START_MINUTES) / STEP + 1 }, (_, i) => fromMinutes(START_MINUTES + i * STEP))

const overlaps = (startA: string, durationA: number, startB: string, durationB: number) => {
  const a = toMinutes(startA)
  const b = toMinutes(startB)
  return a < b + durationB && b < a + durationA
}

const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const STATUS_TEXT: Record<string, string> = {
  brand: 'text-brand-700', coral: 'text-coral-700', amber: 'text-amber-700', blue: 'text-sky-700', red: 'text-red-700',
  neutral: 'text-ink-soft', violet: 'text-violet-700', green: 'text-emerald-700', teal: 'text-teal-700',
}
const relativeDayLabel = (date: string, today: string) => date === today ? 'Hoy' : addDays(today, 1) === date ? 'Mañana' : addDays(today, -1) === date ? 'Ayer' : formatDate(parseDateKey(date), 'short')

const weekStartKey = (dateStr: string) => {
  const d = parseDateKey(dateStr)
  const offset = (d.getDay() + 6) % 7
  return addDays(dateStr, -offset)
}

const compactName = (name: string) => {
  const parts = name.split(' ')
  return `${parts[0] ?? ''} ${parts[1]?.[0] ?? ''}.`
}

function availableSlots(appointments: Appointment[], doctorId: string, date: string, duration: number, ignoreId?: string) {
  if (!doctorId || !date) return []
  return SLOT_TIMES.filter((slot) => {
    const busy = appointments.some((a) => {
      if (a.id === ignoreId) return false
      if (a.doctorId !== doctorId || a.date !== date) return false
      if (a.status === 'cancelada' || a.status === 'no_asistió') return false
      return overlaps(slot, duration, a.time, a.durationMin)
    })
    return !busy
  })
}

function NewAppointmentModal({ open, onClose, defaultDate, prefillPatientId, onCreated }: {
  open: boolean; onClose: () => void; defaultDate: string; prefillPatientId?: string; onCreated: (date: string) => void
}) {
  const { state, createAppointment } = useClinic()
  const specialties = useMemo(() => Array.from(new Set(state.doctors.map((d) => d.specialty))), [state.doctors])
  const [form, setForm] = useState({
    patientId: '', specialty: '', doctorId: '', date: defaultDate, time: '', durationMin: '30', channel: 'Presencial' as Appointment['channel'], reason: '',
  })
  const [attempted, setAttempted] = useState(false)
  const [showMore, setShowMore] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm({ patientId: prefillPatientId ?? '', specialty: '', doctorId: '', date: defaultDate, time: '', durationMin: '30', channel: 'Presencial', reason: '' })
    setAttempted(false)
    setShowMore(false)
  }, [open, defaultDate, prefillPatientId])

  useEffect(() => {
    setForm((prev) => {
      if (!prev.doctorId || !prev.date) return prev.time ? { ...prev, time: '' } : prev
      const nextSlots = availableSlots(state.appointments, prev.doctorId, prev.date, Number(prev.durationMin) || 30)
      if (prev.time && nextSlots.includes(prev.time)) return prev
      return { ...prev, time: nextSlots[0] ?? '' }
    })
  }, [form.doctorId, form.date, form.durationMin, state.appointments])

  const doctorOptions = state.doctors.filter((d) => !form.specialty || d.specialty === form.specialty)
  const selectedDoctor = state.doctors.find((d) => d.id === form.doctorId)
  const slots = availableSlots(state.appointments, form.doctorId, form.date, Number(form.durationMin) || 30)
  const busyList = state.appointments
    .filter((a) => a.doctorId === form.doctorId && a.date === form.date && a.status !== 'cancelada' && a.status !== 'no_asistió')
    .sort((a, b) => a.time.localeCompare(b.time))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setAttempted(true)
    if (!form.patientId || !form.specialty || !form.doctorId || !form.date || !form.time || !form.reason.trim()) return
    const ok = createAppointment({
      patientId: form.patientId, doctorId: form.doctorId, date: form.date, time: form.time, durationMin: Number(form.durationMin) || 30,
      reason: form.reason.trim(), channel: form.channel,
    })
    if (ok) {
      onCreated(form.date)
      onClose()
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      icon={CalendarDays}
      eyebrow="Agenda de citas"
      title="Agendar nueva cita"
      description="Seleccione especialidad, médico y un bloque disponible. Al guardar se envía la confirmación automática al paciente."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="new-appointment-form" className="btn-primary"><CheckCircle2 className="h-4 w-4" /> Confirmar cita</button>
        </>
      }
    >
      <form id="new-appointment-form" onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Paciente" required className="sm:col-span-2" error={attempted && !form.patientId ? 'Seleccione un paciente para agendar la cita.' : undefined}>
            <PatientSearchSelect
              patients={state.patients}
              value={form.patientId}
              onChange={(patientId) => {
                const admission = state.admissions.find((a) => a.patientId === patientId && a.status === 'hospitalizado')
                const doctor = admission ? state.doctors.find((d) => d.id === admission.doctorId) : undefined
                setForm((prev) => ({
                  ...prev,
                  patientId,
                  doctorId: doctor?.id ?? prev.doctorId,
                  specialty: doctor?.specialty ?? prev.specialty,
                }))
              }}
              required
              invalid={attempted && !form.patientId}
              placeholder="Seleccione un paciente…"
            />
          </FormField>
          <FormField label="Especialidad" required error={attempted && !form.specialty ? 'Seleccione una especialidad.' : undefined}>
            <select
              required
              aria-invalid={attempted && !form.specialty ? true : undefined}
              value={form.specialty}
              onChange={(e) => {
                const specialty = e.target.value
                const currentDoctor = state.doctors.find((d) => d.id === form.doctorId)
                setForm({ ...form, specialty, doctorId: currentDoctor && currentDoctor.specialty === specialty ? form.doctorId : '' })
              }}
              className="field-select"
            >
              <option value="">Todas las especialidades</option>
              {specialties.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField label="Médico" required error={attempted && !form.doctorId ? 'Seleccione un médico.' : undefined}>
            <select required aria-invalid={attempted && !form.doctorId ? true : undefined} value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })} className="field-select">
              <option value="">Seleccione un médico…</option>
              {doctorOptions.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}
            </select>
          </FormField>
          <FormField label="Fecha" required error={attempted && !form.date ? 'Seleccione una fecha.' : undefined}>
            <DateField value={form.date} onChange={(date) => setForm({ ...form, date })} required invalid={attempted && !form.date} quick={['today', 'tomorrow', 'nextWeek']} ariaLabel="Fecha de la cita" placeholder="Seleccione fecha" />
          </FormField>
          <FormField
            label="Horario disponible"
            required
            error={attempted && !form.time ? (form.doctorId && form.date && slots.length === 0 ? 'No hay horarios libres para esta fecha.' : 'Seleccione un horario disponible.') : undefined}
            hint={selectedDoctor ? `${selectedDoctor.name} · ${selectedDoctor.schedule}` : 'Se completa con el primer bloque libre.'}
          >
            <select required aria-invalid={attempted && !form.time ? true : undefined} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="field-select" disabled={!form.doctorId || !form.date}>
              <option value="">{form.doctorId && form.date ? (slots.length > 0 ? `${slots.length} horarios disponibles` : 'Sin horarios disponibles para esta fecha') : 'Elija médico y fecha'}</option>
              {slots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </FormField>
          <FormField label="Motivo de consulta" required className="sm:col-span-2" error={attempted && !form.reason.trim() ? 'Indique el motivo de la consulta.' : undefined}>
            <input required aria-invalid={attempted && !form.reason.trim() ? true : undefined} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="field-input" placeholder="Ej. Control de presión arterial, dolor abdominal, control prenatal…" />
          </FormField>
          <div className="sm:col-span-2">
            <FormExtra open={showMore} onToggle={() => setShowMore((prev) => !prev)} label="Más opciones (opcional)" hint="duración y modalidad">
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Duración">
                  <select value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: e.target.value })} className="field-select">
                    {[20, 30, 40, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}
                  </select>
                </FormField>
                <FormField label="Modalidad">
                  <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as Appointment['channel'] })} className="field-select">
                    <option value="Presencial">Presencial</option>
                    <option value="Telemedicina">Telemedicina</option>
                  </select>
                </FormField>
              </div>
            </FormExtra>
          </div>
        </div>

        {form.doctorId && form.date && (
          <div className="rounded-2xl border border-line bg-[#fbfaf7] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[12px] font-extrabold text-ink">Agenda de {selectedDoctor?.name} · {formatDate(parseDateKey(form.date), 'medium')}</p>
              <span className="text-[10.5px] font-medium text-muted">{plural(busyList.length, 'cita ocupada', 'citas ocupadas')}</span>
            </div>
            {busyList.length > 0 ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {busyList.map((a) => (
                  <span key={a.id} className="text-[10.5px] font-medium text-ink-soft">{a.time} · {compactName(state.patients.find((p) => p.id === a.patientId)?.name ?? 'Paciente')}</span>
                ))}
              </div>
            ) : <p className="mt-1.5 text-[11.5px] font-semibold text-brand-700">Toda la agenda del día está disponible para este médico.</p>}
          </div>
        )}
      </form>
    </Modal>
  )
}

function RescheduleModal({ appointment, onClose }: { appointment: Appointment | null; onClose: () => void }) {
  const { state, rescheduleAppointment } = useClinic()
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  useEffect(() => {
    if (appointment) {
      setDate(appointment.date)
      setTime(appointment.time)
    }
  }, [appointment])

  useEffect(() => {
    if (!appointment) return
    const slots = availableSlots(state.appointments, appointment.doctorId, date, appointment.durationMin, appointment.id)
    if (!slots.includes(time)) setTime(slots[0] ?? '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, appointment?.id])

  if (!appointment) return null
  const patient = state.patients.find((p) => p.id === appointment.patientId)
  const doctor = state.doctors.find((d) => d.id === appointment.doctorId)
  const slots = availableSlots(state.appointments, appointment.doctorId, date, appointment.durationMin, appointment.id)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!time) return
    const ok = rescheduleAppointment(appointment.id, date, time)
    if (ok) onClose()
  }

  return (
    <Modal
      open={!!appointment}
      onClose={onClose}
      size="md"
      icon={CalendarClock}
      eyebrow="Reprogramar cita"
      title={patient?.name ?? 'Cita'}
      description={`${appointment.specialty} · ${doctor?.name}. Actualmente programada para el ${formatDate(parseDateKey(appointment.date), 'long')} a las ${appointment.time}.`}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="reschedule-form" className="btn-primary" disabled={!time}><CheckCircle2 className="h-4 w-4" /> Guardar nueva fecha</button>
        </>
      }
    >
      <form id="reschedule-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nueva fecha" required>
            <DateField value={date} onChange={setDate} required quick={['today', 'tomorrow', 'nextWeek']} ariaLabel="Nueva fecha" placeholder="Seleccione fecha" />
          </FormField>
          <FormField label="Nuevo horario" required hint={`Duración: ${appointment.durationMin} minutos`}>
            <select required value={time} onChange={(e) => setTime(e.target.value)} className="field-select">
              {slots.length === 0 && <option value="">Sin horarios disponibles</option>}
              {slots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </FormField>
        </div>
        <div className="flex items-start gap-2.5 rounded-2xl border border-violet-100 bg-violet-50/70 p-4 text-[12px] leading-relaxed text-violet-900/85">
          <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
          Al confirmar, la cita pasa a estado <span className="font-extrabold">Reprogramada</span> y se envía automáticamente el correo de aviso al paciente con la nueva fecha y hora.
        </div>
      </form>
    </Modal>
  )
}

function AppointmentDrawer({ appointmentId, onClose, onReschedule }: { appointmentId: string | null; onClose: () => void; onReschedule: (appointment: Appointment) => void }) {
  const { state, updateAppointmentStatus } = useClinic()
  const navigate = useNavigate()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const appointment = state.appointments.find((a) => a.id === appointmentId)
  if (!appointment) return null
  const patient = state.patients.find((p) => p.id === appointment.patientId)
  const doctor = state.doctors.find((d) => d.id === appointment.doctorId)
  const status = appointmentStatusMeta[appointment.status]
  const date = parseDateKey(appointment.date)
  const logs = state.notificationLogs.filter((n) => n.appointmentId === appointment.id)
  const activeStatuses: AppointmentStatus[] = ['programada', 'confirmada', 'en_espera', 'reprogramada']
  const canModify = activeStatuses.includes(appointment.status)
  const canConfirm = appointment.status === 'programada' || appointment.status === 'reprogramada'
  const canCheckIn = appointment.status === 'confirmada'
  const canAttend = appointment.status === 'en_espera'
  const canAttendDirect = appointment.status === 'confirmada' || appointment.status === 'en_espera'

  return (
    <>
      <Drawer
        open={!!appointmentId}
        onClose={onClose}
        size="lg"
        eyebrow={<div className="flex flex-wrap items-center gap-2"><Pill tone={status.tone}>{status.label}</Pill><span className="text-[11px] font-bold text-muted">{appointment.specialty}</span></div>}
        title={patient?.name ?? 'Paciente'}
        subtitle={patient ? `${patient.historyNumber} · DNI ${patient.dni} · ${patient.phone}` : undefined}
        footer={
          <>
            {patient && (
              <button className="btn-ghost" onClick={() => { navigate(`/historias/${patient.id}`); onClose() }}><FileHeart className="h-4 w-4" /> Historia clínica</button>
            )}
            {canConfirm && (
              <button className="btn-primary" onClick={() => updateAppointmentStatus(appointment.id, 'confirmada')}><CheckCircle2 className="h-4 w-4" /> Confirmar cita</button>
            )}
            {canCheckIn && (
              <button className="btn-primary" onClick={() => updateAppointmentStatus(appointment.id, 'en_espera')}><Users className="h-4 w-4" /> Registrar llegada</button>
            )}
            {canAttend && (
              <button className="btn-primary" onClick={() => updateAppointmentStatus(appointment.id, 'atendida')}><UserCheck className="h-4 w-4" /> Completar atención</button>
            )}
            {canModify && (
              <button className="btn-secondary" onClick={() => onReschedule(appointment)}><CalendarClock className="h-4 w-4" /> Reprogramar</button>
            )}
            {canModify && (
              <button className="btn-danger" onClick={() => setConfirmCancel(true)}><XCircle className="h-4 w-4" /> Cancelar</button>
            )}
            {appointment.status === 'confirmada' && (
              <button className="btn-ghost text-coral-700 hover:bg-coral-50 hover:text-coral-800" onClick={() => updateAppointmentStatus(appointment.id, 'no_asistió')}><UserX className="h-4 w-4" /> No asistió</button>
            )}
            {!canModify && appointment.status === 'atendida' && patient && (
              <button className="btn-primary" onClick={() => { navigate(`/evoluciones?nueva=1&pacienteId=${patient.id}`); onClose() }}><Stethoscope className="h-4 w-4" /> Registrar evolución</button>
            )}
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
            <div className="flex h-[92px] w-[92px] flex-col items-center justify-center rounded-3xl bg-brand-900 text-white">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-200/70">{monthShort(date.getMonth())} {date.getFullYear()}</span>
              <span className="font-display text-[44px] leading-none">{date.getDate()}</span>
              <span className="mt-0.5 text-[10px] font-bold text-coral-300">{formatLongDay(date).split(',')[0]}</span>
            </div>
            <div className="rounded-3xl border border-line bg-[#fbfaf7] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Horario de atención</p>
                  <p className="mt-1 font-display text-[30px] leading-none text-ink">{appointment.time} <span className="text-[15px] text-muted">· {appointment.durationMin} min</span></p>
                </div>
                <Pill tone={appointment.channel === 'Telemedicina' ? 'violet' : 'neutral'}>{appointment.channel}</Pill>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {canConfirm && <button className="btn-secondary btn-sm" onClick={() => updateAppointmentStatus(appointment.id, 'confirmada')}><CheckCircle2 className="h-3.5 w-3.5" /> Confirmar</button>}
                {canCheckIn && <button className="btn-secondary btn-sm" onClick={() => updateAppointmentStatus(appointment.id, 'en_espera')}><Users className="h-3.5 w-3.5" /> Registrar llegada</button>}
                {canAttendDirect && !canCheckIn && <button className="btn-secondary btn-sm" onClick={() => updateAppointmentStatus(appointment.id, 'atendida')}><UserCheck className="h-3.5 w-3.5" /> Completar atención</button>}
                {appointment.status === 'en_espera' && <span className="text-[11px] font-semibold text-amber-700">El paciente está en sala de espera desde las {appointment.checkedInAt ? formatTime(appointment.checkedInAt) : '—'}.</span>}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line p-4">
            <p className="eyebrow mb-2">Profesional y motivo</p>
            <div className="flex items-center gap-3">
              <Avatar name={doctor?.name ?? 'Médico'} size="md" style={{ backgroundColor: `${doctor?.color ?? '#2D8476'}1c`, color: doctor?.color ?? '#2D8476' }} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-extrabold text-ink">{doctor?.name}</p>
                <p className="text-[11.5px] font-semibold text-muted">{doctor?.specialty} · {doctor?.cmp} · {doctor?.room}</p>
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-[#fbfaf7] px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-soft"><span className="font-extrabold text-ink">Motivo: </span>{appointment.reason}</p>
          </div>

          <div className="rounded-2xl border border-line p-4">
            <p className="eyebrow mb-1">Trazabilidad de la cita</p>
            <div className="divide-y divide-line-soft">
              <InfoRow label="Creada" value={formatDateTime(appointment.createdAt)} />
              <InfoRow label="Recordatorio / confirmación" value={appointment.reminderSent ? 'Enviado al paciente' : 'No enviado'} />
              <InfoRow label="Llegada a sala de espera" value={appointment.checkedInAt ? formatDateTime(appointment.checkedInAt) : 'Pendiente'} />
              <InfoRow label="Atención completada" value={appointment.attendedAt ? formatDateTime(appointment.attendedAt) : 'Pendiente'} />
            </div>
          </div>

          <div className="rounded-2xl border border-line p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="eyebrow">Correos de esta cita</p>
              <span className="text-[11px] font-semibold text-muted">{logs.length}</span>
            </div>
            {logs.length === 0 ? (
              <p className="rounded-xl bg-[#fbfaf7] px-3.5 py-3 text-[12px] font-semibold text-muted">Aún no se han enviado notificaciones para esta cita.</p>
            ) : (
              <div className="space-y-2">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 rounded-xl bg-[#fbfaf7] p-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 ring-1 ring-line"><Mail className="h-3.5 w-3.5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[12px] font-extrabold text-ink">{log.type}</p>
                        <Pill tone={notifStatusMeta[log.status].tone}>{notifStatusMeta[log.status].label}</Pill>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{log.subject}</p>
                      <p className="mt-1 text-[10.5px] font-semibold text-muted/80">{log.recipientEmail} · {formatDateTime(log.sentAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() => { updateAppointmentStatus(appointment.id, 'cancelada'); }}
        title="¿Cancelar esta cita?"
        description={`Se liberará el bloque del ${formatDate(parseDateKey(appointment.date), 'long')} a las ${appointment.time} y se notificará al paciente por correo.`}
        confirmLabel="Sí, cancelar cita"
        tone="coral"
      />
    </>
  )
}

export function Agenda() {
  const { state, updateAppointmentStatus } = useClinic()
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState<CalendarView>('dia')
  const [selectedDate, setSelectedDate] = useState(dateKey())
  const [doctorFilter, setDoctorFilter] = useState('todos')
  const [specialtyFilter, setSpecialtyFilter] = useState('todas')
  const [listQuery, setListQuery] = useState('')
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [prefillPatientId, setPrefillPatientId] = useState<string | undefined>(undefined)
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null)

  const specialties = useMemo(() => Array.from(new Set(state.doctors.map((d) => d.specialty))), [state.doctors])
  const today = dateKey()

  const openNew = (patientId?: string) => {
    setPrefillPatientId(patientId)
    setNewOpen(true)
  }

  useEffect(() => {
    if (searchParams.get('nueva') !== '1') return
    openNew(searchParams.get('pacienteId') ?? undefined)
    const fecha = searchParams.get('fecha')
    if (fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha)) setSelectedDate(fecha)
    const next = new URLSearchParams(searchParams)
    ;['nueva', 'pacienteId', 'fecha'].forEach((key) => next.delete(key))
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const filteredAppointments = useMemo(() => {
    return state.appointments.filter((a) => {
      const matchesDoctor = doctorFilter === 'todos' || a.doctorId === doctorFilter
      const matchesSpecialty = specialtyFilter === 'todas' || a.specialty === specialtyFilter
      return matchesDoctor && matchesSpecialty
    })
  }, [state.appointments, doctorFilter, specialtyFilter])

  const todayAll = state.appointments.filter((a) => a.date === today)
  const activeToday = todayAll.filter((a) => a.status !== 'cancelada')
  const waitingToday = todayAll.filter((a) => a.status === 'en_espera')
  const attendedToday = todayAll.filter((a) => a.status === 'atendida')
  const unconfirmedToday = todayAll.filter((a) => a.status === 'programada')

  const dayAppointments = filteredAppointments.filter((a) => a.date === selectedDate).sort((a, b) => a.time.localeCompare(b.time))
  const orphanAppointments = dayAppointments.filter((a) => !SLOT_TIMES.includes(a.time))

  const navigateDate = (direction: -1 | 1) => {
    if (view === 'dia') setSelectedDate((prev) => addDays(prev, direction))
    else if (view === 'semana') setSelectedDate((prev) => addDays(prev, 7 * direction))
    else if (view === 'mes') {
      const d = parseDateKey(selectedDate)
      const next = new Date(d.getFullYear(), d.getMonth() + direction, 1)
      setSelectedDate(dateKey(next))
    }
  }

  const listRows = filteredAppointments
    .filter((a) => {
      const patient = state.patients.find((p) => p.id === a.patientId)
      const doctor = state.doctors.find((d) => d.id === a.doctorId)
      const q = listQuery.trim().toLowerCase()
      return !q || `${patient?.name ?? ''} ${patient?.historyNumber ?? ''} ${doctor?.name ?? ''} ${a.reason} ${a.specialty}`.toLowerCase().includes(q)
    })
    .sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime())
  const listPager = usePagination(listRows, 10, `${doctorFilter}|${specialtyFilter}|${listQuery}|${view}`)

  const selected = parseDateKey(selectedDate)
  const weekStart = weekStartKey(selectedDate)
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const weekEnd = weekDays[6]

  const weekLabel = (() => {
    const s = parseDateKey(weekStart)
    const e = parseDateKey(weekEnd)
    if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) {
      return `${s.getDate()} – ${e.getDate()} de ${monthLong(e.getMonth())} de ${e.getFullYear()}`
    }
    if (s.getFullYear() === e.getFullYear()) return `${s.getDate()} ${monthShort(s.getMonth())} – ${e.getDate()} ${monthShort(e.getMonth())} ${e.getFullYear()}`
    return `${s.getDate()} ${monthShort(s.getMonth())} ${s.getFullYear()} – ${e.getDate()} ${monthShort(e.getMonth())} ${e.getFullYear()}`
  })()

  const monthTitle = `${monthLong(selected.getMonth()).charAt(0).toUpperCase()}${monthLong(selected.getMonth()).slice(1)} de ${selected.getFullYear()}`
  const title = view === 'dia' ? formatLongDate(selected) : view === 'semana' ? weekLabel : view === 'mes' ? monthTitle : 'Listado general de citas'
  const isTodaySelected = selectedDate === today && view !== 'lista'

  const monthCells = useMemo(() => {
    const year = selected.getFullYear()
    const month = selected.getMonth()
    const first = new Date(year, month, 1)
    const offset = (first.getDay() + 6) % 7
    const start = new Date(year, month, 1 - offset)
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      return { key: dateKey(d), date: d, inMonth: d.getMonth() === month }
    })
  }, [selected])

  const daySummary = (['programada', 'confirmada', 'en_espera', 'atendida', 'cancelada', 'reprogramada', 'no_asistió'] as AppointmentStatus[])
    .map((status) => ({ status, count: dayAppointments.filter((a) => a.status === status).length }))
    .filter((item) => item.count > 0)

  const visibleDoctors = state.doctors.filter((d) => (doctorFilter === 'todos' || d.id === doctorFilter) && (specialtyFilter === 'todas' || d.specialty === specialtyFilter))

  const viewSubtitle = view === 'lista'
    ? `${listRows.length} citas con los filtros actuales`
    : view === 'mes'
      ? `${filteredAppointments.filter((a) => a.date.startsWith(`${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, '0')}`)).length} citas en el mes`
      : view === 'semana'
        ? `${filteredAppointments.filter((a) => a.date >= weekStart && a.date <= weekEnd).length} citas en la semana`
        : `${dayAppointments.length} citas en el día`

  return (
    <ModulePage>
      <ModuleHeader
        title="Agenda de citas"
        description="Calendario médico, sala de espera y disponibilidad."
        actions={
          <>
            <button className="btn-secondary" onClick={() => { setSelectedDate(today); setView('dia') }}><Clock className="h-4 w-4" /> Ir a hoy</button>
            <button className="btn-primary" onClick={() => openNew()}><Plus className="h-4 w-4" /> Nueva cita</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: CalendarDays, tone: 'brand', label: 'Citas médicas para hoy', value: activeToday.length, hint: plural(todayAll.filter((a) => a.status === 'cancelada').length, 'cancelada', 'canceladas'), onClick: () => { setView('dia'); setSelectedDate(today) }, active: view === 'dia' && selectedDate === today },
          { icon: Users, tone: 'amber', label: 'Pacientes en sala de espera', value: waitingToday.length, hint: waitingToday[0] ? `${compactName(state.patients.find((p) => p.id === waitingToday[0].patientId)?.name ?? '')} espera atención` : 'Sala sin espera', onClick: () => { if (waitingToday[0]) setSelectedAppointmentId(waitingToday[0].id) } },
          { icon: UserCheck, tone: 'green', label: 'Atenciones completadas hoy', value: attendedToday.length, hint: `de ${activeToday.length} citas activas` },
          { icon: BellRing, tone: 'violet', label: 'Citas por confirmar hoy', value: unconfirmedToday.length, hint: unconfirmedToday.length > 0 ? 'Requieren gestión de recepción' : 'Todas confirmadas' },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 border-b border-line bg-white px-4 py-3 xl:flex-nowrap">
          {view !== 'lista' && (
            <div className="flex shrink-0 items-center gap-2">
              <div className="flex items-center gap-0.5 rounded-xl border border-line bg-[#fbfaf6] p-1">
                <button onClick={() => navigateDate(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition hover:bg-white hover:text-brand-900 hover:shadow-sm" aria-label="Periodo anterior"><ChevronLeft className="h-4 w-4" /></button>
                <button onClick={() => navigateDate(1)} className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition hover:bg-white hover:text-brand-900 hover:shadow-sm" aria-label="Periodo siguiente"><ChevronRight className="h-4 w-4" /></button>
              </div>
              <button className="btn-secondary btn-sm !h-9 !px-3.5" onClick={() => setSelectedDate(today)}>Hoy</button>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-bold leading-tight tracking-[-0.03em] text-ink">{title}</h2>
            <p className="mt-0.5 truncate text-[11.5px] font-medium text-muted">{isTodaySelected ? 'Hoy · ' : ''}{viewSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={specialtyFilter}
              onChange={(e) => {
                const value = e.target.value
                setSpecialtyFilter(value)
                if (doctorFilter !== 'todos') {
                  const doc = state.doctors.find((d) => d.id === doctorFilter)
                  if (doc && value !== 'todas' && doc.specialty !== value) setDoctorFilter('todos')
                }
              }}
              className="field-select !h-9 w-[190px] !pl-3 !pr-8 !text-[12px]"
            >
              <option value="todas">Todas las especialidades</option>
              {specialties.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={doctorFilter}
              onChange={(e) => {
                const value = e.target.value
                setDoctorFilter(value)
                if (value !== 'todos') {
                  const doc = state.doctors.find((d) => d.id === value)
                  if (doc && specialtyFilter !== 'todas' && doc.specialty !== specialtyFilter) setSpecialtyFilter('todas')
                }
              }}
              className="field-select !h-9 w-[175px] !pl-3 !pr-8 !text-[12px]"
            >
              <option value="todos">Todos los médicos</option>
              {state.doctors.filter((d) => specialtyFilter === 'todas' || d.specialty === specialtyFilter).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'dia', label: 'Día' },
                { value: 'semana', label: 'Semana' },
                { value: 'mes', label: 'Mes' },
                { value: 'lista', label: 'Lista' },
              ]}
            />
          </div>
        </div>

        {view === 'dia' && (
          <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex min-h-0 min-w-0 flex-col">
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line-soft bg-[#fbfaf6] px-5 py-2.5">
                <div className="flex items-center gap-2 text-[12px] font-bold text-ink-soft"><Clock className="h-4 w-4 text-brand-600" /> Horario de atención · 07:00 a 18:30</div>
                <span className="text-[11px] font-medium text-muted">{dayAppointments.filter((a) => a.status !== 'cancelada').length} citas activas</span>
              </div>
              <div className="scroll-area min-h-0 flex-1 overflow-y-auto">
                {SLOT_TIMES.map((slot) => {
                  const appts = dayAppointments.filter((a) => a.time === slot)
                  const isHour = slot.endsWith(':00')
                  return (
                    <div key={slot} className={cn('flex min-h-[52px] border-b border-line-soft last:border-b-0', isHour ? 'bg-[#fdfcfa]' : 'bg-white')}>
                      <div className="w-[68px] shrink-0 pt-3 pr-3.5 text-right">
                        <span className={cn('text-[11px] font-bold tabular-nums', isHour ? 'text-ink-soft' : 'text-muted/60')}>{slot}</span>
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-2 border-l border-line-soft px-2.5 py-2">
                        {appts.map((appt) => {
                          const patient = state.patients.find((p) => p.id === appt.patientId)
                          const doctor = state.doctors.find((d) => d.id === appt.doctorId)
                          const meta = appointmentStatusMeta[appt.status]
                          if (!patient) return null
                          return (
                            <button
                              key={appt.id}
                              onClick={() => setSelectedAppointmentId(appt.id)}
                              className={cn(
                                'group flex w-full flex-wrap items-center gap-x-3.5 gap-y-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-left shadow-[0_1px_2px_rgba(12,55,53,0.03)] transition-all hover:-translate-y-px hover:border-brand-200 hover:shadow-card',
                                appt.status === 'cancelada' && 'opacity-60',
                              )}
                              style={{ boxShadow: `inset 3px 0 0 ${doctor?.color ?? '#2D8476'}` }}
                            >
                              <Avatar name={patient.name} tone={patient.avatarTone} size="sm" />
                              <div className="min-w-0 flex-1">
                                <p className={cn('truncate text-[13px] font-extrabold leading-tight text-ink', appt.status === 'cancelada' && 'line-through')}>{patient.name}</p>
                                <p className="mt-1 truncate text-[11.5px] font-medium text-muted">{appt.reason}</p>
                              </div>
                              <div className="hidden min-w-0 max-w-[190px] text-right sm:block">
                                <p className="truncate text-[11.5px] font-bold" style={{ color: doctor?.color }}>{shortName(doctor?.name ?? '')}</p>
                                <p className="mt-0.5 truncate text-[10.5px] font-semibold text-muted">{appt.specialty} · {appt.durationMin} min</p>
                              </div>
                              <Pill tone={meta.tone}>{meta.label}</Pill>
                              <ChevronRight className="h-4 w-4 shrink-0 text-muted/40 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
                {orphanAppointments.length > 0 && (
                  <div className="border-t border-line p-4">
                    <p className="field-label">Otros horarios</p>
                    <div className="space-y-1.5">
                      {orphanAppointments.map((appt) => {
                        const patient = state.patients.find((p) => p.id === appt.patientId)
                        const meta = appointmentStatusMeta[appt.status]
                        return (
                          <button key={appt.id} onClick={() => setSelectedAppointmentId(appt.id)} className="flex w-full items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-2.5 text-left hover:border-brand-200">
                            <span className="text-[12px] font-extrabold text-ink">{appt.time}</span>
                            <span className="min-w-0 flex-1 truncate text-[12px] font-bold text-ink-soft">{patient?.name} · {appt.reason}</span>
                            <Pill tone={meta.tone}>{meta.label}</Pill>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
                {dayAppointments.length === 0 && (
                  <div className="border-t border-line-soft px-5 py-6 text-center">
                    <p className="text-[12.5px] font-extrabold text-ink">Sin citas para este día con los filtros seleccionados</p>
                    <p className="mt-1 text-[11.5px] text-muted">Puede agendar una nueva cita o cambiar de fecha.</p>
                    <button className="btn-primary btn-sm mt-3" onClick={() => openNew()}><Plus className="h-3.5 w-3.5" /> Agendar cita</button>
                  </div>
                )}
              </div>
            </div>

            <aside className="scroll-area min-h-0 space-y-3.5 overflow-y-auto border-t border-line bg-[#fbfaf7] p-3.5 lg:border-l lg:border-t-0">
              <div className="rounded-2xl border border-line bg-white p-4">
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="eyebrow text-amber-600">Ahora mismo</p>
                    <h3 className="mt-0.5 text-[15px] font-extrabold text-ink">Sala de espera</h3>
                  </div>
                  <span className="text-[12px] font-semibold text-amber-700">{waitingToday.length}</span>
                </div>
                {waitingToday.length === 0 ? (
                  <p className="rounded-xl bg-[#fbfaf7] px-3.5 py-3 text-[11.5px] font-semibold text-muted">Sin pacientes esperando atención en este momento.</p>
                ) : (
                  <div className="space-y-2.5">
                    {waitingToday.map((appt) => {
                      const patient = state.patients.find((p) => p.id === appt.patientId)
                      const doctor = state.doctors.find((d) => d.id === appt.doctorId)
                      if (!patient) return null
                      return (
                        <div key={appt.id} className="rounded-2xl border border-amber-100 bg-amber-50/60 p-3.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={patient.name} tone={patient.avatarTone} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12.5px] font-extrabold text-ink">{patient.name}</p>
                              <p className="mt-0.5 text-[11px] font-semibold text-muted">{appt.time} · {shortName(doctor?.name ?? '')} · llegó {appt.checkedInAt ? formatTime(appt.checkedInAt) : '—'}</p>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <button className="btn-primary btn-sm flex-1 !py-2" onClick={() => updateAppointmentStatus(appt.id, 'atendida')}><UserCheck className="h-3.5 w-3.5" /> Atender ahora</button>
                            <button className="btn-secondary btn-sm !py-2" onClick={() => setSelectedAppointmentId(appt.id)}>Ver</button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-white p-4">
                <div className="mb-3.5 flex items-center justify-between">
                  <h3 className="text-[15px] font-extrabold text-ink">Estado de las citas del día</h3>
                  <span className="text-[11px] font-bold text-muted">{dayAppointments.length} total</span>
                </div>
                {daySummary.length === 0 ? <p className="text-[11.5px] font-semibold text-muted">Sin citas registradas.</p> : (
                  <div className="space-y-3">
                    {daySummary.map(({ status, count }) => {
                      const meta = appointmentStatusMeta[status]
                      return (
                        <div key={status}>
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="font-bold text-ink-soft">{meta.label}</span>
                            <span className="font-extrabold text-ink">{count}</span>
                          </div>
                          <Progress value={pct(count, dayAppointments.length)} tone={meta.tone} className="mt-1.5 h-1.5" />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-line bg-white p-4">
                <div className="mb-3.5 flex items-center justify-between">
                  <div>
                    <p className="eyebrow text-brand-600">Equipo médico</p>
                    <h3 className="mt-0.5 text-[15px] font-extrabold text-ink">Agenda por médico</h3>
                  </div>
                  {doctorFilter !== 'todos' && <button onClick={() => setDoctorFilter('todos')} className="btn-secondary btn-sm !h-7 !px-2.5 !py-1 !text-[10.5px]">Ver todos</button>}
                </div>
                <div className="space-y-2">
                  {visibleDoctors.map((doctor) => {
                    const count = filteredAppointments.filter((a) => a.doctorId === doctor.id && a.date === selectedDate && a.status !== 'cancelada').length
                    return (
                      <button
                        key={doctor.id}
                        onClick={() => setDoctorFilter(doctorFilter === doctor.id ? 'todos' : doctor.id)}
                        className={cn('flex w-full items-center gap-3 rounded-xl border p-3 text-left transition', doctorFilter === doctor.id ? 'border-brand-300 bg-brand-50/70' : 'border-transparent hover:border-line hover:bg-[#fbfaf7]')}
                      >
                        <Avatar name={doctor.name} size="sm" style={{ backgroundColor: `${doctor.color}1c`, color: doctor.color }} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12.5px] font-extrabold text-ink">{doctor.name}</p>
                          <p className="mt-0.5 truncate text-[10.5px] font-semibold text-muted">{doctor.specialty} · {doctor.room}</p>
                        </div>
                        <div className="w-14 shrink-0 text-right">
                          <p className="text-[12.5px] font-extrabold leading-none text-ink">{count} <span className="text-[10px] font-semibold text-muted">{count === 1 ? 'cita' : 'citas'}</span></p>
                          <Progress value={pct(count, 8)} tone={count >= 6 ? 'coral' : 'brand'} className="mt-1.5 h-1" />
                        </div>
                      </button>
                    )
                  })}
                  {visibleDoctors.length === 0 && <p className="text-[11.5px] font-semibold text-muted">No hay médicos para los filtros elegidos.</p>}
                </div>
              </div>
            </aside>
          </div>
        )}

        {view === 'semana' && (
          <div className="flex h-full min-h-0 flex-col bg-[#fbfaf7] p-3.5">
            <div className="scroll-area min-h-0 flex-1 overflow-auto">
              <div className="grid h-full min-w-[960px] grid-cols-7 gap-3">
                {weekDays.map((dayKey, index) => {
                  const dayDate = parseDateKey(dayKey)
                  const appts = filteredAppointments.filter((a) => a.date === dayKey).sort((a, b) => a.time.localeCompare(b.time))
                  const isToday = dayKey === today
                  const isSelected = dayKey === selectedDate
                  const activeCount = appts.filter((a) => a.status !== 'cancelada').length
                  return (
                    <div key={dayKey} className={cn('flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-white', isSelected ? 'border-brand-300 shadow-card' : 'border-line')}>
                      <button onClick={() => { setSelectedDate(dayKey); setView('dia') }} className={cn('flex shrink-0 items-center justify-between gap-2 border-b border-line-soft px-3.5 py-3 text-left transition hover:bg-brand-50/50', isToday && 'bg-brand-50/60')}>
                        <span className="min-w-0">
                          <span className={cn('block text-[10.5px] font-extrabold uppercase tracking-[0.14em]', isToday ? 'text-coral-600' : 'text-muted')}>{WEEKDAY_SHORT[index]}</span>
                          <span className="mt-1.5 flex items-center gap-2">
                            <span className={cn('flex h-9 w-9 items-center justify-center rounded-full font-display text-[23px] leading-none', isToday ? 'bg-coral-500 text-white' : 'text-ink')}>{dayDate.getDate()}</span>
                            <span className="text-[10.5px] font-bold uppercase tracking-wide text-muted">{monthShort(dayDate.getMonth())}</span>
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-[11px] font-bold leading-none text-ink-soft">{activeCount}</span>
                          <span className="mt-1 block text-[10px] font-medium text-muted">{activeCount === 1 ? 'cita' : 'citas'}</span>
                        </span>
                      </button>
                      <div className="scroll-area min-h-0 flex-1 space-y-2.5 overflow-y-auto p-2.5">
                        {appts.map((appt) => {
                          const patient = state.patients.find((p) => p.id === appt.patientId)
                          const doctor = state.doctors.find((d) => d.id === appt.doctorId)
                          if (!patient) return null
                          return (
                            <button
                              key={appt.id}
                              onClick={() => setSelectedAppointmentId(appt.id)}
                              title={`${appt.time} · ${patient.name} · ${appt.specialty} · ${doctor?.name ?? ''}`}
                              className={cn('block w-full rounded-xl border border-line bg-white px-3 py-2.5 text-left shadow-[0_1px_2px_rgba(12,55,53,0.03)] transition hover:-translate-y-px hover:border-brand-200 hover:shadow-card', appt.status === 'cancelada' && 'opacity-55')}
                              style={{ boxShadow: `inset 3px 0 0 ${doctor?.color ?? '#2D8476'}` }}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12px] font-extrabold leading-none tabular-nums text-ink">{appt.time}</span>
                                <span className="text-[9.5px] font-medium text-muted">{appt.durationMin} min</span>
                              </div>
                              <p className={cn('mt-1.5 truncate text-[12px] font-bold leading-tight text-ink', appt.status === 'cancelada' && 'line-through')}>{compactName(patient.name)}</p>
                              <p className="mt-1 truncate text-[10.5px] font-semibold text-muted">{appt.specialty}</p>
                              <p className="mt-0.5 truncate text-[10px] font-medium text-muted/80">{shortName(doctor?.name ?? '')}</p>
                            </button>
                          )
                        })}
                        {appts.length === 0 && (
                          <button onClick={() => { setSelectedDate(dayKey); openNew() }} className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-line py-7 text-center transition hover:border-brand-300 hover:bg-brand-50/40">
                            <Plus className="h-4 w-4 text-muted" />
                            <span className="mt-1.5 text-[10.5px] font-bold text-muted">Sin citas · Agendar</span>
                          </button>
                        )}
                      </div>
                      {appts.length > 0 && (
                        <button onClick={() => { setSelectedDate(dayKey); openNew() }} className="mx-2.5 mb-2.5 flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-dashed border-line py-2 text-[11px] font-semibold text-brand-700 transition hover:border-brand-200 hover:bg-brand-50"><Plus className="h-3 w-3" /> Agregar cita</button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {view === 'mes' && (
          <div className="flex h-full min-h-0 flex-col bg-[#fbfaf7] p-3.5">
            <div className="scroll-area min-h-0 flex-1 overflow-auto">
              <div className="flex h-full min-h-[440px] min-w-[860px] flex-col">
                <div className="mb-2 grid shrink-0 grid-cols-7 gap-2 px-0.5">
                  {WEEKDAY_SHORT.map((day) => <div key={day} className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{day}</div>)}
                </div>
                <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-2">
                  {monthCells.map((cell) => {
                    const appts = filteredAppointments.filter((a) => a.date === cell.key).sort((a, b) => a.time.localeCompare(b.time))
                    const isToday = cell.key === today
                    const activeCount = appts.filter((a) => a.status !== 'cancelada').length
                    return (
                      <div
                        key={cell.key}
                        role="button"
                        tabIndex={0}
                        onClick={() => { setSelectedDate(cell.key); setView('dia') }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { setSelectedDate(cell.key); setView('dia') } }}
                        className={cn(
                          'min-h-0 cursor-pointer overflow-hidden rounded-2xl border p-2 text-left transition',
                          cell.inMonth ? 'border-line bg-white hover:border-brand-200 hover:bg-brand-50/25 hover:shadow-sm' : 'border-line-soft bg-[#f8f6f1] opacity-60 hover:opacity-85',
                          isToday && 'border-coral-300 bg-coral-50/30',
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={cn('flex h-7 w-7 items-center justify-center rounded-full text-[12.5px] font-bold', isToday ? 'bg-coral-500 text-white' : cell.inMonth ? 'text-ink' : 'text-muted')}>{cell.date.getDate()}</span>
                          {activeCount > 0 && <span className="pr-0.5 text-[10px] font-semibold text-muted">{activeCount} {activeCount === 1 ? 'cita' : 'citas'}</span>}
                        </div>
                        <div className="mt-1 space-y-0.5">
                          {appts.slice(0, 2).map((appt) => {
                            const patient = state.patients.find((p) => p.id === appt.patientId)
                            const meta = appointmentStatusMeta[appt.status]
                            return (
                              <button
                                key={appt.id}
                                onClick={(e) => { e.stopPropagation(); setSelectedAppointmentId(appt.id) }}
                                title={`${appt.time} · ${patient?.name ?? 'Paciente'} · ${appt.reason}`}
                                className={cn('flex w-full items-center gap-1.5 truncate rounded-md px-1 py-1 text-left text-[10px] transition hover:bg-brand-50/70', appt.status === 'cancelada' && 'line-through opacity-55')}
                              >
                                <span className={cn('shrink-0 font-bold tabular-nums', STATUS_TEXT[meta.tone] ?? 'text-ink-soft')}>{appt.time}</span>
                                <span className="truncate font-medium text-ink-soft">{compactName(patient?.name ?? '')}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[10.5px] font-medium">
              {(['programada', 'confirmada', 'en_espera', 'atendida', 'reprogramada', 'cancelada', 'no_asistió'] as AppointmentStatus[]).map((status) => {
                const meta = appointmentStatusMeta[status]
                return <span key={status} className={STATUS_TEXT[meta.tone] ?? 'text-muted'}>{meta.label}</span>
              })}
              <span className="ml-auto text-muted/80">Haga clic en un día para ver su agenda detallada</span>
            </div>
          </div>
        )}

        {view === 'lista' && (
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line-soft bg-[#fbfaf7] px-4 py-2.5">
              <SearchField value={listQuery} onChange={setListQuery} placeholder="Buscar paciente, médico o motivo…" className="w-full sm:w-72" inputClassName="!h-9 !text-[12px]" />
              <span className="text-[11px] font-medium text-muted">{listRows.filter((a) => a.status === 'atendida').length} atendidas · {listRows.filter((a) => ['programada', 'confirmada', 'reprogramada'].includes(a.status)).length} próximas</span>
            </div>
            <TableScroll>
              {listRows.length === 0 ? (
                <EmptyState icon={CalendarDays} title="Sin citas que coincidan" description="Ajuste los filtros de especialidad, médico o búsqueda." action={<button className="btn-secondary" onClick={() => { setListQuery(''); setDoctorFilter('todos'); setSpecialtyFilter('todas') }}>Limpiar filtros</button>} />
              ) : (
                <table className="table-base table-compact table-dense min-w-[820px]">
                  <thead>
                    <tr><th>Fecha y hora</th><th>Paciente</th><th>Especialidad y motivo</th><th>Estado</th><th className="text-right">Acciones</th></tr>
                  </thead>
                  <tbody>
                    {listPager.items.map((appt) => {
                      const patient = state.patients.find((p) => p.id === appt.patientId)
                      const doctor = state.doctors.find((d) => d.id === appt.doctorId)
                      const meta = appointmentStatusMeta[appt.status]
                      if (!patient) return null
                      const d = parseDateKey(appt.date)
                      return (
                        <tr key={appt.id} className="cursor-pointer" onClick={() => setSelectedAppointmentId(appt.id)}>
                          <td className="whitespace-nowrap">
                            <p className="text-[11.5px] font-semibold text-ink">{formatDate(d, 'short')} · {appt.time}</p>
                            <p className="text-[10px] font-medium text-muted">{relativeDayLabel(appt.date, today)} · {appt.durationMin} min</p>
                          </td>
                          <td><PatientInline patient={patient} size="sm" subtitle={`${patient.historyNumber} · ${patient.phone}`} /></td>
                          <td>
                            <p className="max-w-[230px] truncate text-[11.5px] font-semibold text-ink">{appt.specialty} · {doctor?.name}</p>
                            <p className="max-w-[230px] truncate text-[10px] font-medium text-muted">{appt.reason} · {appt.channel}</p>
                          </td>
                          <td><Pill tone={meta.tone}>{meta.label}</Pill></td>
                          <td>
                            <div className="flex items-center justify-end gap-1.5">
                              {appt.status === 'programada' && <button onClick={(e) => { e.stopPropagation(); updateAppointmentStatus(appt.id, 'confirmada') }} className="btn-primary btn-sm whitespace-nowrap !px-2.5 !py-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Confirmar</button>}
                              {appt.status === 'en_espera' && <button onClick={(e) => { e.stopPropagation(); updateAppointmentStatus(appt.id, 'atendida') }} className="btn-primary btn-sm whitespace-nowrap !px-2.5 !py-1.5"><UserCheck className="h-3.5 w-3.5" /> Atender</button>}
                              <button onClick={(e) => { e.stopPropagation(); setSelectedAppointmentId(appt.id) }} className="btn-secondary btn-sm whitespace-nowrap !px-2.5 !py-1.5">Gestionar</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>
            {listRows.length > 0 && <Pagination page={listPager.page} totalPages={listPager.totalPages} total={listPager.total} from={listPager.from} to={listPager.to} onPageChange={listPager.setPage} label="citas" />}
          </>
        )}
      </ModuleWorkspace>

      <NewAppointmentModal open={newOpen} onClose={() => setNewOpen(false)} defaultDate={selectedDate} prefillPatientId={prefillPatientId} onCreated={(date) => setSelectedDate(date)} />
      <RescheduleModal appointment={rescheduleTarget} onClose={() => setRescheduleTarget(null)} />
      <AppointmentDrawer appointmentId={selectedAppointmentId} onClose={() => setSelectedAppointmentId(null)} onReschedule={(appt) => setRescheduleTarget(appt)} />
    </ModulePage>
  )
}
