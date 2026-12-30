import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, BellRing, CalendarDays, CheckCircle2, Clock, FileText, Info, Mail, Pencil,
  RefreshCw, Send, UserRound, X, Zap,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import type { EmailTemplate, NotificationLog, NotificationType } from '../types'
import { addDays, cn, dateKey, formatDate, formatDateTime, formatLongDate, parseDateKey, pct, plural, relativeDay } from '../lib/utils'
import { notifStatusMeta, notifTypeTone } from '../lib/status'
import type { Tone } from '../lib/tone'
import {
  Avatar, EmptyState, FormField, Modal, Pill, Progress, SearchField, Tabs, Toggle, toneSoft,
} from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll } from '../components/Module'
import { PatientSearchSelect } from '../components/SearchSelect'
import { usePagination } from '../lib/usePagination'

type ReminderTab = 'historial' | 'plantillas' | 'automatizaciones'

const NOTIFICATION_TYPES: NotificationType[] = ['Confirmación', 'Recordatorio', 'Reprogramación', 'Cancelación', 'Resultado listo', 'Receta lista']

const TEMPLATE_VARS = ['paciente', 'fecha', 'hora', 'medico', 'especialidad', 'clinica']

const fillVars = (text: string, vars: Record<string, string>) => text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? `{{${key}}}`)

function ManualNotificationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, sendNotification } = useClinic()
  const [form, setForm] = useState({ patientId: '', type: 'Recordatorio' as NotificationType, appointmentId: '', templateId: 'tpl-reminder' })

  useEffect(() => {
    if (!open) return
    setForm({ patientId: '', type: 'Recordatorio', appointmentId: '', templateId: 'tpl-reminder' })
  }, [open])

  const patient = state.patients.find((p) => p.id === form.patientId)
  const template = state.templates.find((t) => t.id === form.templateId)
  const patientAppointments = state.appointments
    .filter((a) => a.patientId === form.patientId)
    .sort((a, b) => new Date(`${b.date}T${b.time}`).getTime() - new Date(`${a.date}T${a.time}`).getTime())
  const appointment = patientAppointments.find((a) => a.id === form.appointmentId)
  const doctor = state.doctors.find((d) => d.id === appointment?.doctorId)

  const previewVars = {
    paciente: patient?.name ?? 'Paciente de ejemplo',
    fecha: appointment ? formatLongDate(parseDateKey(appointment.date)) : formatLongDate(new Date()),
    hora: appointment?.time ?? '—',
    medico: doctor?.name ?? 'nuestro equipo médico',
    especialidad: appointment?.specialty ?? doctor?.specialty ?? 'Medicina General',
    clinica: 'Clínica Corazón de Jesús',
  }

  const handleTypeChange = (type: NotificationType) => {
    const matching = state.templates.find((t) => t.type === type)
    setForm((prev) => ({ ...prev, type, templateId: matching?.id ?? prev.templateId, appointmentId: ['Resultado listo', 'Receta lista'].includes(type) ? '' : prev.appointmentId }))
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.patientId || !template) return
    sendNotification({ type: form.type, patientId: form.patientId, appointmentId: form.appointmentId || undefined, templateId: form.templateId })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      icon={Send}
      eyebrow="Recordatorios automatizados"
      title="Enviar aviso manual por correo"
      description="Elija el paciente y la plantilla. El correo queda registrado en el historial de notificaciones."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="manual-notification-form" className="btn-primary" disabled={!form.patientId || !template}><Send className="h-4 w-4" /> Enviar correo</button>
        </>
      }
    >
      <form id="manual-notification-form" onSubmit={submit} className="grid gap-5 lg:grid-cols-[1fr_1.05fr]">
        <div className="space-y-4">
          <FormField label="Paciente destinatario" required>
            <PatientSearchSelect
              patients={state.patients}
              value={form.patientId}
              required
              placeholder="Seleccione un paciente…"
              onChange={(patientId) => setForm({ ...form, patientId, appointmentId: '' })}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Tipo de aviso" required>
              <select value={form.type} onChange={(e) => handleTypeChange(e.target.value as NotificationType)} className="field-select">
                {NOTIFICATION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </FormField>
            <FormField label="Plantilla de correo" required>
              <select
                value={form.templateId}
                onChange={(e) => {
                  const tpl = state.templates.find((t) => t.id === e.target.value)
                  setForm({ ...form, templateId: e.target.value, type: tpl?.type ?? form.type })
                }}
                className="field-select"
              >
                {state.templates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.active ? '' : ' (inactiva)'}</option>)}
              </select>
            </FormField>
          </div>
          <FormField label="Cita relacionada" hint={form.patientId ? 'Opcional. Completa las variables de fecha, hora y médico.' : 'Seleccione un paciente para listar sus citas.'}>
            <select value={form.appointmentId} onChange={(e) => setForm({ ...form, appointmentId: e.target.value })} className="field-select" disabled={!form.patientId || ['Resultado listo', 'Receta lista'].includes(form.type)}>
              <option value="">Sin cita asociada</option>
              {patientAppointments.map((a) => <option key={a.id} value={a.id}>{formatDate(parseDateKey(a.date), 'medium')} · {a.time} · {a.specialty}</option>)}
            </select>
          </FormField>
          {patient && (
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-[#fbfaf7] p-3.5">
              <Avatar name={patient.name} tone={patient.avatarTone} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-extrabold text-ink">{patient.name}</p>
                <p className="truncate text-[11px] font-semibold text-muted">{patient.email} · {patient.historyNumber}</p>
              </div>
            </div>
          )}
          {template && !template.active && (
            <p className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50/70 px-3.5 py-2.5 text-[11.5px] font-semibold leading-relaxed text-amber-800"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Esta plantilla está pausada para envíos automáticos; el envío manual sí se realizará.</p>
          )}
        </div>

        <div>
          <p className="field-label">Vista previa del correo</p>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="border-b border-line-soft bg-[#fbfaf7] px-4 py-3">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Para</p>
              <p className="mt-0.5 text-[12px] font-bold text-ink">{patient?.email ?? 'correo@destinatario.com'}</p>
              <p className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Asunto</p>
              <p className="mt-0.5 text-[12.5px] font-extrabold text-ink">{template ? fillVars(template.subject, previewVars) : 'Seleccione una plantilla'}</p>
            </div>
            <div className="max-h-[300px] overflow-y-auto p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-line-soft pb-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-coral-500 text-white"><BellRing className="h-4 w-4" /></span>
                <div>
                  <p className="text-[11.5px] font-extrabold leading-tight text-ink">Clínica Corazón de Jesús</p>
                  <p className="text-[10px] font-semibold text-muted">Recordatorios y avisos al paciente</p>
                </div>
              </div>
              <p className="whitespace-pre-line text-[12px] leading-relaxed text-ink-soft">{template ? fillVars(template.body, previewVars) : ''}</p>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}

