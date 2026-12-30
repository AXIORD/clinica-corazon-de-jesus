import {
  ServiceError,
  type AffiliationFilter, type AuditFilter, type CashSessionSummary, type EmergencyFilter,
  type ReceiptFilter, type ReceiptType, type Services,
} from '../contracts'

export interface HttpServicesOptions {
  /** Token bearer actual (en backend real provendrá de la sesión/auth). */
  getToken?: () => string | null | undefined | Promise<string | null | undefined>
  fetchImpl?: typeof fetch
}

type QueryValue = string | number | boolean | null | undefined

const toQuery = (params: Record<string, QueryValue>) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === 'todos') continue
    search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

/**
 * Adaptador HTTP listo para apuntar a un backend REST.
 * Las rutas son la convención sugerida; ajústelas al API real sin tocar la UI.
 */
export function createHttpServices(baseUrl: string, options: HttpServicesOptions = {}): Services {
  const base = baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch

  const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const token = await options.getToken?.()
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`
    let response: Response
    try {
      response = await doFetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
    } catch {
      throw new ServiceError('NETWORK', 'No se pudo conectar con el servidor. Verifique su conexión e inténtelo nuevamente.')
    }
    const isJson = response.headers.get('content-type')?.includes('application/json')
    const payload = isJson ? await response.json().catch(() => null) : null
    if (!response.ok) {
      const message = (payload as { message?: string } | null)?.message ?? 'El servidor rechazó la operación.'
      throw new ServiceError(`HTTP_${response.status}`, message)
    }
    return payload as T
  }

  const get = <T>(path: string) => request<T>('GET', path)
  const post = <T>(path: string, body?: unknown) => request<T>('POST', path, body)
  const patch = <T>(path: string, body?: unknown) => request<T>('PATCH', path, body)

  return {
    session: {
      getCurrentUser: () => get('/session/me'),
    },
    emergency: {
      getTriageLevels: () => get('/emergency/triage-levels'),
      listCases: (filter: EmergencyFilter = {}) => get(`/emergency/cases${toQuery(filter as Record<string, QueryValue>)}`),
      registerArrival: (input) => post('/emergency/cases', input),
      updateStatus: ({ caseId, ...rest }) => patch(`/emergency/cases/${encodeURIComponent(caseId)}/status`, rest),
      addNote: ({ caseId, ...rest }) => post(`/emergency/cases/${encodeURIComponent(caseId)}/notes`, rest),
    },
    cash: {
      getOpenSession: () => get('/cash/sessions/open'),
      listSessions: () => get('/cash/sessions'),
      getSessionSummary: (sessionId: string) => get<CashSessionSummary>(`/cash/sessions/${encodeURIComponent(sessionId)}/summary`),
      openSession: (input) => post('/cash/sessions', input),
      closeSession: ({ sessionId, ...rest }) => post<CashSessionSummary>(`/cash/sessions/${encodeURIComponent(sessionId)}/close`, rest),
      listMovements: (sessionId?: string) => get(`/cash/movements${toQuery({ sessionId })}`),
      addMovement: (input) => post('/cash/movements', input),
      listReceipts: (filter: ReceiptFilter = {}) => get(`/cash/receipts${toQuery(filter as Record<string, QueryValue>)}`),
      getNextReceiptNumber: (type: ReceiptType) => get(`/cash/receipts/next-number${toQuery({ type })}`),
      registerReceipt: (input) => post('/cash/receipts', input),
      settleReceipt: (receiptId: string, method) => post(`/cash/receipts/${encodeURIComponent(receiptId)}/settle`, { method }),
      voidReceipt: (receiptId: string, reason: string) => post(`/cash/receipts/${encodeURIComponent(receiptId)}/void`, { reason }),
    },
    insurance: {
      listInsurers: () => get('/insurance/insurers'),
      listPlans: () => get('/insurance/plans'),
      listAffiliations: (filter: AffiliationFilter = {}) => get(`/insurance/affiliations${toQuery(filter as Record<string, QueryValue>)}`),
      saveAffiliation: (input) => (input.id
        ? request('/insurance/affiliations/' + encodeURIComponent(input.id), 'PUT', input)
        : post('/insurance/affiliations', input)),
      updateAffiliationStatus: (id: string, status) => patch(`/insurance/affiliations/${encodeURIComponent(id)}/status`, { status }),
    },
    audit: {
      listEvents: (filter: AuditFilter = {}) => get(`/audit/events${toQuery(filter as Record<string, QueryValue>)}`),
      record: (input) => post('/audit/events', input),
    },
  }
}
