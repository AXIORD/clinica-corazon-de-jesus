import { dateKey } from '../../lib/utils'
import { createSeedData, type ServiceData } from './seed'

const STORAGE_KEY = 'ccj-servicios-state-v1'

interface PersistedState {
  savedOn: string
  data: ServiceData
}

const isServiceData = (value: unknown): value is ServiceData => {
  if (!value || typeof value !== 'object') return false
  const data = value as Partial<ServiceData>
  return (
    Array.isArray(data.emergencyCases) &&
    Array.isArray(data.cashSessions) &&
    Array.isArray(data.cashMovements) &&
    Array.isArray(data.receipts) &&
    Array.isArray(data.insurers) &&
    Array.isArray(data.plans) &&
    Array.isArray(data.affiliations) &&
    Array.isArray(data.auditEvents)
  )
}

const load = (): ServiceData => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      // Los datos de ejemplo se generan alrededor del día actual; se renuevan al cambiar la fecha.
      if (parsed.savedOn === dateKey() && isServiceData(parsed.data)) return parsed.data
    }
  } catch {
    // Almacenamiento corrupto o no disponible: se regenera la semilla en memoria.
  }
  return createSeedData()
}

let data: ServiceData = load()

const persist = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedOn: dateKey(), data } satisfies PersistedState))
  } catch {
    // Sin localStorage el adaptador sigue operando en memoria.
  }
}

persist()

/** Lectura de la instantánea actual (solo adaptador local). */
export const readLocalData = (): ServiceData => data

/** Aplica una mutación atómica sobre una copia y persiste el resultado. */
export const updateLocalData = <T>(mutator: (draft: ServiceData) => T): T => {
  const draft = structuredClone(data)
  const result = mutator(draft)
  data = draft
  persist()
  return result
}

/** Restablece los datos de ejemplo relativos a hoy. */
export const resetLocalData = (): ServiceData => {
  data = createSeedData()
  persist()
  return data
}
