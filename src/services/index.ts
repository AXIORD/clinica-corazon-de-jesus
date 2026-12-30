import type { Services } from './contracts'
import { createDemoServices } from './demo/createDemoServices'

export * from './contracts'
export { createDemoServices } from './demo/createDemoServices'
export { createHttpServices, type HttpServicesOptions } from './http/createHttpServices'

/**
 * Métodos que modifican estado. Tras resolverse se notifica a las consultas
 * suscritas para que vuelvan a leer (en HTTP equivale a invalidar la caché).
 */
const MUTATING_METHODS: Record<keyof Services, readonly string[]> = {
  session: [],
  emergency: ['registerArrival', 'updateStatus', 'addNote'],
  cash: ['openSession', 'closeSession', 'addMovement', 'registerReceipt', 'settleReceipt', 'voidReceipt'],
  insurance: ['saveAffiliation', 'updateAffiliationStatus'],
  audit: ['record'],
  resetLocalData: [],
}

type Listener = () => void

let version = 0
const listeners = new Set<Listener>()

export const getServicesVersion = () => version
export const subscribeServices = (listener: Listener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const notifyServicesChanged = () => {
  version += 1
  listeners.forEach((listener) => listener())
}

const wrapDomain = <T extends object>(domainName: keyof Services, domain: T): T => {
  const mutators = MUTATING_METHODS[domainName] ?? []
  const wrapped: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(domain)) {
    if (typeof value !== 'function') {
      wrapped[key] = value
      continue
    }
    const fn = value as (...args: unknown[]) => unknown
    wrapped[key] = mutators.includes(key)
      ? async (...args: unknown[]) => {
        const result = await fn.apply(domain, args)
        notifyServicesChanged()
        return result
      }
      : (...args: unknown[]) => fn.apply(domain, args)
  }
  return wrapped as T
}

const withNotifications = (adapter: Services): Services => {
  const wrapped: Services = {
    session: wrapDomain('session', adapter.session),
    emergency: wrapDomain('emergency', adapter.emergency),
    cash: wrapDomain('cash', adapter.cash),
    insurance: wrapDomain('insurance', adapter.insurance),
    audit: wrapDomain('audit', adapter.audit),
    resetLocalData: adapter.resetLocalData
      ? async () => {
        await adapter.resetLocalData?.()
        notifyServicesChanged()
      }
      : undefined,
  }
  return wrapped
}

let activeServices: Services = withNotifications(createDemoServices())

/** Fachada única que consumen las páginas y hooks. */
export const getServices = (): Services => activeServices

/**
 * Permite cambiar el adaptador en tiempo de arranque, por ejemplo:
 * configureServices(createHttpServices('https://api.clinica.pe/v1', { getToken }))
 */
export const configureServices = (next: Services) => {
  activeServices = withNotifications(next)
  notifyServicesChanged()
}

/** Restablece únicamente los datos persistidos por el adaptador local (si aplica). */
export const resetServicesData = async () => {
  if (activeServices.resetLocalData) await activeServices.resetLocalData()
  else notifyServicesChanged()
}

/** Atajo para usar la fachada activa directamente. */
export const services: Services = new Proxy({} as Services, {
  get(_target, prop: string | symbol) {
    return Reflect.get(activeServices, prop)
  },
})