function TemplateEditModal({ template, onClose }: { template: EmailTemplate | null; onClose: () => void }) {
  const { state, updateTemplate } = useClinic()
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

  useEffect(() => {
    if (!template) return
    setName(template.name)
    setSubject(template.subject)
    setBody(template.body)
  }, [template])

  if (!template) return null
  const patient = state.patients[0]
  const vars = {
    paciente: patient?.name ?? 'Paciente', fecha: formatLongDate(parseDateKey(addDays(dateKey(), 2))), hora: '09:30', medico: 'Dra. Valeria Quispe',
    especialidad: 'Cardiología', clinica: 'Clínica Corazón de Jesús',
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    updateTemplate(template.id, { name: name.trim(), subject: subject.trim(), body: body.trim() })
    onClose()
  }

  return (
    <Modal
      open={!!template}
      onClose={onClose}
      size="2xl"
      icon={Pencil}
      eyebrow={`Plantilla · ${template.type}`}
      title="Editar plantilla de correo"
      description="Use las variables disponibles para personalizar el asunto y el mensaje. La vista previa se actualiza en tiempo real."
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" form="template-form" className="btn-primary" disabled={!name.trim() || !subject.trim() || !body.trim()}><CheckCircle2 className="h-4 w-4" /> Guardar plantilla</button>
        </>
      }
    >
      <form id="template-form" onSubmit={submit} className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <FormField label="Nombre de la plantilla" required>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="field-input" />
          </FormField>
          <FormField label="Asunto del correo" required>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} className="field-input" />
          </FormField>
          <FormField label="Cuerpo del mensaje" required>
            <textarea required rows={11} value={body} onChange={(e) => setBody(e.target.value)} className="field-textarea !text-[12.5px]" />
          </FormField>
          <div>
            <p className="field-label">Variables disponibles</p>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARS.map((v) => <button key={v} type="button" onClick={() => setBody((prev) => `${prev}{{${v}}}`)} className="rounded-md border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-800 transition hover:border-brand-200 hover:bg-brand-50" title="Insertar al final del mensaje">{`{{${v}}}`}</button>)}
            </div>
          </div>
        </div>

        <div>
          <p className="field-label">Vista previa</p>
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="border-b border-line-soft bg-[#fbfaf7] px-4 py-3">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Para</p>
              <p className="mt-0.5 text-[12px] font-bold text-ink">{patient?.email ?? 'paciente@correo.com'}</p>
              <p className="mt-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Asunto</p>
              <p className="mt-0.5 text-[12.5px] font-extrabold text-ink">{fillVars(subject, vars) || 'Asunto del correo'}</p>
            </div>
            <div className="max-h-[430px] overflow-y-auto p-4">
              <div className="mb-3 flex items-center gap-2 border-b border-line-soft pb-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-coral-500 text-white"><BellRing className="h-4 w-4" /></span>
                <div>
                  <p className="text-[11.5px] font-extrabold leading-tight text-ink">Clínica Corazón de Jesús</p>
                  <p className="text-[10px] font-semibold text-muted">Av. Mariscal Benavides N.º 565, San Vicente de Cañete</p>
                </div>
              </div>
              <p className="whitespace-pre-line text-[12px] leading-relaxed text-ink-soft">{fillVars(body, vars)}</p>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}

