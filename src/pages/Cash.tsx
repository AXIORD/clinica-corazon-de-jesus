import { useMemo, useState } from 'react'
import {
  ArrowDownLeft, ArrowUpRight, Ban, HandCoins, LockKeyhole, Plus, ReceiptText, ShieldCheck, ShieldPlus, Wallet,
} from 'lucide-react'
import { useClinic } from '../store/ClinicContext'
import { KpiStrip, ModuleHeader, ModulePage, ModuleWorkspace, Pagination, TableScroll, type KpiItem } from '../components/Module'
import { DateField } from '../components/DateField'
import { EmptyState, Pill, SearchField, Segmented, Tabs } from '../components/ui'
import { usePagination } from '../lib/usePagination'
import { serviceErrorMessage, useServiceQuery } from '../services/hooks'
import { getServices } from '../services'
import {
  PAYMENT_METHODS, type Affiliation, type AffiliationStatus, type CashMovement, type CashMovementType, type CashSession,
  type CashSessionSummary, type CoveragePlan, type Insurer, type Receipt, type ReceiptStatus, type ReceiptType,
} from '../services/contracts'
import { MOVEMENT_TYPE_META } from '../lib/cash'
import { cn, currency, dateKey, formatDate, formatTime } from '../lib/utils'
import { OpenCashModal, CloseCashModal, MovementModal } from './cash/SessionModals'
import { ChargeModal, SettleReceiptModal, VoidReceiptModal } from './cash/ReceiptModals'
import { AffiliationModal } from './cash/AffiliationModal'
import { ReceiptsTab } from './cash/ReceiptsTab'
import { InsuranceTab } from './cash/InsuranceTab'

type CashTab = 'caja' | 'comprobantes' | 'coberturas'

type ModalState =
  | { type: 'open-session' }
  | { type: 'close-session' }
  | { type: 'movement'; movementType: CashMovementType }
  | { type: 'charge' }
  | { type: 'settle'; receiptId: string }
  | { type: 'void'; receiptId: string }
  | { type: 'affiliation'; affiliationId?: string }
  | null

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const EMPTY_SESSIONS: CashSession[] = []
const EMPTY_MOVEMENTS: CashMovement[] = []
const EMPTY_RECEIPTS: Receipt[] = []
const EMPTY_INSURERS: Insurer[] = []
const EMPTY_PLANS: CoveragePlan[] = []
const EMPTY_AFFILIATIONS: Affiliation[] = []

