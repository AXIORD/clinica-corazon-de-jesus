import { useMemo, useState } from 'react'
import { Activity, AlertTriangle, Clock, RefreshCw, ScrollText, Search } from 'lucide-react'
import type { AuditEvent, AuditModule, AuditSeverity, SessionUser } from '../services/contracts'
import { useServiceQuery } from '../services/hooks'
import { DateField } from '../components/DateField'
import { EmptyState, Pill, SearchField } from '../components/ui'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll, type KpiItem } from '../components/Module'
import { usePagination } from '../lib/usePagination'
import { cn, dateKey, formatDate, formatTime } from '../lib/utils'
import type { Tone } from '../lib/tone'

const FALLBACK_USER: SessionUser = { id: 'u-1', name: 'Dra. Valeria Quispe', role: 'Directora médica', documentId: 'CMP 42871' }

const MODULE_TONE: Record<AuditModule, Tone> = {
  Emergencia: 'coral',
  Caja: 'brand',
  Comprobantes: 'brand',
  Coberturas: 'teal',
  Auditoría: 'violet',
  Hospitalización: 'blue',
  Cuentas: 'amber',
  Farmacia: 'green',
  Laboratorio: 'blue',
  Agenda: 'violet',
  Pacientes: 'teal',
  Altas: 'green',
  Evoluciones: 'brand',
  Enfermería: 'coral',
  Sistema: 'neutral',
}

const SEVERITY_META: Record<AuditSeverity, { label: string; tone: Tone; short: string }> = {
  info: { label: 'Informativo', tone: 'neutral', short: 'Info' },
  advertencia: { label: 'Advertencia', tone: 'amber', short: 'Advertencia' },
  crítica: { label: 'Crítica', tone: 'red', short: 'Crítica' },
}

const SEVERITIES: AuditSeverity[] = ['info', 'advertencia', 'crítica']

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const EMPTY_EVENTS: AuditEvent[] = []

