import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle, AlertTriangle, CheckCircle2, ChevronDown, Info, Search, X, type LucideIcon,
} from 'lucide-react'
import { cn } from '../lib/utils'
import type { Tone } from '../lib/tone'
import { useClinic } from '../store/ClinicContext'

export type { Tone }

export const toneSoft: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 border-brand-100',
  coral: 'bg-coral-50 text-coral-700 border-coral-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  blue: 'bg-sky-50 text-sky-700 border-sky-100',
  red: 'bg-red-50 text-red-700 border-red-100',
  neutral: 'bg-[#f4f1eb] text-ink-soft border-line',
  violet: 'bg-violet-50 text-violet-700 border-violet-100',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  teal: 'bg-teal-50 text-teal-700 border-teal-100',
}

export const toneSolid: Record<Tone, string> = {
  brand: 'bg-brand-600 text-white',
  coral: 'bg-coral-500 text-white',
  amber: 'bg-amber-500 text-white',
  blue: 'bg-sky-600 text-white',
  red: 'bg-red-600 text-white',
  neutral: 'bg-ink-soft text-white',
  violet: 'bg-violet-600 text-white',
  green: 'bg-emerald-600 text-white',
  teal: 'bg-teal-600 text-white',
}

const AVATAR_TONES: Record<string, string> = {
  coral: 'bg-coral-100 text-coral-700',
  teal: 'bg-brand-100 text-brand-800',
  amber: 'bg-amber-100 text-amber-800',
  blue: 'bg-sky-100 text-sky-800',
  plum: 'bg-violet-100 text-violet-800',
  sage: 'bg-emerald-100 text-emerald-800',
  rose: 'bg-pink-100 text-pink-700',
}

const AVATAR_SIZES = {
  xs: 'h-7 w-7 text-[9px]',
  sm: 'h-8 w-8 text-[10px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-16 w-16 text-lg',
}

export function Avatar({ name, tone = 'teal', size = 'md', className, style }: {
  name: string; tone?: string; size?: keyof typeof AVATAR_SIZES; className?: string; style?: React.CSSProperties
}) {
  const label = name.replace(/^(Dra?\.|Lic\.|Enf\.|QF\.|BQ\.)\s*/i, '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-extrabold tracking-tight', AVATAR_TONES[tone] ?? AVATAR_TONES.teal, AVATAR_SIZES[size], className)}
      style={style}
    >
      {label}
    </span>
  )
}

const toneText: Record<Tone, string> = {
  brand: 'text-brand-700',
  coral: 'text-coral-700',
  amber: 'text-amber-700',
  blue: 'text-sky-700',
  red: 'text-red-700',
  neutral: 'text-ink-soft',
  violet: 'text-violet-700',
  green: 'text-emerald-700',
  teal: 'text-teal-700',
}

/** Plain text status label — no pill background, border or colored dot. */
export function Pill({ tone = 'neutral', children, className }: {
  tone?: Tone; children: ReactNode; className?: string
}) {
  return (
    <span className={cn('inline-flex items-center whitespace-nowrap text-[11px] font-semibold leading-none', toneText[tone], className)}>
      {children}
    </span>
  )
}

export function Progress({ value, tone = 'brand', className }: { value: number; tone?: Tone; className?: string }) {
  const bar: Record<Tone, string> = {
    brand: 'bg-brand-500', coral: 'bg-coral-500', amber: 'bg-amber-500', blue: 'bg-sky-500', red: 'bg-red-500',
    neutral: 'bg-ink-soft', violet: 'bg-violet-500', green: 'bg-emerald-500', teal: 'bg-teal-500',
  }
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-[#ece8df]', className)}>
      <div className={cn('h-full rounded-full transition-all duration-700', bar[tone])} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function PageHeader({ eyebrow, title, description, actions, leading }: {
  eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; leading?: ReactNode
}) {
  return (
    <div className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 flex-1">
        {eyebrow && <div className="mb-2 flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.15em] text-brand-600">{eyebrow}</div>}
        <div className="flex items-center gap-3">
          {leading}
          <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-[-0.045em] text-ink sm:text-[38px]">{title}</h1>
        </div>
        {description && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'brand', onClick, active = false, className }: {
  icon: LucideIcon; label: string; value: ReactNode; hint?: ReactNode; tone?: Tone; onClick?: () => void; active?: boolean; className?: string
}) {
  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        'card group relative overflow-hidden p-5 text-left transition-all duration-300',
        onClick && 'hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-float',
        active && 'border-brand-400 ring-4 ring-brand-500/10',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-2xl border', toneSoft[tone])}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
        </div>
        {hint && <div className="text-right text-[11px] font-semibold leading-tight text-muted">{hint}</div>}
      </div>
      <div className="mt-4">
        <div className="font-display text-[32px] font-bold leading-none tracking-[-0.045em] text-ink">{value}</div>
        <div className="mt-2 text-[12.5px] font-bold text-ink-soft">{label}</div>
      </div>
    </Wrapper>
  )
}

export function SearchField({ value, onChange, placeholder = 'Buscar…', className, inputClassName }: {
  value: string; onChange: (value: string) => void; placeholder?: string; className?: string; inputClassName?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn('field-input pl-10', inputClassName)}
      />
    </div>
  )
}

export function FormField({ label, hint, error, required, children, className, htmlFor }: {
  label: string; hint?: ReactNode; error?: ReactNode; required?: boolean; children: ReactNode; className?: string; htmlFor?: string
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="field-label">
        {label} {required && <span className="text-coral-500">*</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-[11px] font-semibold leading-snug text-coral-700">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] leading-snug text-muted">{hint}</p>
      ) : null}
    </div>
  )
}

