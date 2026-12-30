import type { ReactNode } from 'react'
import type { Patient } from '../types'
import { cn } from '../lib/utils'
import { Avatar } from './ui'

export function PatientInline({ patient, subtitle, size = 'md', onClick, className, trailing }: {
  patient: Patient
  subtitle?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  onClick?: () => void
  className?: string
  trailing?: ReactNode
}) {
  const content = (
    <>
      <Avatar name={patient.name} tone={patient.avatarTone} size={size} />
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13px] font-extrabold leading-tight text-ink">{patient.name}</span>
        <span className="mt-0.5 block truncate text-[11px] font-medium leading-tight text-muted">
          {subtitle ?? `${patient.historyNumber} · ${patient.dni}`}
        </span>
      </span>
      {trailing}
    </>
  )
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn('flex min-w-0 items-center gap-2.5 rounded-xl text-left transition hover:opacity-80', className)}>
        {content}
      </button>
    )
  }
  return <div className={cn('flex min-w-0 items-center gap-2.5', className)}>{content}</div>
}
