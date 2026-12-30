import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import type { Patient } from '../types'
import { ageLabel, cn } from '../lib/utils'
import { Avatar } from './ui'

export interface SearchOption {
  value: string
  label: string
  sublabel?: string
  searchText?: string
  leading?: ReactNode
  disabled?: boolean
}

export interface SearchSelectProps {
  value: string
  onChange: (value: string) => void
  options: SearchOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  required?: boolean
  disabled?: boolean
  clearable?: boolean
  invalid?: boolean
  className?: string
  buttonClassName?: string
  size?: 'md' | 'sm'
  ariaLabel?: string
  pageSize?: number
  sort?: boolean
}

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

interface PopupPosition {
  left: number
  width: number
  top?: number
  bottom?: number
  maxHeight: number
}

export function SearchSelect({
  value, onChange, options, placeholder = 'Seleccione…', searchPlaceholder = 'Buscar…', emptyMessage = 'Sin resultados',
  required, disabled, clearable, invalid, className, buttonClassName, size = 'md', ariaLabel, pageSize = 10, sort = true,
}: SearchSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [active, setActive] = useState(0)
  const [pos, setPos] = useState<PopupPosition | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const selected = useMemo(() => options.find((option) => option.value === value), [options, value])

  const sorted = useMemo(() => {
    if (!sort) return options
    return [...options].sort((a, b) => a.label.localeCompare(b.label, 'es', { sensitivity: 'base' }))
  }, [options, sort])

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return sorted
    return sorted.filter((option) => normalize(`${option.searchText ?? ''} ${option.label} ${option.sublabel ?? ''}`).includes(q))
  }, [sorted, query])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * pageSize
  const pageItems = filtered.slice(start, start + pageSize)
  const from = filtered.length === 0 ? 0 : start + 1
  const to = Math.min(start + pageSize, filtered.length)

  useEffect(() => {
    setPage(1)
    setActive(0)
  }, [query, open])

  useEffect(() => {
    if (page !== safePage) setPage(safePage)
  }, [page, safePage])

  useEffect(() => {
    if (!open || !pos) return
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open, pos])

  useEffect(() => {
    if (!open) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active, open, safePage])

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(Math.max(rect.width, 300), window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8)
    const spaceBelow = window.innerHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const openAbove = spaceBelow < 350 && spaceAbove > spaceBelow
    const maxHeight = Math.max(220, Math.min(560, (openAbove ? spaceAbove : spaceBelow) - 4))
    setPos(openAbove
      ? { left, width, bottom: window.innerHeight - rect.top + 6, maxHeight }
      : { left, width, top: rect.bottom + 6, maxHeight })
  }, [])

  useEffect(() => {
    if (!open) return
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (wrapperRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const close = (restoreFocus = true) => {
    setOpen(false)
    setQuery('')
    if (restoreFocus) triggerRef.current?.focus()
  }

  const selectOption = (option: SearchOption | undefined) => {
    if (!option || option.disabled) return
    onChange(option.value)
    close()
  }

  const move = (direction: 1 | -1) => {
    if (pageItems.length === 0) return
    const next = active + direction
    if (next >= 0 && next < pageItems.length) {
      setActive(next)
      return
    }
    if (next < 0 && safePage > 1) {
      setPage(safePage - 1)
      setActive(pageSize - 1)
      return
    }
    if (next >= pageItems.length && safePage < totalPages) {
      setPage(safePage + 1)
      setActive(0)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      move(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      move(-1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      selectOption(pageItems[active] ?? pageItems.find((option) => !option.disabled))
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'Tab') {
      setOpen(false)
      setQuery('')
      triggerRef.current?.focus()
    }
  }

  const setPageAndReset = (nextPage: number) => {
    setPage(Math.min(Math.max(1, nextPage), totalPages))
    setActive(0)
  }

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      {required && (
        <select
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
        >
          <option value="">{placeholder}</option>
          {value && <option value={value}>{selected?.label ?? value}</option>}
        </select>
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-label={selected ? `${ariaLabel ?? placeholder}: ${selected.label}` : ariaLabel ?? placeholder}
        className={cn(
          'search-select-trigger relative flex w-full items-center gap-2 rounded-xl border border-line bg-white text-left font-medium text-ink outline-none transition hover:border-brand-200 focus-visible:border-brand-500 focus-visible:ring-4 focus-visible:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted',
          size === 'sm' ? 'h-8 px-2 text-[11px]' : 'h-10 px-3.5 text-sm',
          clearable && value ? 'pr-14' : 'pr-9',
          open && 'border-brand-400 ring-4 ring-brand-500/10',
          buttonClassName,
        )}
      >
        {selected?.leading && <span className="shrink-0">{selected.leading}</span>}
        <span className={cn('min-w-0 flex-1 truncate', !selected && 'font-normal text-muted/65')}>
          {selected ? selected.label : placeholder}
        </span>
        {selected?.sublabel && size === 'md' && (
          <span className="hidden max-w-[38%] shrink-0 truncate text-[10.5px] font-normal text-muted xl:inline">{selected.sublabel}</span>
        )}
        <ChevronDown className={cn('pointer-events-none absolute right-3 h-4 w-4 shrink-0 text-muted transition-transform duration-150', open && 'rotate-180')} />
      </button>
      {clearable && value && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-8 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
          aria-label="Limpiar selección"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && pos && createPortal(
        <div
          ref={panelRef}
          className="fixed z-[95] flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-float animate-scale-in"
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: pos.width, maxHeight: pos.maxHeight }}
          onKeyDown={onKeyDown}
        >
          <div className="shrink-0 border-b border-line-soft p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-9 w-full rounded-xl border border-line bg-[#fbfaf6] pl-9 pr-8 text-[12px] font-medium text-ink outline-none placeholder:font-normal placeholder:text-muted/55 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
              />
              {query && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-white hover:text-ink"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto p-1.5" role="listbox" aria-label={ariaLabel ?? placeholder}>
            {pageItems.length === 0 ? (
              <div className="px-4 py-7 text-center">
                <p className="text-[12px] font-semibold text-ink">Sin coincidencias</p>
                <p className="mt-1 text-[11px] text-muted">{emptyMessage}</p>
              </div>
            ) : pageItems.map((option, index) => {
              const isSelected = option.value === value
              const isActive = index === active
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  disabled={option.disabled}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => selectOption(option)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
                    isActive && 'bg-brand-50/80',
                    option.disabled && 'pointer-events-none opacity-40',
                  )}
                >
                  {option.leading && <span className="shrink-0">{option.leading}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold leading-tight text-ink">{option.label}</span>
                    {option.sublabel && <span className="mt-0.5 block truncate text-[10.5px] font-medium leading-tight text-muted">{option.sublabel}</span>}
                  </span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-brand-700" strokeWidth={2.6} />}
                </button>
              )
            })}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line-soft bg-[#fbfaf6] px-3 py-2">
            <p className="text-[10.5px] font-medium text-muted">
              {filtered.length === 0 ? '0 resultados' : <><span className="font-semibold text-ink-soft">{from}–{to}</span> de <span className="font-semibold text-ink-soft">{filtered.length}</span></>}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setPageAndReset(safePage - 1)}
                disabled={safePage <= 1}
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition hover:border-brand-200 hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-35"
                aria-label="Página anterior"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-8 text-center text-[10.5px] font-semibold text-ink-soft">{safePage}/{totalPages}</span>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setPageAndReset(safePage + 1)}
                disabled={safePage >= totalPages}
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition hover:border-brand-200 hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-35"
                aria-label="Página siguiente"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}

/** Patient picker with search + alphabetical order + pagination (10 per page). */
export function PatientSearchSelect({
  patients, value, onChange, subtitle, hospitalizedIds, ...rest
}: Omit<SearchSelectProps, 'options' | 'searchPlaceholder'> & {
  patients: Patient[]
  subtitle?: (patient: Patient) => string
  hospitalizedIds?: Set<string>
}) {
  const options = useMemo<SearchOption[]>(() => patients.map((patient) => ({
    value: patient.id,
    label: patient.name,
    sublabel: subtitle
      ? subtitle(patient)
      : `${patient.historyNumber} · DNI ${patient.dni} · ${ageLabel(patient.birthDate)} · ${patient.insurer}${hospitalizedIds?.has(patient.id) ? ' · Hospitalizado' : ''}`,
    searchText: `${patient.name} ${patient.dni} ${patient.historyNumber} ${patient.phone} ${patient.email}`,
    leading: <Avatar name={patient.name} tone={patient.avatarTone} size="xs" />,
  })), [patients, subtitle, hospitalizedIds])

  return (
    <SearchSelect
      {...rest}
      value={value}
      onChange={onChange}
      options={options}
      placeholder={rest.placeholder ?? 'Seleccione un paciente…'}
      searchPlaceholder="Buscar por nombre, DNI, historia o teléfono…"
      emptyMessage="Pruebe con otro nombre, DNI o número de historia."
      ariaLabel={rest.ariaLabel ?? 'Paciente'}
    />
  )
}
