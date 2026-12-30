import { cn } from '../lib/utils'

/**
 * Corazón-estetoscopio oficial de la Clínica Corazón de Jesús
 * (rojo, fucsia y azul) dentro de un azulejo blanco tipo app icon.
 * Se usa solo en la landing; el sistema interno conserva su LogoMark.
 */
export function ClinicMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-[30%] bg-white shadow-[inset_0_0_0_1px_rgba(10,37,64,0.08),0_6px_14px_-8px_rgba(8,42,77,0.45)]',
        className,
      )}
      style={{ width: size, height: size }}
    >
      <img
        src="/landing/logo-ccj.png"
        alt=""
        width={320}
        height={265}
        draggable={false}
        className="h-[88%] w-[88%] select-none object-contain"
      />
    </span>
  )
}
