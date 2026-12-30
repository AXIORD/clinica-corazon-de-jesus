/* -------------------------------------------------------------------------- */
/*  Física de movimiento para la landing (estilo Apple / Designing Fluid       */
/*  Interfaces): resortes criticamente amortiguados, proyección de momento y   */
/*  resistencia elástica en los bordes. Todo es cancelable a mitad de camino.  */
/* -------------------------------------------------------------------------- */

export type SpringOptions = {
  /** Respuesta perceptual en segundos (no es una duración fija). */
  response?: number
  /** Razón de amortiguación: 1 = crítico, <1 = ligero rebote. */
  damping?: number
  /** Velocidad inicial en unidades/segundo. */
  velocity?: number
  onUpdate: (value: number) => void
  onComplete?: () => void
}

/** Anima un valor desde `from` hasta `to` con un resorte real. Devuelve un cancelador. */
export function runSpring(from: number, to: number, options: SpringOptions): () => void {
  const { response = 0.42, damping = 1, velocity = 0, onUpdate, onComplete } = options
  const omega = (2 * Math.PI) / Math.max(0.08, response)
  const stiffness = omega * omega
  const friction = 2 * damping * omega

  let x = from
  let v = velocity
  let raf = 0
  let last = performance.now()
  let cancelled = false

  const tick = (now: number) => {
    if (cancelled) return
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
    last = now

    // Subpasos para mantener la integración estable con cualquier frecuencia.
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)))
    const h = dt / steps
    for (let i = 0; i < steps; i += 1) {
      const a = -stiffness * (x - to) - friction * v
      v += a * h
      x += v * h
    }

    if (Math.abs(x - to) < 0.05 && Math.abs(v) < 0.6) {
      onUpdate(to)
      onComplete?.()
      return
    }

    onUpdate(x)
    raf = requestAnimationFrame(tick)
  }

  onUpdate(x)
  raf = requestAnimationFrame(tick)

  return () => {
    cancelled = true
    cancelAnimationFrame(raf)
  }
}

/** Proyección exponencial del momento (Apple): a dónde llegaría un gesto si siguiera desacelerando. */
export function projectMomentum(velocity: number, decelerationRate = 0.998): number {
  return (velocity / 1000) * (decelerationRate / (1 - decelerationRate))
}

/** Resistencia elástica más allá de un límite. `overshoot` y `dimension` en px. */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