/** Collapsible block for optional/secondary form fields, keeping the main form short. */
export function FormExtra({ open, onToggle, label = 'Más opciones (opcional)', hint, children }: {
  open: boolean
  onToggle: () => void
  label?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="rounded-xl border border-line-soft bg-[#fbfaf7]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[11.5px] font-semibold text-ink-soft transition-colors hover:text-ink"
      >
        <span>
          {label}
          {hint && <span className="ml-1.5 hidden font-normal text-muted sm:inline">· {hint}</span>}
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && <div className="border-t border-line-soft bg-white px-3.5 py-3 animate-fade-in">{children}</div>}
    </div>
  )
}

export function Tabs({ tabs, active, onChange, className, size = 'md' }: {
  tabs: { id: string; label: string; count?: number; icon?: LucideIcon }[]
  active: string
  onChange: (id: string) => void
  className?: string
  size?: 'md' | 'sm'
}) {
  return (
    <div className={cn('scrollbar-none flex items-center gap-1 overflow-x-auto border-b border-line', size === 'sm' && 'border-b-0', className)}>
      {tabs.map((tab) => {
        const Icon = tab.icon
        const isActive = tab.id === active
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-1.5 font-semibold transition-colors',
              size === 'sm' ? 'px-2.5 py-1.5 text-[12px]' : 'gap-2 px-4 py-3 text-[13px]',
              isActive ? 'rounded-lg bg-brand-50 text-brand-900' : 'text-muted hover:text-ink',
            )}
          >
            {Icon && <Icon className="h-4 w-4" strokeWidth={2.1} />}
            {tab.label}
            {tab.count !== undefined && (
              <span className={cn('text-[10px] font-semibold leading-none', isActive ? 'text-brand-700' : 'text-muted/70')}>
                {tab.count}
              </span>
            )}
            {isActive && size === 'md' && <span className="absolute inset-x-3 -bottom-px h-[2.5px] rounded-full bg-brand-700" />}
          </button>
        )
      })}
    </div>
  )
}

