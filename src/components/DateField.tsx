import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { addDays, cn, dateKey, formatDate, monthLong, parseDateKey } from '../lib/utils'

export type DateQuick = 'today' | 'tomorrow' | 'nextWeek' | 'sixMonths' | 'oneYear' | 'twoYears'

export interface DateFieldProps {
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
  invalid?: boolean
  clearable?: boolean
  min?: string
  max?: string
  quick?: DateQuick[]
  placeholder?: string
  ariaLabel?: string
  className?: string
  buttonClassName?: string
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MONTHS = Array.from({ length: 12 }, (_, index) => {
  const name = monthLong(index)
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`
})

const QUICK_META: Record<DateQuick, string> = {
  today: 'Hoy',
  tomorrow: 'Mañana',
  nextWeek: 'En 1 semana',
  sixMonths: 'En 6 meses',
  oneYear: 'En 1 año',
  twoYears: 'En 2 años',
}

const quickValue = (key: DateQuick) => {
  const today = dateKey()
  switch (key) {
    case 'today': return today
    case 'tomorrow': return addDays(today, 1)
    case 'nextWeek': return addDays(today, 7)
    case 'sixMonths': {
      const d = new Date()
      d.setMonth(d.getMonth() + 6)
      return dateKey(d)
    }
    case 'oneYear': {
      const d = new Date()
      d.setFullYear(d.getFullYear() + 1)
      return dateKey(d)
    }
    case 'twoYears': {
      const d = new Date()
      d.setFullYear(d.getFullYear() + 2)
      return dateKey(d)
    }
  }
}

interface PopupPosition {
  left: number
  width: number
  top?: number
  bottom?: number
}

export function DateField({
  value, onChange, required, disabled, invalid, clearable, min, max, quick = ['today'], placeholder = 'Seleccione una fecha',
  ariaLabel, className, buttonClassName,
}: DateFieldProps) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<PopupPosition | null>(null)
  const [view, setView] = useState(() => {
    const base = value ? new Date(`${value}T00:00:00`) : new Date()
    return { year: base.getFullYear(), month: base.getMonth() }
  })
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const today = dateKey()
  const currentYear = new Date().getFullYear()
  const years = useMemo(() => Array.from({ length: 126 }, (_, index) => currentYear + 15 - index), [currentYear])

  const isDisabled = useCallback((key: string) => (!!min && key < min) || (!!max && key > max), [min, max])

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(Math.max(rect.width, 316), 360)
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8)
    const spaceBelow = window.innerHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const openAbove = spaceBelow < 390 && spaceAbove > spaceBelow
    setPos(openAbove
      ? { left, width, bottom: window.innerHeight - rect.top + 6 }
      : { left, width, top: rect.bottom + 6 })
  }, [])

  useEffect(() => {
    if (!open) return
    const base = value ? new Date(`${value}T00:00:00`) : new Date()
    setView({ year: base.getFullYear(), month: base.getMonth() })
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, value, updatePosition])

  useEffect(() => {
    if (!open || !pos) return
    const frame = requestAnimationFrame(() => panelRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open, pos])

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
    if (restoreFocus) triggerRef.current?.focus()
  }

  const selectDate = (key: string) => {
    if (isDisabled(key)) return
    onChange(key)
    close()
  }

  const shiftMonth = (direction: 1 | -1) => {
    setView((prev) => {
      const next = new Date(prev.year, prev.month + direction, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  const cells = useMemo(() => {
    const first = new Date(view.year, view.month, 1)
    const offset = (first.getDay() + 6) % 7
    const start = new Date(view.year, view.month, 1 - offset)
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
      return { key: dateKey(date), date, inMonth: date.getMonth() === view.month }
    })
  }, [view])

  const quickOptions = useMemo(() => {
    return quick
      .map((key) => ({ key, label: QUICK_META[key], value: quickValue(key) }))
      .filter((option) => !isDisabled(option.value))
  }, [quick, isDisabled])

  const selectedLabel = value ? formatDate(parseDateKey(value), 'medium') : ''

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="sr-only"
        />
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-label={ariaLabel ? `${ariaLabel}: ${selectedLabel || placeholder}` : placeholder}
        className={cn(
          'date-field-trigger relative flex h-10 w-full items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 text-left text-sm font-medium text-ink outline-none transition hover:border-brand-200 focus-visible:border-brand-500 focus-visible:ring-4 focus-visible:ring-brand-500/10 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted',
          clearable && value ? 'pr-14' : 'pr-9',
          open && 'border-brand-400 ring-4 ring-brand-500/10',
          buttonClassName,
        )}
      >
        <CalendarDays className="h-4 w-4 shrink-0 text-brand-600" />
        <span className={cn('min-w-0 flex-1 truncate', !value && 'font-normal text-muted/65')}>
          {value ? selectedLabel : placeholder}
        </span>
        <ChevronDown className={cn('pointer-events-none absolute right-3 h-4 w-4 shrink-0 text-muted transition-transform duration-150', open && 'rotate-180')} />
      </button>
      {clearable && value && !disabled && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-8 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
          aria-label="Limpiar fecha"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && pos && createPortal(
        <div
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-label={ariaLabel ?? 'Seleccionar fecha'}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              close()
            }
          }}
          className="fixed z-[95] overflow-hidden rounded-2xl border border-line bg-white shadow-float outline-none animate-scale-in"
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, width: pos.width }}
        >
          <div className="flex items-center justify-between gap-1 border-b border-line-soft px-2.5 py-2.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-900"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
              <select
                value={view.month}
                onChange={(e) => setView((prev) => ({ ...prev, month: Number(e.target.value) }))}
                aria-label="Mes"
                className="field-select !h-8 !w-auto !pl-2.5 !pr-7 !text-[12px]"
              >
                {MONTHS.map((month, index) => <option key={month} value={index}>{month}</option>)}
              </select>
              <select
                value={view.year}
                onChange={(e) => setView((prev) => ({ ...prev, year: Number(e.target.value) }))}
                aria-label="Año"
                className="field-select !h-8 !w-auto !pl-2.5 !pr-7 !text-[12px]"
              >
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-900"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="px-2.5 pb-2 pt-2">
            <div className="grid grid-cols-7 gap-1">
              {WEEKDAYS.map((day) => (
                <span key={day} className="flex h-6 items-center justify-center text-[9.5px] font-bold uppercase tracking-[0.08em] text-muted">{day}</span>
              ))}
              {cells.map((cell) => {
                const selected = cell.key === value
                const isToday = cell.key === today
                const disabledDay = isDisabled(cell.key)
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={disabledDay}
                    onClick={() => selectDate(cell.key)}
                    aria-pressed={selected}
                    aria-label={formatDate(cell.date, 'long')}
                    className={cn(
                      'flex h-8 w-full items-center justify-center rounded-lg text-[11.5px] font-semibold transition-colors',
                      selected
                        ? 'bg-brand-900 text-white shadow-sm'
                        : isToday
                          ? 'bg-coral-50 text-coral-700 hover:bg-coral-100'
                          : cell.inMonth ? 'text-ink-soft hover:bg-brand-50' : 'text-muted/45 hover:bg-brand-50/60',
                      disabledDay && 'pointer-events-none opacity-30',
                    )}
                  >
                    {cell.date.getDate()}
                  </button>
                )
              })}
            </div>
          </div>

          {quickOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-line-soft bg-[#fbfaf6] px-3 py-2.5">
              {quickOptions.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => selectDate(option.value)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-[10.5px] font-semibold transition',
                    value === option.value
                      ? 'border-brand-700 bg-brand-900 text-white'
                      : 'border-line bg-white text-ink-soft hover:border-brand-200 hover:bg-brand-50 hover:text-brand-900',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>,
        document.body,
      )}
    </div>
  )
}
