import { useEffect, useRef, useState, type RefObject } from 'react'
import { clamp } from './spring'

/** Adds `.is-visible` to every `[data-reveal]` node inside the landing as it enters the viewport. */
export function useReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.landing-root')
    if (!root) return
    const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node) => node.classList.add('is-visible'))
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])
}

/** Tracks which anchor section has crossed the reading line of the viewport. */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState('')
  useEffect(() => {
    let frame = 0
    const compute = () => {
      frame = 0
      const line = window.innerHeight * 0.36
      let current = ''
      ids.forEach((id) => {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) current = id
      })
      setActive((previous) => (previous === current ? previous : current))
    }
    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(compute)
    }
    compute()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [ids])
  return active
}

/** True once the page has scrolled past the given threshold. */
export function useScrolled(threshold = 10) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])
  return scrolled
}

/** Hora local de San Vicente de Cañete (America/Lima, UTC-5) para el guiño de pantalla de bloqueo. */
export function useLimaClock() {
  const format = () => {
    try {
      return new Intl.DateTimeFormat('es-PE', {
        timeZone: 'America/Lima',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
        .format(new Date())
        .replace(/\s+/g, ' ')
    } catch {
      return ''
    }
  }
  const [time, setTime] = useState(format)
  useEffect(() => {
    const id = window.setInterval(() => setTime(format()), 15_000)
    return () => window.clearInterval(id)
  }, [])
  return time
}

/**
 * Inclinación 3D con resorte, interrumpible y con luz que sigue al puntero.
 * Solo se activa con mouse fino y sin preferencia de movimiento reducido.
 */
export function useTilt<T extends HTMLElement>(max = 3.2): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (reduce || !fine) return

    let rx = 0
    let ry = 0
    let vx = 0
    let vy = 0
    let trx = 0
    let tryTarget = 0
    let raf = 0
    let last = 0
    const omega = (2 * Math.PI) / 0.55
    const stiffness = omega * omega
    const friction = 2 * omega

    const apply = () => {
      el.style.transform = `perspective(1400px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`
    }

    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000))
      last = now
      const steps = Math.max(1, Math.ceil(dt / (1 / 240)))
      const h = dt / steps
      for (let i = 0; i < steps; i += 1) {
        vx += (-stiffness * (rx - trx) - friction * vx) * h
        rx += vx * h
        vy += (-stiffness * (ry - tryTarget) - friction * vy) * h
        ry += vy * h
      }
      apply()
      const settled =
        Math.abs(rx - trx) < 0.006 &&
        Math.abs(ry - tryTarget) < 0.006 &&
        Math.abs(vx) < 0.03 &&
        Math.abs(vy) < 0.03
      if (settled) {
        rx = trx
        ry = tryTarget
        vx = 0
        vy = 0
        apply()
        raf = 0
        return
      }
      raf = window.requestAnimationFrame(tick)
    }

    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = window.requestAnimationFrame(tick)
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const rect = el.getBoundingClientRect()
      const nx = (event.clientX - rect.left) / rect.width - 0.5
      const ny = (event.clientY - rect.top) / rect.height - 0.5
      tryTarget = clamp(nx * max * 2, -max, max)
      trx = clamp(-ny * max * 2, -max, max)
      el.style.setProperty('--gx', `${((nx + 0.5) * 100).toFixed(1)}%`)
      el.style.setProperty('--gy', `${((ny + 0.5) * 100).toFixed(1)}%`)
      el.dataset.tilting = 'true'
      wake()
    }

    const onLeave = () => {
      trx = 0
      tryTarget = 0
      el.dataset.tilting = 'false'
      wake()
    }

    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      if (raf) window.cancelAnimationFrame(raf)
      el.style.transform = ''
      delete el.dataset.tilting
    }
  }, [max])
  return ref
}

/** Desplazamiento vertical suave de una imagen según el scroll (parallax contenido). */
export function useScrollParallax<T extends HTMLElement>(range = 26): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    let frame = 0
    const update = () => {
      frame = 0
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight || 1
      const progress = clamp((vh - rect.top) / (vh + rect.height), 0, 1)
      el.style.setProperty('--parallax', `${((progress - 0.5) * range).toFixed(2)}px`)
    }
    const schedule = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      el.style.removeProperty('--parallax')
    }
  }, [range])
  return ref
}