export function Cash() {
  const { state, pushToast } = useClinic()
  const [tab, setTab] = useState<CashTab>('caja')
  const [modal, setModal] = useState<ModalState>(null)

  const [movQuery, setMovQuery] = useState('')
  const [movType, setMovType] = useState<'todos' | CashMovementType>('todos')

  const [rcQuery, setRcQuery] = useState('')
  const [rcType, setRcType] = useState<'todos' | ReceiptType>('todos')
  const [rcStatus, setRcStatus] = useState<'todos' | ReceiptStatus>('todos')
  const [rcDate, setRcDate] = useState('')

  const [insView, setInsView] = useState<'afiliados' | 'planes'>('afiliados')
  const [affQuery, setAffQuery] = useState('')
  const [affInsurer, setAffInsurer] = useState('todos')
  const [affStatus, setAffStatus] = useState<'todos' | AffiliationStatus>('todos')
  const [planQuery, setPlanQuery] = useState('')
  const [planInsurer, setPlanInsurer] = useState('todos')

  const { data: sessions } = useServiceQuery((svc) => svc.cash.listSessions(), EMPTY_SESSIONS)
  const openSession = sessions.find((session) => session.status === 'abierta') ?? null
  const hasOpenSession = !!openSession
  const currentSession = openSession ?? sessions[0] ?? null
  const currentSessionId = currentSession?.id ?? ''

  const { data: summary } = useServiceQuery(
    (svc) => (currentSessionId ? svc.cash.getSessionSummary(currentSessionId) : Promise.resolve(null)),
    null as CashSessionSummary | null,
    [currentSessionId],
  )
  const { data: movements } = useServiceQuery(
    (svc) => (currentSessionId ? svc.cash.listMovements(currentSessionId) : Promise.resolve(EMPTY_MOVEMENTS)),
    EMPTY_MOVEMENTS,
    [currentSessionId],
  )
  const { data: receipts } = useServiceQuery((svc) => svc.cash.listReceipts(), EMPTY_RECEIPTS)
  const { data: insurers } = useServiceQuery((svc) => svc.insurance.listInsurers(), EMPTY_INSURERS)
  const { data: plans } = useServiceQuery((svc) => svc.insurance.listPlans(), EMPTY_PLANS)
  const { data: affiliations } = useServiceQuery((svc) => svc.insurance.listAffiliations(), EMPTY_AFFILIATIONS)

  const patientById = useMemo(() => new Map(state.patients.map((patient) => [patient.id, patient])), [state.patients])
  const todayKey = dateKey()

  const todayReceipts = useMemo(() => receipts.filter((receipt) => dateKey(receipt.date) === todayKey), [receipts, todayKey])
  const paidReceipts = todayReceipts.filter((receipt) => receipt.status === 'pagado')
  const pendingReceipts = todayReceipts.filter((receipt) => receipt.status === 'pendiente')
  const voidReceipts = todayReceipts.filter((receipt) => receipt.status === 'anulado')
  const sumAmounts = (rows: Receipt[]) => rows.reduce((acc, receipt) => acc + receipt.amount, 0)

  const activeAffiliations = affiliations.filter((item) => item.status === 'activo')
  const insurerById = useMemo(() => new Map(insurers.map((insurer) => [insurer.id, insurer])), [insurers])
  const sisAffiliations = activeAffiliations.filter((item) => insurerById.get(item.insurerId)?.shortName === 'SIS').length
  const essaludAffiliations = activeAffiliations.filter((item) => insurerById.get(item.insurerId)?.shortName === 'EsSalud').length
  const otherAffiliations = activeAffiliations.length - sisAffiliations - essaludAffiliations

  const movementRows = useMemo(() => {
    const q = normalize(movQuery.trim())
    return movements.filter((movement) => {
      if (movType !== 'todos' && movement.type !== movType) return false
      if (!q) return true
      return normalize(`${movement.description} ${movement.category} ${movement.method} ${movement.reference ?? ''} ${movement.createdBy}`).includes(q)
    })
  }, [movements, movQuery, movType])
  const movementPager = usePagination(movementRows, 10, `${movQuery}|${movType}|${currentSessionId}`)

  const kpis: KpiItem[] = tab === 'caja'
    ? [
        {
          icon: Wallet,
          tone: currentSession?.status === 'abierta' ? 'brand' : 'neutral',
          label: 'Estado de caja',
          value: currentSession ? (currentSession.status === 'abierta' ? 'Abierta' : 'Cerrada') : 'Sin sesión',
          hint: currentSession ? formatTime(currentSession.openedAt) : undefined,
        },
        { icon: HandCoins, tone: 'blue', label: 'Saldo inicial', value: summary ? currency(summary.openingAmount) : '—', hint: summary ? 'apertura' : 'sin apertura' },
        {
          icon: ArrowDownLeft,
          tone: 'green',
          label: 'Cobros del turno',
          value: summary ? currency(summary.cashReceipts + summary.otherIncomeReceipts) : '—',
        },
        { icon: ArrowUpRight, tone: 'coral', label: 'Egresos en efectivo', value: summary ? currency(summary.cashExpenses) : '—', hint: summary ? `${summary.movementsCount} mov.` : undefined },
        {
          icon: Wallet,
          tone: 'amber',
          label: 'Efectivo esperado',
          value: summary ? currency(summary.expectedCash) : '—',
          hint: summary?.status === 'cerrada' ? 'al cierre' : 'en cajón',
        },
      ]
    : tab === 'comprobantes'
      ? [
          { icon: ReceiptText, tone: 'brand', label: 'Comprobantes de hoy', value: todayReceipts.length, hint: `${todayReceipts.filter((r) => r.receiptType === 'boleta').length} boletas · ${todayReceipts.filter((r) => r.receiptType === 'factura').length} facturas` },
          { icon: HandCoins, tone: 'green', label: 'Recaudado hoy', value: currency(sumAmounts(paidReceipts)), hint: `${paidReceipts.length} ${paidReceipts.length === 1 ? 'pagado' : 'pagados'}` },
          { icon: LockKeyhole, tone: 'amber', label: 'Pendiente de cobro', value: currency(sumAmounts(pendingReceipts)), hint: `${pendingReceipts.length} ${pendingReceipts.length === 1 ? 'comprobante' : 'comprobantes'}` },
          { icon: Ban, tone: 'red', label: 'Anulados', value: voidReceipts.length, hint: currency(sumAmounts(voidReceipts)) },
        ]
      : [
          { icon: ShieldCheck, tone: 'brand', label: 'Afiliados activos', value: activeAffiliations.length, hint: `${affiliations.length} registrados` },
          { icon: ShieldCheck, tone: 'teal', label: 'SIS', value: sisAffiliations, hint: 'afiliados vigentes' },
          { icon: ShieldCheck, tone: 'blue', label: 'EsSalud', value: essaludAffiliations, hint: 'afiliados vigentes' },
          { icon: HandCoins, tone: 'amber', label: 'Particulares y convenios', value: otherAffiliations, hint: 'incluye EPS y convenios' },
          { icon: ReceiptText, tone: 'violet', label: 'Planes vigentes', value: plans.filter((plan) => plan.active).length, hint: `${insurers.length} instituciones` },
        ]

  const toggleAffiliation = async (affiliation: Affiliation) => {
    const next: AffiliationStatus = affiliation.status === 'activo' ? 'suspendido' : 'activo'
    try {
      await getServices().insurance.updateAffiliationStatus(affiliation.id, next)
      const patient = patientById.get(affiliation.patientId)
      const plan = plans.find((item) => item.id === affiliation.planId)
      pushToast({
        title: next === 'activo' ? 'Afiliación reactivada' : 'Afiliación suspendida',
        description: `${patient?.name ?? 'Paciente'} · ${plan?.name ?? 'Plan'}`,
        variant: next === 'activo' ? 'success' : 'warning',
      })
    } catch (reason) {
      pushToast({ title: 'No se pudo actualizar la afiliación', description: serviceErrorMessage(reason), variant: 'error' })
    }
  }

  const settleReceipt = modal?.type === 'settle' ? receipts.find((receipt) => receipt.id === modal.receiptId) ?? null : null
  const voidReceipt = modal?.type === 'void' ? receipts.find((receipt) => receipt.id === modal.receiptId) ?? null : null
  const editAffiliation = modal?.type === 'affiliation' && modal.affiliationId ? affiliations.find((item) => item.id === modal.affiliationId) ?? null : null

  return (
    <ModulePage>
      <ModuleHeader
        title="Caja y seguros"
        description="Sesión de caja, comprobantes de cobro y coberturas de los pacientes."
        actions={
          tab === 'caja' ? (
            currentSession?.status === 'abierta' ? (
              <>
                <button className="btn-secondary" onClick={() => setModal({ type: 'movement', movementType: 'ingreso' })}><ArrowDownLeft className="h-4 w-4" /> Registrar ingreso</button>
                <button className="btn-secondary" onClick={() => setModal({ type: 'movement', movementType: 'egreso' })}><ArrowUpRight className="h-4 w-4" /> Registrar egreso</button>
                <button className="btn-primary" onClick={() => setModal({ type: 'close-session' })}><LockKeyhole className="h-4 w-4" /> Cerrar caja</button>
              </>
            ) : (
              <button className="btn-primary" onClick={() => setModal({ type: 'open-session' })}><Wallet className="h-4 w-4" /> Abrir caja</button>
            )
          ) : tab === 'comprobantes' ? (
            <button
              className="btn-primary"
              onClick={() => setModal({ type: 'charge' })}
              disabled={!hasOpenSession}
              title={!hasOpenSession ? 'Abra la caja del día para registrar cobros' : undefined}
            >
              <Plus className="h-4 w-4" /> Registrar cobro
            </button>
          ) : (
            <button className="btn-primary" onClick={() => setModal({ type: 'affiliation' })}><ShieldPlus className="h-4 w-4" /> Nueva afiliación</button>
          )
        }
      />

      <KpiStrip items={kpis} />

      <ModuleWorkspace>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
          <Tabs
            size="sm"
            active={tab}
            onChange={(value) => setTab(value as CashTab)}
            tabs={[
              { id: 'caja', label: 'Caja del día', icon: Wallet },
              { id: 'comprobantes', label: 'Comprobantes', icon: ReceiptText },
              { id: 'coberturas', label: 'Coberturas y seguros', icon: ShieldCheck },
            ]}
          />

          {tab === 'caja' && currentSession && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
              <SearchField value={movQuery} onChange={setMovQuery} placeholder="Buscar movimiento…" className="w-full sm:w-52" inputClassName="!h-9 !text-[12px]" />
              <select
                value={movType}
                onChange={(e) => setMovType(e.target.value as 'todos' | CashMovementType)}
                className="field-select !h-9 w-full sm:w-[150px] !text-[12px]"
                aria-label="Filtrar movimientos por tipo"
              >
                <option value="todos">Tipo: todos</option>
                <option value="ingreso">Solo ingresos</option>
                <option value="egreso">Solo egresos</option>
              </select>
            </div>
          )}

          {tab === 'comprobantes' && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1.5">
              <SearchField value={rcQuery} onChange={setRcQuery} placeholder="Buscar comprobante" className="w-full sm:w-[170px]" inputClassName="!h-9 !text-[12px]" />
              <select
                value={rcType}
                onChange={(e) => setRcType(e.target.value as 'todos' | ReceiptType)}
                className="field-select !h-9 w-full sm:w-[122px] !text-[12px]"
                aria-label="Filtrar por tipo de comprobante"
              >
                <option value="todos">Tipo: todos</option>
                <option value="boleta">Boletas</option>
                <option value="factura">Facturas</option>
              </select>
              <select
                value={rcStatus}
                onChange={(e) => setRcStatus(e.target.value as 'todos' | ReceiptStatus)}
                className="field-select !h-9 w-full sm:w-[140px] !text-[12px]"
                aria-label="Filtrar por estado del comprobante"
              >
                <option value="todos">Estado: todos</option>
                <option value="pagado">Pagados</option>
                <option value="pendiente">Pendientes</option>
                <option value="anulado">Anulados</option>
              </select>
              <DateField
                value={rcDate}
                onChange={setRcDate}
                clearable
                placeholder="Fecha: todas"
                ariaLabel="Filtrar por fecha de emisión"
                quick={['today']}
                className="w-full sm:w-[152px]"
                buttonClassName="!h-9 !text-[12px]"
              />
            </div>
          )}

          {tab === 'coberturas' && (
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1.5">
              <Segmented
                value={insView}
                onChange={setInsView}
                options={[
                  { value: 'afiliados', label: 'Afiliados' },
                  { value: 'planes', label: 'Planes' },
                ]}
              />
              {insView === 'afiliados' ? (
                <>
                  <SearchField value={affQuery} onChange={setAffQuery} placeholder="Buscar paciente…" className="w-full sm:w-44" inputClassName="!h-9 !text-[12px]" />
                  <select
                    value={affInsurer}
                    onChange={(e) => setAffInsurer(e.target.value)}
                    className="field-select !h-9 w-full sm:w-[140px] !text-[12px]"
                    aria-label="Filtrar afiliaciones por seguro"
                  >
                    <option value="todos">Seguro: todos</option>
                    {insurers.map((insurer) => <option key={insurer.id} value={insurer.id}>{insurer.shortName}</option>)}
                  </select>
                  <select
                    value={affStatus}
                    onChange={(e) => setAffStatus(e.target.value as 'todos' | AffiliationStatus)}
                    className="field-select !h-9 w-full sm:w-[135px] !text-[12px]"
                    aria-label="Filtrar afiliaciones por estado"
                  >
                    <option value="todos">Estado: todos</option>
                    <option value="activo">Activo</option>
                    <option value="suspendido">Suspendido</option>
                    <option value="vencido">Vencido</option>
                  </select>
                </>
              ) : (
                <>
                  <SearchField value={planQuery} onChange={setPlanQuery} placeholder="Buscar plan o seguro…" className="w-full sm:w-52" inputClassName="!h-9 !text-[12px]" />
                  <select
                    value={planInsurer}
                    onChange={(e) => setPlanInsurer(e.target.value)}
                    className="field-select !h-9 w-full sm:w-[150px] !text-[12px]"
                    aria-label="Filtrar planes por seguro"
                  >
                    <option value="todos">Seguro: todos</option>
                    {insurers.map((insurer) => <option key={insurer.id} value={insurer.id}>{insurer.shortName}</option>)}
                  </select>
                </>
              )}
            </div>
          )}
        </div>

        {tab === 'caja' && !currentSession && (
          <div className="flex min-h-0 flex-1 items-center justify-center bg-[#fbfaf7]">
            <EmptyState
              icon={Wallet}
              title="Caja cerrada sin sesiones"
              description="Abra la caja del día para registrar el fondo inicial, los movimientos y los cobros en efectivo."
              action={<button className="btn-primary" onClick={() => setModal({ type: 'open-session' })}><Wallet className="h-4 w-4" /> Abrir caja del día</button>}
            />
          </div>
        )}

        {tab === 'caja' && currentSession && (
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-line-soft bg-[#fbfaf7] px-4 py-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                <span className="flex items-center gap-2">
                  <Pill tone={currentSession.status === 'abierta' ? 'brand' : 'neutral'}>{currentSession.status === 'abierta' ? 'Caja abierta' : 'Caja cerrada'}</Pill>
                  <span className="font-mono font-semibold text-ink-soft">{currentSession.code}</span>
                </span>
                <span>Apertura {formatTime(currentSession.openedAt)} · {currentSession.openedBy}</span>
                <span>
                  {currentSession.status === 'abierta'
                    ? `${movements.length} ${movements.length === 1 ? 'movimiento' : 'movimientos'} · ${summary?.receiptsCount ?? 0} cobros en la sesión`
                    : `Cierre ${currentSession.closedAt ? formatTime(currentSession.closedAt) : '—'} · ${currentSession.closedBy ?? '—'}`}
                </span>
              </div>
              {currentSession.status === 'abierta' && summary && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                  <span className="font-semibold text-ink-soft">Cobros por método:</span>
                  {PAYMENT_METHODS.every((method) => summary.receiptsByMethod[method] <= 0) ? (
                    <span>Sin cobros registrados</span>
                  ) : (
                    PAYMENT_METHODS.filter((method) => summary.receiptsByMethod[method] > 0).map((method) => (
                      <span key={method}>{method}: <span className="font-bold text-ink">{currency(summary.receiptsByMethod[method])}</span></span>
                    ))
                  )}
                </div>
              )}
              {currentSession.status === 'cerrada' && summary && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px]">
                  <span>Contado: <span className="font-extrabold text-ink">{currency(summary.countedAmount ?? 0)}</span></span>
                  <span className={cn('font-bold', (summary.difference ?? 0) === 0 ? 'text-brand-700' : 'text-coral-700')}>
                    {(summary.difference ?? 0) === 0
                      ? 'Caja cuadrada'
                      : `${(summary.difference ?? 0) > 0 ? 'Sobrante' : 'Faltante'} ${currency(Math.abs(summary.difference ?? 0))}`}
                  </span>
                </div>
              )}
            </div>

            <TableScroll>
              {movementRows.length === 0 ? (
                <EmptyState
                  icon={HandCoins}
                  title={movements.length === 0 ? 'Sin movimientos en esta sesión' : 'Sin movimientos que coincidan'}
                  description={movements.length === 0
                    ? 'El saldo inicial ya quedó registrado en la apertura. Agregue ingresos o egresos manuales si ocurren durante el turno.'
                    : 'Ajuste el buscador o el tipo de movimiento para ver otros registros.'}
                  action={movements.length === 0 && currentSession.status === 'abierta'
                    ? <button className="btn-secondary" onClick={() => setModal({ type: 'movement', movementType: 'ingreso' })}><Plus className="h-4 w-4" /> Registrar movimiento</button>
                    : undefined}
                />
              ) : (
                <table className="table-base table-compact table-dense w-full table-fixed min-w-[680px] lg:min-w-0">
                  <thead>
                    <tr>
                      <th className="w-[12%]">Hora</th>
                      <th className="w-[19%]">Movimiento</th>
                      <th className="w-[35%]">Descripción</th>
                      <th className="w-[14%]">Método</th>
                      <th className="w-[20%] text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movementPager.items.map((movement) => {
                      const meta = MOVEMENT_TYPE_META[movement.type]
                      return (
                        <tr key={movement.id}>
                          <td className="overflow-hidden">
                            <p className="whitespace-nowrap text-[12px] font-bold text-ink">{formatTime(movement.date)}</p>
                            <p className="mt-0.5 truncate text-[10px] font-medium text-muted">{formatDate(movement.date, 'short')}</p>
                          </td>
                          <td className="overflow-hidden">
                            <Pill tone={meta.tone}>{meta.label}</Pill>
                            <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">{movement.category}</p>
                          </td>
                          <td className="overflow-hidden">
                            <p className="truncate text-[12px] font-semibold text-ink" title={movement.description}>{movement.description}</p>
                            <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">
                              {movement.reference ? `Ref. ${movement.reference} · ` : ''}{movement.createdBy}
                            </p>
                          </td>
                          <td className="overflow-hidden">
                            <p className="truncate text-[11.5px] font-semibold text-ink-soft">{movement.method}</p>
                          </td>
                          <td className={cn('whitespace-nowrap text-right text-[13px] font-extrabold', movement.type === 'ingreso' ? 'text-brand-700' : 'text-coral-700')}>
                            {movement.type === 'ingreso' ? '+ ' : '− '}{currency(movement.amount)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </TableScroll>

            {movementRows.length > 0 && (
              <Pagination
                page={movementPager.page}
                totalPages={movementPager.totalPages}
                total={movementPager.total}
                from={movementPager.from}
                to={movementPager.to}
                onPageChange={movementPager.setPage}
                label="movimientos"
              />
            )}
          </>
        )}

        {tab === 'comprobantes' && (
          <ReceiptsTab
            receipts={receipts}
            patientById={patientById}
            hasOpenSession={hasOpenSession}
            query={rcQuery}
            typeFilter={rcType}
            statusFilter={rcStatus}
            dateFilter={rcDate}
            onSettle={(receipt) => setModal({ type: 'settle', receiptId: receipt.id })}
            onVoid={(receipt) => setModal({ type: 'void', receiptId: receipt.id })}
          />
        )}

        {tab === 'coberturas' && (
          <InsuranceTab
            view={insView}
            affiliations={affiliations}
            plans={plans}
            insurers={insurers}
            patientById={patientById}
            affQuery={affQuery}
            affInsurer={affInsurer}
            affStatus={affStatus}
            planQuery={planQuery}
            planInsurer={planInsurer}
            onEdit={(affiliation) => setModal({ type: 'affiliation', affiliationId: affiliation.id })}
            onToggleStatus={(affiliation) => void toggleAffiliation(affiliation)}
            onNew={() => setModal({ type: 'affiliation' })}
          />
        )}
      </ModuleWorkspace>

      {modal?.type === 'open-session' && <OpenCashModal onClose={() => setModal(null)} />}
      {modal?.type === 'close-session' && summary && <CloseCashModal summary={summary} onClose={() => setModal(null)} />}
      {modal?.type === 'movement' && currentSession && (
        <MovementModal sessionId={currentSession.id} initialType={modal.movementType} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'charge' && <ChargeModal onClose={() => setModal(null)} />}
      {settleReceipt && (
        <SettleReceiptModal
          receipt={settleReceipt}
          patientName={patientById.get(settleReceipt.patientId)?.name ?? 'Paciente'}
          hasOpenSession={hasOpenSession}
          onClose={() => setModal(null)}
        />
      )}
      {voidReceipt && (
        <VoidReceiptModal
          receipt={voidReceipt}
          patientName={patientById.get(voidReceipt.patientId)?.name ?? 'Paciente'}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'affiliation' && <AffiliationModal affiliation={editAffiliation} onClose={() => setModal(null)} />}
    </ModulePage>
  )
}
