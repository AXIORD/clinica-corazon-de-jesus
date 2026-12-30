import type { ReactNode } from 'react'
import { cn } from '../lib/utils'

type SectionHeadingProps = {
  eyebrow?: string
  title: ReactNode
  titleId?: string
  description?: ReactNode
  align?: 'left' | 'center'
  tone?: 'light' | 'dark'
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  titleId,
  description,
  align = 'left',
  tone = 'light',
  className,
}: SectionHeadingProps) {
  const centered = align === 'center'
  const dark = tone === 'dark'

  return (
    <div className={cn('max-w-[780px]', centered && 'mx-auto text-center', className)}>
      {eyebrow && (
        <p
          className={cn(
            'inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em]',
            dark ? 'text-coral-300' : 'text-brand-600',
          )}
        >
          <span className={cn('h-px w-6', dark ? 'bg-coral-300/70' : 'bg-brand-500/60')} aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <h2
        id={titleId}
        className={cn(
          'mt-5 text-balance font-display text-[clamp(2.1rem,4.5vw,3.7rem)] font-bold leading-[0.98] tracking-[-0.045em]',
          dark ? 'text-white' : 'text-brand-950',
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            'mt-5 text-[15.5px] leading-[1.72] sm:text-[16.5px]',
            centered && 'mx-auto',
            dark ? 'text-brand-100/70' : 'text-ink-soft',
            centered ? 'max-w-[60ch]' : 'max-w-[56ch]',
          )}
        >
          {description}
        </p>
      )}
    </div>
  )
}
