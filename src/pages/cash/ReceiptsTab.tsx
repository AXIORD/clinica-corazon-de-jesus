import { useMemo } from 'react'
import { ReceiptText, Search } from 'lucide-react'
import type { Patient } from '../../types'
import type { Receipt, ReceiptStatus, ReceiptType } from '../../services/contracts'
import { PatientInline } from '../../components/PatientInline'
import { EmptyState, Pill } from '../../components/ui'
import { Pagination, TableScroll } from '../../components/Module'
import { usePagination } from '../../lib/usePagination'
import { RECEIPT_STATUS_META, RECEIPT_TYPE_LABEL } from '../../lib/cash'
import { cn, currency, dateKey, formatDate, formatTime, plural } from '../../lib/utils'

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function ReceiptsTab({ receipts, patientById, hasOpenSession, query, typeFilter, statusFilter, dateFilter, onSettle, onVoid }: {
  receipts: Receipt[]
  patientById: Map<string, Patient>
  hasOpenSession: boolean
  query: string
  typeFilter: 'todos' | ReceiptType
  statusFilter: 'todos' | ReceiptStatus
  dateFilter: string
  onSettle: (receipt: Receipt) => void
  onVoid: (receipt: Receipt) => void
}) {
  const rows = useMemo(() => {
    const q = normalize(query.trim())
    return receipts
      .filter((receipt) => {
        if (typeFilter !== 'todos' && receipt.receiptType !== typeFilter) return false
        if (statusFilter !== 'todos' && receipt.status !== statusFilter) return false
        if (dateFilter && dateKey(receipt.date) !== dateFilter) return false
        if (!q) return true
        const patient = patientById.get(receipt.patientId)
        return normalize(`${receipt.code} ${receipt.concept} ${receipt.notes ?? ''} ${patient?.name ?? ''} ${patient?.dni ?? ''} ${patient?.historyNumber ?? ''}`).includes(q)
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [receipts, patientById, query, typeFilter, statusFilter, dateFilter])

  const pager = usePagination(rows, 10, `${query}|${typeFilter}|${statusFilter}|${dateFilter}`)

  const totals = rows.reduce((acc, receipt) => {
    if (receipt.status === 'pagado') acc.paid += receipt.amount
    else if (receipt.status === 'pendiente') acc.pending += receipt.amount
    else acc.voided += receipt.amount
    return acc
  }, { paid: 0, pending: 0, voided: 0 })

  return (
    <>
      {rows.length > 0 && (
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 border-b border-line-soft bg-[#fbfaf7] px-4 py-2 text-[11px] font-medium text-muted">
          <span>{plural(rows.length, 'comprobante encontrado', 'comprobantes encontrados')}</span>
          <span>Pagados: <span className="font-extrabold text-brand-700">{currency(totals.paid)}</span></span>
          <span>Pendientes: <span className="font-extrabold text-amber-700">{currency(totals.pending)}</span></span>
          <span>Anulados: <span className="font-extrabold text-coral-700">{currency(totals.voided)}</span></span>
        </div>
      )}

      <TableScroll>
        {rows.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Sin comprobantes que coincidan"
            description="Ajuste el buscador, el tipo, el estado o la fecha para ver otros comprobantes."
          />
        ) : (
          <table className="table-base table-compact table-dense w-full table-fixed min-w-[760px] lg:min-w-0">
            <thead>
              <tr>
                <th className="w-[13%]">Comprobante</th>
                <th className="w-[22%]">Paciente</th>
                <th className="hidden w-[18%] xl:table-cell">Concepto</th>
                <th className="w-[9%]">Método</th>
                <th className="w-[10%] text-right">Importe</th>
                <th className="w-[11%]">Estado</th>
                <th className="w-[17%] text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pager.items.map((receipt) => {
                const patient = patientById.get(receipt.patientId)
                const status = RECEIPT_STATUS_META[receipt.status]
                return (
                  <tr key={receipt.id} className={cn(receipt.status === 'anulado' && 'opacity-70')}>
                    <td className="overflow-hidden">
                      <p className="truncate font-mono text-[12px] font-bold leading-tight text-ink">{receipt.code}</p>
                      <p className="mt-0.5 truncate text-[10px] font-semibold leading-tight text-muted">
                        {RECEIPT_TYPE_LABEL[receipt.receiptType]} · {formatDate(receipt.date, 'short')} {formatTime(receipt.date)}
                      </p>
                    </td>
                    <td className="overflow-hidden">
                      {patient ? (
                        <PatientInline
                          patient={patient}
                          size="sm"
                          className="max-w-full"
                          subtitle={`${patient.historyNumber} · ${receipt.admissionId ? 'Cuenta' : 'Ambulatorio'}`}
                        />
                      ) : (
                        <span className="text-[12px] font-semibold text-muted">Paciente no disponible</span>
                      )}
                    </td>
                    <td className="hidden overflow-hidden xl:table-cell">
                      <p className="truncate text-[12px] font-semibold leading-tight text-ink" title={receipt.concept}>{receipt.concept}</p>
                      <p className="mt-0.5 truncate text-[10.5px] font-medium leading-tight text-muted" title={receipt.notes}>
                        {receipt.notes ?? 'Sin observaciones'}
                      </p>
                    </td>
                    <td className="overflow-hidden">
                      <p className="truncate text-[11.5px] font-semibold text-ink-soft">{receipt.method}</p>
                      {receipt.notes && <p className="mt-0.5 truncate text-[10px] font-medium text-muted xl:hidden" title={receipt.notes}>{receipt.notes}</p>}
                    </td>
                    <td className={cn('whitespace-nowrap text-right text-[12.5px] font-extrabold', receipt.status === 'anulado' ? 'text-muted line-through' : 'text-ink')}>
                      {currency(receipt.amount)}
                    </td>
                    <td className="overflow-hidden">
                      <Pill tone={status.tone}>{status.label}</Pill>
                      {receipt.status === 'anulado' && receipt.voidReason && (
                        <p className="mt-0.5 truncate text-[10px] font-medium leading-tight text-muted" title={receipt.voidReason}>{receipt.voidReason}</p>
                      )}
                      {receipt.status === 'pendiente' && (
                        <p className="mt-0.5 truncate text-[10px] font-medium leading-tight text-muted">por cobrar</p>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        {receipt.status === 'pendiente' && (
                          <button
                            type="button"
                            onClick={() => onSettle(receipt)}
                            disabled={!hasOpenSession}
                            title={!hasOpenSession ? 'Abre la caja del día para registrar el cobro' : 'Registrar cobro del comprobante'}
                            className="btn-primary btn-sm whitespace-nowrap !px-2.5 !py-1.5 !text-[11px]"
                          >
                            Cobrar
                          </button>
                        )}
                        {receipt.status !== 'anulado' && (
                          <button
                            type="button"
                            onClick={() => onVoid(receipt)}
                            className="btn-ghost btn-sm whitespace-nowrap !px-2 !py-1.5 !text-[11px] !text-coral-700 hover:!bg-coral-50 hover:!text-coral-700"
                          >
                            Anular
                          </button>
                        )}
                        {receipt.status === 'anulado' && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted">
                            <ReceiptText className="h-3.5 w-3.5" /> Cerrado
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </TableScroll>

      {rows.length > 0 && (
        <Pagination page={pager.page} totalPages={pager.totalPages} total={pager.total} from={pager.from} to={pager.to} onPageChange={pager.setPage} label="comprobantes" />
      )}
    </>
  )
}
