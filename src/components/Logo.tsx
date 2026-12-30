import { cn } from '../lib/utils'

export function LogoMark({ size = 44, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={cn('shrink-0', className)} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#F7F0E3" />
      <path
        d="M24 37.5S10.8 29.4 10.8 19.6C10.8 15.1 14.3 11.8 18.5 11.8c2.3 0 4.3 1.2 5.5 3 1.2-1.8 3.2-3 5.5-3 4.2 0 7.7 3.3 7.7 7.8 0 9.8-13.2 17.9-13.2 17.9Z"
        fill="#E85F43"
      />
      <path
        d="M13.5 24.2h6l2.3-4.6 3.5 9.4 2.8-4.8h6.4"
        stroke="#FFF9F1"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function EcgLine({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 48" fill="none" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path
        className="ecg-path"
        d="M0 26h42l10-1 8-9 11 25 12-34 10 27 7-8h24l8-12 11 22 10-26 9 18 6-2h62"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