export function Segmented<T extends string>({ options, value, onChange, className }: {
  options: { value: T; label: string; icon?: LucideIcon }[]; value: T; onChange: (value: T) => void; className?: string
}) {
  return (
    <div className={cn('inline-flex items-center rounded-xl border border-line bg-[#eeeae1] p-1', className)}>
      {options.map((option) => {
        const Icon = option.icon
        const active = option.value === value
        return (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-bold transition-all',
              active ? 'bg-white text-brand-900 shadow-[0_1px_4px_rgba(12,55,53,0.14)]' : 'text-muted hover:text-ink',
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function useOverlay(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])
}

const MODAL_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-5xl',
  '3xl': 'max-w-6xl',
}

export function Modal({ open, onClose, title, description, eyebrow, icon: Icon, children, footer, size = 'md' }: {
  open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; eyebrow?: string; icon?: LucideIcon;
  children: ReactNode; footer?: ReactNode; size?: keyof typeof MODAL_SIZES
}) {
  useOverlay(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-5">
      <div className="absolute inset-0 bg-brand-950/45 backdrop-blur-[3px] animate-fade-in" onClick={onClose} />
      <div className={cn('relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-float animate-scale-in sm:max-h-[92vh] sm:rounded-[28px]', MODAL_SIZES[size])}>
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-6 py-4">
          <div className="flex min-w-0 items-start gap-3.5">
            {Icon && (
              <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <Icon className="h-5 w-5" strokeWidth={2} />
              </div>
            )}
            <div className="min-w-0">
              {eyebrow && <div className="eyebrow mb-1 text-brand-600">{eyebrow}</div>}
              <h2 className="text-[18px] font-bold leading-tight tracking-[-0.028em] text-ink">{title}</h2>
              {description && <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{description}</p>}
            </div>
          </div>
          <button onClick={onClose} className="icon-btn h-9 w-9 shrink-0 border-transparent bg-[#f5f2eb] hover:bg-brand-50" aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line-soft bg-[#fbfaf6] px-6 py-3.5">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

const DRAWER_SIZES = { md: 'sm:max-w-lg', lg: 'sm:max-w-xl', xl: 'sm:max-w-2xl', '2xl': 'sm:max-w-3xl' }

export function Drawer({ open, onClose, title, subtitle, eyebrow, children, footer, size = 'lg' }: {
  open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; eyebrow?: ReactNode;
  children: ReactNode; footer?: ReactNode; size?: keyof typeof DRAWER_SIZES
}) {
  useOverlay(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[75] flex justify-end">
      <div className="absolute inset-0 bg-brand-950/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <aside className={cn('relative flex h-full w-full flex-col bg-white shadow-float animate-slide-in-right', DRAWER_SIZES[size])}>
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-6 py-4">
          <div className="min-w-0">
            {eyebrow && <div className="mb-1.5">{typeof eyebrow === 'string' ? <span className="eyebrow text-brand-600">{eyebrow}</span> : eyebrow}</div>}
            <h2 className="text-[19px] font-bold leading-tight tracking-[-0.03em] text-ink">{title}</h2>
            {subtitle && <div className="mt-1.5 text-[12.5px] text-muted">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="icon-btn h-9 w-9 shrink-0 border-transparent bg-[#f5f2eb] hover:bg-brand-50" aria-label="Cerrar panel">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line-soft bg-[#fbfaf6] px-6 py-3.5">{footer}</div>}
      </aside>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = 'Confirmar', tone = 'brand' }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; description?: string; confirmLabel?: string; tone?: 'brand' | 'coral' | 'red'
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      icon={tone === 'brand' ? CheckCircle2 : AlertTriangle}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button
            className={tone === 'brand' ? 'btn-primary' : tone === 'coral' ? 'btn-coral' : 'btn bg-red-600 text-white hover:bg-red-700'}
            onClick={() => { onConfirm(); onClose() }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="rounded-2xl bg-[#fbfaf6] p-4 text-[13px] leading-relaxed text-ink-soft">
        Esta acción actualizará la información del sistema y quedará registrada en el historial. Podrá restablecer los datos desde el menú de usuario.
      </div>
    </Modal>
  )
}

export function EmptyState({ icon: Icon, title, description, action }: {
  icon: LucideIcon; title: string; description?: string; action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="h-6 w-6" strokeWidth={1.8} />
      </div>
      <h3 className="mt-4 text-[15px] font-extrabold text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200', checked ? 'bg-brand-700' : 'bg-[#d7d2c7]')}
    >
      <span className={cn('inline-block h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-200', checked ? 'translate-x-[23px]' : 'translate-x-[3px]')} />
    </button>
  )
}

export function ToastViewport() {
  const { toasts, dismissToast } = useClinic()
  const icons = { success: CheckCircle2, info: Info, warning: AlertTriangle, error: AlertCircle }
  const styles = {
    success: 'bg-brand-50 text-brand-700',
    info: 'bg-sky-50 text-sky-700',
    warning: 'bg-amber-50 text-amber-700',
    error: 'bg-red-50 text-red-700',
  }
  return createPortal(
    <div className="pointer-events-none fixed bottom-5 right-5 z-[120] flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2.5">
      {toasts.map((toast) => {
        const Icon = icons[toast.variant]
        return (
          <div key={toast.id} className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-white p-3.5 shadow-float animate-toast-in">
            <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', styles[toast.variant])}>
              <Icon className="h-[18px] w-[18px]" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[13px] font-extrabold leading-snug text-ink">{toast.title}</p>
              {toast.description && <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{toast.description}</p>}
            </div>
            <button onClick={() => dismissToast(toast.id)} className="mt-0.5 rounded-lg p-1 text-muted transition hover:bg-[#f5f2eb] hover:text-ink" aria-label="Cerrar notificación">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>,
    document.body,
  )
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn('field-input', props.className)} />
}

export function IconButton({ icon: Icon, label, onClick, className, ...rest }: {
  icon: LucideIcon; label: string; onClick?: () => void; className?: string
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={cn('icon-btn h-9 w-9', className)} {...rest}>
      <Icon className="h-4 w-4" />
    </button>
  )
}

export function InfoRow({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="shrink-0 text-[12px] font-semibold text-muted">{label}</span>
      <span className={cn('text-right text-[13px] font-bold text-ink', mono && 'font-mono text-[12px]')}>{value}</span>
    </div>
  )
}
