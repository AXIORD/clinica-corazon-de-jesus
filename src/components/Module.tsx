import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { cn } from '../lib/utils'
import type { Tone } from '../lib/tone'
import { toneSoft } from './ui'

/** Full-height page frame on desktop: header zone (≤20%) + module workspace (≥80%). */
export function ModulePage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-3 lg:min-h-0 lg:flex-1 lg:overflow-hidden', className)}>{children}</div>
}

export interface KpiItem {
  icon: LucideIcon
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: Tone
  onClick?: () => void
  active?: boolean
}

const KPI_COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-2 lg:grid-cols-5',
}

/** Single-row metric bar that replaces large KPI cards to keep the header zone under 20% of the viewport. */
export function KpiStrip({ items, className }: { items: KpiItem[]; className?: string }) {
  return (
    <div className={cn('card shrink-0 overflow-hidden', className)}>
      <div className={cn('grid gap-px bg-line-soft', KPI_COLS[items.length] ?? 'grid-cols-2 lg:grid-cols-4')}>
        {items.map((item) => {
          const Icon = item.icon
          const tone = item.tone ?? 'brand'
          const Wrapper = item.onClick ? 'button' : 'div'
          return (
            <Wrapper
              key={item.label}
              type={item.onClick ? 'button' : undefined}
              onClick={item.onClick}
              className={cn(
                'flex min-w-0 items-center gap-2.5 bg-white px-3.5 py-2.5 text-left transition-colors',
                item.onClick && 'hover:bg-brand-50/50',
                item.active && 'bg-brand-50/70',
              )}
            >
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border', toneSoft[tone])}>
                <Icon className="h-4 w-4" strokeWidth={2.1} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10.5px] font-medium leading-tight text-muted">{item.label}</span>
                <span className="mt-0.5 flex min-w-0 items-baseline gap-1.5">
                  <span className="font-display text-[19px] font-bold leading-none tracking-[-0.035em] text-ink">{item.value}</span>
                  {item.hint && <span className="truncate text-[10px] font-medium leading-tight text-muted">{item.hint}</span>}
                </span>
              </span>
            </Wrapper>
          )
        })}
      </div>
    </div>
  )
}

/** Single module header: title + one short context line + primary actions. */
export function ModuleHeader({ title, description, actions, kpis }: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  kpis?: KpiItem[]
}) {
  return (
    <div className="flex shrink-0 flex-col gap-2.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[23px] font-bold leading-[1.12] tracking-[-0.04em] text-ink sm:text-[26px]">{title}</h1>
          {description && <p className="mt-0.5 truncate text-[12px] font-medium text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {kpis && kpis.length > 0 && <KpiStrip items={kpis} />}
    </div>
  )
}

/** Workspace card that fills the 80% zone and scrolls internally, never the page. */
export function ModuleWorkspace({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('card flex min-h-0 flex-1 flex-col overflow-hidden', className)}>{children}</section>
}

/**
 * Full-height table scroller. On desktop, rows are sized to 1/10 of the table body
 * so a full page of 10 fills the workspace evenly; with fewer rows they keep their
 * slot height instead of stretching.
 */
export function TableScroll({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    const measure = () => {
      frame = 0
      const table = el.querySelector('table')
      const head = table?.tHead
      if (!table || !head) {
        el.style.removeProperty('--slot-h')
        return
      }
      // 1px safety margin avoids a 1px overflow (and a needless vertical scrollbar) from collapsed borders.
      const available = el.clientHeight - head.offsetHeight - 1
      if (available > 0) {
        const slot = Math.floor((available / 10) * 100) / 100
        const next = `${Math.max(36, slot)}px`
        if (el.style.getPropertyValue('--slot-h') !== next) el.style.setProperty('--slot-h', next)
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const mo = new MutationObserver(schedule)
    mo.observe(el, { childList: true, subtree: true })
    window.addEventListener('resize', schedule)
    if (document.fonts?.ready) document.fonts.ready.then(schedule).catch(() => {})
    schedule()
    return () => {
      if (frame) cancelAnimationFrame(frame)
      mo.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [])

  return (
    <div ref={ref} className={cn('scroll-area table-slots min-h-0 flex-1 overflow-auto', className)}>
      {children}
    </div>
  )
}

/**
 * Vertical list scroller with 10 equal slots on desktop. Used for card-style lists
 * (e.g. the patient selector in Enfermería): 10 items fill the area, fewer items
 * keep their slot height and do not stretch.
 */
export function SlotList({ children, className, count = 10, gap = 0 }: {
  children: ReactNode
  className?: string
  count?: number
  gap?: number
}) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    const measure = () => {
      frame = 0
      const cs = getComputedStyle(el)
      const padding = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
      const available = el.clientHeight - padding - gap * (count - 1)
      if (available > 0) {
        const slot = Math.floor((available / count) * 100) / 100
        const next = `${Math.max(34, slot)}px`
        if (el.style.getPropertyValue('--slot-h') !== next) el.style.setProperty('--slot-h', next)
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const mo = new MutationObserver(schedule)
    mo.observe(el, { childList: true, subtree: true })
    window.addEventListener('resize', schedule)
    if (document.fonts?.ready) document.fonts.ready.then(schedule).catch(() => {})
    schedule()
    return () => {
      if (frame) cancelAnimationFrame(frame)
      mo.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [count, gap])

  return (
    <div ref={ref} className={cn('scroll-area slot-list min-h-0 flex-1 overflow-y-auto', className)} style={{ gap }}>
      {children}
    </div>
  )
}

/** Standard 10-per-page footer for tables, lists and transactional modules. */
export function Pagination({ page, totalPages, total, from, to, onPageChange, label = 'registros', compact = false }: {
  page: number
  totalPages: number
  total: number
  from: number
  to: number
  onPageChange: (page: number) => void
  label?: string
  compact?: boolean
}) {
  const nums = Array.from({ length: totalPages }, (_, i) => i + 1).filter((n) => n === 1 || n === totalPages || Math.abs(n - page) <= 1)
  const items: (number | '...')[] = []
  nums.forEach((n, index) => {
    if (index > 0 && n - nums[index - 1] > 1) items.push('...')
    items.push(n)
  })

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line-soft bg-[#fbfaf6] px-4 py-2">
      <p className="text-[11px] font-medium text-muted">
        {compact ? (
          <><span className="font-semibold text-ink-soft">{from}–{to}</span> de <span className="font-semibold text-ink-soft">{total}</span></>
        ) : (
          <>Mostrando <span className="font-semibold text-ink-soft">{from}–{to}</span> de <span className="font-semibold text-ink-soft">{total}</span> {label}</>
        )}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition hover:border-brand-200 hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-35"
          aria-label="Página anterior"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {items.map((item, index) => item === '...' ? (
          <span key={`dots-${index}`} className="px-1 text-[11px] font-semibold text-muted">…</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={cn(
              'h-7 min-w-7 rounded-lg border px-1.5 text-[11px] font-semibold transition',
              item === page ? 'border-brand-900 bg-brand-900 text-white' : 'border-line bg-white text-ink-soft hover:border-brand-200 hover:bg-brand-50',
            )}
            aria-label={`Página ${item}`}
            aria-current={item === page ? 'page' : undefined}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-ink-soft transition hover:border-brand-200 hover:bg-brand-50 disabled:pointer-events-none disabled:opacity-35"
          aria-label="Página siguiente"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