export function Audit() {
  const { data: events, loading, error, reload } = useServiceQuery((svc) => svc.audit.listEvents(), EMPTY_EVENTS)
  const { data: user } = useServiceQuery((svc) => svc.session.getCurrentUser(), FALLBACK_USER)

  const [query, setQuery] = useState('')
  const [moduleFilter, setModuleFilter] = useState<'todos' | AuditModule>('todos')
  const [severityFilter, setSeverityFilter] = useState<'todos' | AuditSeverity>('todos')
  const [dateFilter, setDateFilter] = useState('')

  const todayKey = dateKey()
  const todayEvents = useMemo(() => events.filter((event) => dateKey(event.date) === todayKey), [events, todayKey])
  const criticalEvents = useMemo(() => events.filter((event) => event.severity === 'crítica'), [events])
  const warningEvents = useMemo(() => events.filter((event) => event.severity === 'advertencia'), [events])
  const moduleOptions = useMemo(
    () => Array.from(new Set(events.map((event) => event.module))).sort((a, b) => a.localeCompare(b, 'es')),
    [events],
  )

  const rows = useMemo(() => {
    const q = normalize(query.trim())
    return events
      .filter((event) => {
        if (moduleFilter !== 'todos' && event.module !== moduleFilter) return false
        if (severityFilter !== 'todos' && event.severity !== severityFilter) return false
        if (dateFilter && dateKey(event.date) !== dateFilter) return false
        if (!q) return true
        return normalize(`${event.action} ${event.entity} ${event.detail} ${event.userName} ${event.userRole} ${event.module} ${event.entityId ?? ''}`).includes(q)
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [events, query, moduleFilter, severityFilter, dateFilter])

  const pager = usePagination(rows, 10, `${query}|${moduleFilter}|${severityFilter}|${dateFilter}`)
  const hasFilters = query.trim() !== '' || moduleFilter !== 'todos' || severityFilter !== 'todos' || dateFilter !== ''

  const clearFilters = () => {
    setQuery('')
    setModuleFilter('todos')
    setSeverityFilter('todos')
    setDateFilter('')
  }

  const kpis: KpiItem[] = [
    { icon: ScrollText, tone: 'brand', label: 'Eventos registrados', value: events.length, hint: `${todayEvents.length} de hoy` },
    { icon: Activity, tone: 'blue', label: 'Módulos con actividad', value: moduleOptions.length, hint: 'en la bitácora' },
    { icon: AlertTriangle, tone: 'amber', label: 'Eventos críticos', value: criticalEvents.length, hint: `${warningEvents.length} advertencias` },
    { icon: Clock, tone: 'teal', label: 'Eventos de hoy', value: todayEvents.length, hint: 'del día' },
  ]

  return (
    <ModulePage>
      <ModuleHeader
        title="Auditoría"
        description="Bitácora de acciones, cambios de estado y eventos del sistema."
        actions={
          <button className="btn-secondary" onClick={reload} disabled={loading}>
            <RefreshCw className={cn('h-4 w-4 motion-reduce:animate-none', loading && 'animate-spin')} /> Actualizar
          </button>
        }
      />

      <KpiStrip items={kpis} />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <p className="hidden truncate text-[11px] font-medium text-muted xl:block" title={`Sesión: ${user.name} · ${user.role}${user.documentId ? ` · ${user.documentId}` : ''}`}>
            Sesión: <span className="font-semibold text-ink-soft">{user.name}</span> · {user.role}
          </p>
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1.5">
            <SearchField value={query} onChange={setQuery} placeholder="Buscar en la bitácora…" className="w-full sm:w-56" inputClassName="!h-9 !text-[12px]" />
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value as 'todos' | AuditModule)}
              className="field-select !h-9 w-full sm:w-[160px] !text-[12px]"
              aria-label="Filtrar por módulo"
            >
              <option value="todos">Todos los módulos</option>
              {moduleOptions.map((module) => <option key={module} value={module}>{module}</option>)}
            </select>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'todos' | AuditSeverity)}
              className="field-select !h-9 w-full sm:w-[165px] !text-[12px]"
              aria-label="Filtrar por severidad"
            >
              <option value="todos">Severidad: todas</option>
              {SEVERITIES.map((severity) => <option key={severity} value={severity}>{SEVERITY_META[severity].label}</option>)}
            </select>
            <DateField
              value={dateFilter}
              onChange={setDateFilter}
              clearable
              placeholder="Fecha: todas"
              ariaLabel="Filtrar por fecha"
              quick={['today']}
              className="w-full sm:w-[152px]"
              buttonClassName="!h-9 !text-[12px]"
            />
          </div>
        </div>

        {error && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-coral-100 bg-coral-50 px-4 py-2 text-[12px] font-semibold text-coral-700">
            <span>{error}</span>
            <button className="btn-secondary btn-sm" onClick={reload}>Reintentar</button>
          </div>
        )}

        <TableScroll>
          {rows.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Sin eventos que coincidan"
              description={events.length === 0 ? 'Aún no se han registrado acciones en la bitácora.' : 'Ajuste el buscador, el módulo, la severidad o la fecha para ver otros eventos.'}
              action={hasFilters ? <button className="btn-secondary" onClick={clearFilters}>Limpiar filtros</button> : undefined}
            />
          ) : (
            <table className="table-base table-compact table-dense w-full table-fixed min-w-[820px] lg:min-w-0">
              <thead>
                <tr>
                  <th className="w-[12%]">Fecha y hora</th>
                  <th className="w-[11%]">Módulo</th>
                  <th className="w-[15%]">Usuario</th>
                  <th className="w-[23%]">Acción y entidad</th>
                  <th className="w-[29%]">Detalle</th>
                  <th className="w-[10%]">Severidad</th>
                </tr>
              </thead>
              <tbody>
                {pager.items.map((event) => {
                  const severity = SEVERITY_META[event.severity]
                  return (
                    <tr key={event.id}>
                      <td className="overflow-hidden">
                        <p className="whitespace-nowrap text-[12px] font-bold text-ink">{formatDate(event.date, 'short')}</p>
                        <p className="mt-0.5 whitespace-nowrap text-[10.5px] font-semibold text-muted">{formatTime(event.date)}</p>
                      </td>
                      <td className="overflow-hidden">
                        <Pill tone={MODULE_TONE[event.module] ?? 'neutral'}>{event.module}</Pill>
                      </td>
                      <td className="overflow-hidden">
                        <p className="truncate text-[12px] font-semibold text-ink">{event.userName}</p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">{event.userRole}</p>
                      </td>
                      <td className="overflow-hidden">
                        <p className="truncate text-[12px] font-bold text-ink" title={event.action}>{event.action}</p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted" title={event.entity}>{event.entity}</p>
                      </td>
                      <td className="overflow-hidden">
                        <p className="line-clamp-2 text-[11.5px] font-medium leading-snug text-ink-soft" title={event.detail}>{event.detail}</p>
                      </td>
                      <td className="overflow-hidden">
                        <Pill tone={severity.tone}>{severity.short}</Pill>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </TableScroll>

        {rows.length > 0 && (
          <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} from={pager.from} to={pager.to} onPageChange={pager.setPage} label="eventos" />
        )}
      </ModuleWorkspace>
    </ModulePage>
  )
}
