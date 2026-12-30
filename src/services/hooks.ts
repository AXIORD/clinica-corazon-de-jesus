import { useCallback, useEffect, useRef, useState } from 'react'
import { getServices, getServicesVersion, subscribeServices } from './index'
import type { Services } from './contracts'

export interface ServiceQueryResult<T> {
  data: T
  loading: boolean
  error: string | null
  reload: () => void
}

/**
 * Ejecuta una consulta del contrato de servicios y la vuelve a ejecutar cuando
 * alguna mutación de la fachada notifica cambios. Funciona igual con el adaptador
 * local o con HTTP: las páginas solo describen qué consultar.
 */
export function useServiceQuery<T>(
  loader: (services: Services) => Promise<T>,
  initial: T,
  deps: unknown[] = [],
): ServiceQueryResult<T> {
  const [data, setData] = useState<T>(initial)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const [version, setVersion] = useState(getServicesVersion())
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  useEffect(() => subscribeServices(() => setVersion(getServicesVersion())), [])

  useEffect(() => {
    let alive = true
    setLoading(true)
    loaderRef.current(getServices()).then(
      (result) => {
        if (!alive) return
        setData(result)
        setError(null)
        setLoading(false)
      },
      (reason: unknown) => {
        if (!alive) return
        setError(reason instanceof Error ? reason.message : 'No se pudo cargar la información.')
        setLoading(false)
      },
    )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, tick, ...deps])

  const reload = useCallback(() => setTick((value) => value + 1), [])
  return { data, loading, error, reload }
}

/** Devuelve un mensaje legible a partir de un error de servicio. */
export function serviceErrorMessage(reason: unknown, fallback = 'No se pudo completar la operación.') {
  return reason instanceof Error && reason.message ? reason.message : fallback
}