function resendFromLog(log: NotificationLog, send: ReturnType<typeof useClinic>['sendNotification']) {
  if (!log.patientId) return
  send({ type: log.type, patientId: log.patientId, appointmentId: log.appointmentId, templateId: log.templateId })
}

export function Reminders() {
  const { state, sendNotification, toggleTemplateActive, toggleAutomation } = useClinic()
  const navigate = useNavigate()
  const [tab, setTab] = useState<ReminderTab>('historial')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'todos' | NotificationType>('todos')
  const [statusFilter, setStatusFilter] = useState<'todos' | NotificationLog['status']>('todos')
  const [manualOpen, setManualOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null)

  const logs = useMemo(() => {
    return [...state.notificationLogs]
      .filter((log) => {
        const q = query.trim().toLowerCase()
        const matchesQuery = !q || `${log.recipientName} ${log.recipientEmail} ${log.subject}`.toLowerCase().includes(q)
        const matchesType = typeFilter === 'todos' || log.type === typeFilter
        const matchesStatus = statusFilter === 'todos' || log.status === statusFilter
        return matchesQuery && matchesType && matchesStatus
      })
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
  }, [state.notificationLogs, query, typeFilter, statusFilter])
  const logsPager = usePagination(logs, 10, `${query}|${typeFilter}|${statusFilter}|${tab}`)

  const delivered = state.notificationLogs.filter((l) => ['entregado', 'abierto'].includes(l.status)).length
  const opened = state.notificationLogs.filter((l) => l.status === 'abierto').length
  const failed = state.notificationLogs.filter((l) => l.status === 'fallido').length
  const scheduled = state.notificationLogs.filter((l) => l.status === 'programado').length
  const activeRules = state.automationRules.filter((r) => r.active)
  const deliveryRate = pct(delivered, state.notificationLogs.length)
  const totalSent = state.automationRules.reduce((sum, r) => sum + r.sentCount, 0)

  const ruleIcons: Record<string, typeof Zap> = { ar1: Send, ar2: Clock, ar3: RefreshCw, ar4: X, ar5: FileText, ar6: CalendarDays }

  return (
    <ModulePage>
      <ModuleHeader
        title="Recordatorios automatizados"
        description="Correos, plantillas y reglas automáticas."
        actions={
          <>
            <button className="btn-secondary" onClick={() => setTab('plantillas')}><FileText className="h-4 w-4" /> Plantillas de correo</button>
            <button className="btn-primary" onClick={() => setManualOpen(true)}><Send className="h-4 w-4" /> Enviar aviso manual</button>
          </>
        }
      />

      <KpiStrip
        items={[
          { icon: Mail, tone: 'brand', label: 'Notificaciones registradas', value: state.notificationLogs.length, hint: 'en el historial', onClick: () => setTab('historial'), active: tab === 'historial' },
          { icon: CheckCircle2, tone: 'green', label: 'Entregadas o abiertas', value: delivered, hint: `${deliveryRate}% de tasa de entrega` },
          { icon: AlertTriangle, tone: 'coral', label: 'Correos no entregados', value: failed, hint: plural(scheduled, 'aviso programado', 'avisos programados'), onClick: () => { setTab('historial'); setQuery(''); setTypeFilter('todos'); setStatusFilter('fallido') }, active: tab === 'historial' && statusFilter === 'fallido' },
          { icon: Zap, tone: 'violet', label: 'Automatizaciones activas', value: `${activeRules.length}/${state.automationRules.length}`, hint: `${totalSent} envíos acumulados`, onClick: () => setTab('automatizaciones'), active: tab === 'automatizaciones' },
        ]}
      />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Tabs
            size="sm"
            active={tab}
            onChange={(value) => setTab(value as ReminderTab)}
            tabs={[
              { id: 'historial', label: 'Historial', count: state.notificationLogs.length, icon: Mail },
              { id: 'plantillas', label: 'Plantillas de correo', count: state.templates.length, icon: FileText },
              { id: 'automatizaciones', label: 'Reglas automáticas', count: state.automationRules.length, icon: Zap },
            ]}
          />
          {tab === 'historial' && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <SearchField value={query} onChange={setQuery} placeholder="Buscar destinatario o asunto…" className="w-full sm:w-56" inputClassName="!h-9 !text-[12px]" />
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as 'todos' | NotificationType)} className="field-select !h-9 w-full sm:w-[150px] !text-[12px]">
                <option value="todos">Todos los tipos</option>
                {NOTIFICATION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'todos' | NotificationLog['status'])} className="field-select !h-9 w-full sm:w-[135px] !text-[12px]">
                <option value="todos">Todo estado</option>
                {Object.entries(notifStatusMeta).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
              </select>
            </div>
          )}
        </div>

        {tab === 'historial' && (
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-[#fbfaf7] px-4 py-2">
              <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] font-medium text-muted">
                <span className="font-medium text-ink-soft">Entregados {delivered}</span>
                <span className="font-medium text-emerald-700">Abiertos {opened}</span>
                <span className="font-medium text-red-600">Fallidos {failed}</span>
                <span className="font-medium text-amber-700">Programados {scheduled}</span>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-[200px]">
                <Progress value={deliveryRate} tone="brand" className="h-1.5 flex-1" />
                <span className="text-[10.5px] font-semibold text-ink">{deliveryRate}%</span>
              </div>
            </div>
            <TableScroll>
              <table className="table-base table-compact table-dense min-w-[940px]">
                <thead>
                  <tr><th>Destinatario</th><th>Tipo de aviso</th><th>Asunto y plantilla</th><th>Estado</th><th>Fecha de envío</th><th>Acciones</th></tr>
                </thead>
                <tbody>
                  {logsPager.items.map((log) => {
                    const status = notifStatusMeta[log.status]
                    const tpl = state.templates.find((t) => t.id === log.templateId)
                    const patient = state.patients.find((p) => p.id === log.patientId)
                    return (
                      <tr key={log.id}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <Avatar name={log.recipientName} tone={patient?.avatarTone ?? 'teal'} size="sm" />
                            <div className="min-w-0">
                              {patient ? (
                                <button onClick={() => navigate(`/historias/${patient.id}`)} className="block max-w-[175px] truncate text-left text-[12px] font-semibold text-ink hover:text-brand-700">{log.recipientName}</button>
                              ) : <p className="max-w-[175px] truncate text-[12px] font-semibold text-ink">{log.recipientName}</p>}
                              <p className="max-w-[180px] truncate text-[10px] font-medium text-muted">{log.recipientEmail}</p>
                            </div>
                          </div>
                        </td>
                        <td><Pill tone={notifTypeTone[log.type]}>{log.type}</Pill></td>
                        <td>
                          <p className="max-w-[250px] truncate text-[12px] font-semibold text-ink">{log.subject}</p>
                          <p className="mt-0.5 text-[10.5px] font-semibold text-muted">{tpl?.name ?? 'Plantilla personalizada'}</p>
                        </td>
                        <td>
                          <Pill tone={status.tone}>{status.label}</Pill>
                          {log.status === 'fallido' && <p className="mt-1 text-[10px] font-extrabold text-red-600">Reintentar envío</p>}
                        </td>
                        <td className="whitespace-nowrap text-[12px] font-bold text-ink">{relativeDay(log.sentAt)}<span className="block text-[10.5px] font-semibold text-muted">{formatDateTime(log.sentAt)}</span></td>
                        <td>
                          <div className="flex items-center gap-1.5">
                            {log.patientId && log.templateId && (
                              <button onClick={() => resendFromLog(log, sendNotification)} className="btn-secondary btn-sm !px-2.5 !py-1.5"><Mail className="h-3.5 w-3.5" /> {log.status === 'programado' ? 'Enviar ahora' : 'Reenviar'}</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {logs.length === 0 && <EmptyState icon={Mail} title="Sin notificaciones que coincidan" description="Ajuste el buscador o los filtros de tipo y estado." action={<button className="btn-secondary" onClick={() => { setQuery(''); setTypeFilter('todos'); setStatusFilter('todos') }}>Limpiar filtros</button>} />}
            </TableScroll>
            {logs.length > 0 && <Pagination page={logsPager.page} totalPages={logsPager.totalPages} total={logsPager.total} from={logsPager.from} to={logsPager.to} onPageChange={logsPager.setPage} label="notificaciones" />}
          </>
        )}

        {tab === 'plantillas' && (
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto bg-[#fbfaf7] p-3.5">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.028em] text-ink">Plantillas de correo institucionales</h2>
                <p className="mt-0.5 text-[12px] text-muted">Personalice el asunto y el cuerpo. Las plantillas inactivas no se usan en envíos automáticos.</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10.5px] font-bold text-muted">Variables:</span>
                {TEMPLATE_VARS.map((v) => <span key={v} className="rounded-md border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-soft">{`{{${v}}}`}</span>)}
              </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {state.templates.map((tpl) => {
                const typeTone: Tone = notifTypeTone[tpl.type]
                return (
                  <article key={tpl.id} className={cn('card overflow-hidden transition', !tpl.active && 'bg-[#fcfbf8]')}>
                    <div className="flex items-start justify-between gap-3 border-b border-line-soft p-4">
                      <div className="flex items-start gap-3">
                        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border', toneSoft[typeTone])}><Mail className="h-[18px] w-[18px]" /></span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[14px] font-extrabold text-ink">{tpl.name}</h3>
                            <Pill tone={typeTone}>{tpl.type}</Pill>
                          </div>
                          <p className="mt-1 text-[10.5px] font-semibold text-muted">Actualizada {formatDate(tpl.updatedAt, 'long')}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Toggle checked={tpl.active} onChange={() => toggleTemplateActive(tpl.id)} label={`Activar plantilla ${tpl.name}`} />
                        <span className={cn('text-[9.5px] font-extrabold uppercase tracking-wider', tpl.active ? 'text-brand-700' : 'text-muted')}>{tpl.active ? 'Activa' : 'Inactiva'}</span>
                      </div>
                    </div>
                    <div className="p-4">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted">Asunto</p>
                      <p className="mt-1 text-[12.5px] font-extrabold leading-snug text-ink">{tpl.subject}</p>
                      <div className="mt-3 rounded-2xl border border-line bg-[#fbfaf7] p-3.5">
                        <p className="line-clamp-4 whitespace-pre-line text-[11.5px] leading-relaxed text-ink-soft">{tpl.body}</p>
                      </div>
                      <div className="mt-3.5 flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-semibold text-muted">Se usa en {plural(state.automationRules.filter((r) => r.templateId === tpl.id).length, 'regla automática', 'reglas automáticas')}</span>
                        <button onClick={() => setEditingTemplate(tpl)} className="btn-secondary btn-sm"><Pencil className="h-3.5 w-3.5" /> Editar plantilla</button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}

        {tab === 'automatizaciones' && (
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto bg-[#fbfaf7] p-3.5">
            <section className="relative mb-5 overflow-hidden rounded-[26px] bg-brand-900 p-5 text-white sm:p-6">
              <div className="bg-dots-soft pointer-events-none absolute inset-0 opacity-50" />
              <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                  <p className="inline-flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-coral-300"><Zap className="h-3.5 w-3.5" /> Motor de notificaciones</p>
                  <h2 className="mt-2 font-display text-[27px] font-bold leading-[1.1] tracking-[-0.035em]">Cada evento de la clínica activa <span className="text-coral-300">el aviso correcto.</span></h2>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-brand-100/70">Las reglas escuchan lo que ocurre en agenda, laboratorio y farmacia, eligen la plantilla y registran el envío en el historial.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-brand-100/80">
                  <span>Evento</span>
                  <ArrowRight className="h-3.5 w-3.5 text-coral-300" />
                  <span>Regla activa</span>
                  <ArrowRight className="h-3.5 w-3.5 text-coral-300" />
                  <span>Plantilla</span>
                  <ArrowRight className="h-3.5 w-3.5 text-coral-300" />
                  <span className="font-bold text-coral-300">Correo enviado</span>
                </div>
              </div>
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              {state.automationRules.map((rule) => {
                const tpl = state.templates.find((t) => t.id === rule.templateId)
                const tone: Tone = tpl ? notifTypeTone[tpl.type] : 'brand'
                const Icon = ruleIcons[rule.id] ?? BellRing
                return (
                  <article key={rule.id} className={cn('card p-5 transition', !rule.active && 'bg-[#fcfbf8]')}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border', rule.active ? toneSoft[tone] : 'border-line bg-[#f6f3ed] text-muted')}><Icon className="h-5 w-5" /></span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[14.5px] font-extrabold text-ink">{rule.name}</h3>
                            <Pill tone={rule.active ? 'brand' : 'neutral'}>{rule.active ? 'Activa' : 'Pausada'}</Pill>
                          </div>
                          <p className="mt-1 text-[12px] leading-relaxed text-muted">{rule.description}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <Toggle checked={rule.active} onChange={() => toggleAutomation(rule.id)} label={`Activar regla ${rule.name}`} />
                      </div>
                    </div>
                    <div className="mt-4 grid gap-2 rounded-2xl border border-line bg-[#fbfaf7] p-3.5 sm:grid-cols-3">
                      <div>
                        <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Disparador</p>
                        <p className="mt-1 text-[11.5px] font-bold leading-snug text-ink">{rule.trigger}</p>
                      </div>
                      <div>
                        <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Momento</p>
                        <p className="mt-1 text-[11.5px] font-bold leading-snug text-ink">{rule.timing}</p>
                      </div>
                      <div>
                        <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-muted">Plantilla</p>
                        <p className="mt-1 text-[11.5px] font-bold leading-snug text-ink">{tpl?.name ?? 'Sin plantilla'}</p>
                      </div>
                    </div>
                    <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-line-soft pt-3.5">
                      <span className="inline-flex items-center gap-2 text-[11.5px] font-semibold text-muted"><UserRound className="h-3.5 w-3.5 text-brand-600" /> {rule.sentCount} envíos acumulados en la clínica</span>
                      <button onClick={() => setTab('plantillas')} className="btn-secondary btn-sm">Ver plantilla <ArrowRight className="h-3.5 w-3.5" /></button>
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-white/60 px-4 py-3 text-[11.5px] font-semibold text-muted">
              <span className="inline-flex items-center gap-2"><Info className="h-3.5 w-3.5 text-brand-600" /> Todos los envíos quedan registrados en el historial de notificaciones.</span>
              <span>Central de citas: (01) 581-3115 · Cel. 903 208 962 / 997 557 064</span>
            </div>
          </div>
        )}
      </ModuleWorkspace>

      <ManualNotificationModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <TemplateEditModal template={editingTemplate} onClose={() => setEditingTemplate(null)} />
    </ModulePage>
  )
}
