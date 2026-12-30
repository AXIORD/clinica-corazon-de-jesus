import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, BedDouble, BookUser, CalendarDays, CornerDownLeft, FlaskConical, Search, Stethoscope, X, type LucideIcon,
} from 'lucide-react'
import { useClinic } from '../../store/ClinicContext'
import { navItems } from '../../lib/nav'
import { ageLabel, cn } from '../../lib/utils'
import { Avatar } from '../ui'

interface Entry {
  id: string
  group: string
  label: string
  sub: string
  to: string
  icon?: LucideIcon
  avatarName?: string
  avatarTone?: string
  badge?: string
}

const quickActions: Entry[] = [
  { id: 'qa-admit', group: 'Acciones rápidas', label: 'Registrar nuevo ingreso hospitalario', sub: 'Hospitalización · asignar cama', to: '/hospitalizacion?nuevo=1', icon: BedDouble },
  { id: 'qa-appt', group: 'Acciones rápidas', label: 'Agendar una nueva cita', sub: 'Agenda · disponibilidad médica', to: '/agenda?nueva=1', icon: CalendarDays },
  { id: 'qa-evo', group: 'Acciones rápidas', label: 'Registrar evolución médica', sub: 'Evoluciones · nota clínica', to: '/evoluciones?nueva=1', icon: Stethoscope },
  { id: 'qa-lab', group: 'Acciones rápidas', label: 'Crear solicitud de laboratorio', sub: 'Laboratorio · nuevo examen', to: '/laboratorio?nueva=1', icon: FlaskConical },
  { id: 'qa-patient', group: 'Acciones rápidas', label: 'Registrar un nuevo paciente', sub: 'Historias clínicas · admisión', to: '/historias?nuevo=1', icon: BookUser },
]

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useClinic()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      window.setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  const entries = useMemo<Entry[]>(() => {
    const q = query.trim().toLowerCase()
    const actions = quickActions.filter((a) => !q || `${a.label} ${a.sub}`.toLowerCase().includes(q))
    const patients: Entry[] = state.patients
      .filter((p) => !q || `${p.name} ${p.dni} ${p.historyNumber}`.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
      .slice(0, 6)
      .map((p) => ({
        id: `patient-${p.id}`, group: 'Pacientes', label: p.name,
        sub: `${p.historyNumber} · DNI ${p.dni} · ${ageLabel(p.birthDate)} · ${p.insurer}`,
        to: `/historias/${p.id}`, avatarName: p.name, avatarTone: p.avatarTone,
      }))
    const modules: Entry[] = navItems
      .filter((item) => item.to !== '/' && (!q || `${item.label} ${item.description} ${item.keywords}`.toLowerCase().includes(q)))
      .slice(0, q ? 5 : 0)
      .map((item) => ({ id: `module-${item.to}`, group: 'Módulos del sistema', label: item.label, sub: item.description, to: item.to, icon: item.icon }))
    return [...actions, ...patients, ...modules]
  }, [query, state.patients])

  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  if (!open) return null

  const go = (entry: Entry | undefined) => {
    if (!entry) return
    navigate(entry.to)
    onClose()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((prev) => Math.min(prev + 1, entries.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(entries[active])
    }
  }

  let lastGroup = ''

  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-center px-4 pt-[8vh] sm:pt-[11vh]">
      <div className="absolute inset-0 bg-brand-950/50 backdrop-blur-[3px] animate-fade-in" onClick={onClose} />
      <div className="relative h-fit w-full max-w-2xl overflow-hidden rounded-[26px] bg-white shadow-float animate-scale-in" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-brand-600" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar paciente, módulo o acción…"
            className="h-8 flex-1 bg-transparent text-[15px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-muted/60"
          />
          <button onClick={onClose} className="rounded-lg border border-line px-2 py-1 text-[10px] font-bold text-muted hover:bg-canvas">ESC</button>
        </div>
        <div ref={listRef} className="max-h-[58vh] overflow-y-auto px-2.5 py-3">
          {entries.length === 0 && (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-muted">
                <Search className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-extrabold text-ink">Sin resultados para “{query}”</p>
              <p className="mt-1 text-[12.5px] text-muted">Pruebe con el nombre de un paciente, su DNI o el nombre de un módulo.</p>
            </div>
          )}
          {entries.map((entry, index) => {
            const showGroup = entry.group !== lastGroup
            lastGroup = entry.group
            const Icon = entry.icon
            const isActive = index === active
            return (
              <div key={entry.id}>
                {showGroup && (
                  <div className="px-3 pb-1.5 pt-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted first:pt-0">{entry.group}</div>
                )}
                <button
                  data-index={index}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(entry)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors',
                    isActive ? 'bg-brand-50' : 'hover:bg-[#f8f6f1]',
                  )}
                >
                  {entry.avatarName ? (
                    <Avatar name={entry.avatarName} tone={entry.avatarTone} size="md" />
                  ) : Icon ? (
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', isActive ? 'bg-brand-900 text-white' : 'bg-[#f2eee6] text-ink-soft')}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-bold text-ink">{entry.label}</span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-muted">{entry.sub}</span>
                  </span>
                  {isActive ? (
                    <span className="hidden items-center gap-1 text-[10.5px] font-bold text-brand-600 sm:inline-flex">
                      Abrir <CornerDownLeft className="h-3 w-3" />
                    </span>
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted/50" />
                  )}
                </button>
              </div>
            )
          })}
        </div>
        <div className="flex items-center justify-between border-t border-line-soft bg-[#fbfaf6] px-5 py-3 text-[11px] font-semibold text-muted">
          <div className="flex items-center gap-3">
            <span><kbd className="rounded border border-line bg-white px-1.5 py-0.5 font-sans">↑</kbd> <kbd className="rounded border border-line bg-white px-1.5 py-0.5 font-sans">↓</kbd> navegar</span>
            <span><kbd className="rounded border border-line bg-white px-1.5 py-0.5 font-sans">↵</kbd> abrir</span>
          </div>
          <span className="hidden items-center gap-1.5 sm:flex"><X className="h-3 w-3" /> Esc para cerrar</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
