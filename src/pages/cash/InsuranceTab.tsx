import { useMemo } from 'react'
import { Search, ShieldCheck } from 'lucide-react'
import type { Patient } from '../../types'
import type { Affiliation, AffiliationStatus, CoveragePlan, Insurer } from '../../services/contracts'
import { PatientInline } from '../../components/PatientInline'
import { EmptyState, Pill } from '../../components/ui'
import { Pagination, TableScroll } from '../../components/Module'
import { usePagination } from '../../lib/usePagination'
import { AFFILIATION_STATUS_META, INSURER_KIND_LABEL, copayLabel } from '../../lib/cash'
import { ageLabel, cn, currency, formatDate } from '../../lib/utils'

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function InsuranceTab({
  view, affiliations, plans, insurers, patientById, affQuery, affInsurer, affStatus, planQuery, planInsurer,
  onEdit, onToggleStatus, onNew,
}: {
  view: 'afiliados' | 'planes'
  affiliations: Affiliation[]
  plans: CoveragePlan[]
  insurers: Insurer[]
  patientById: Map<string, Patient>
  affQuery: string
  affInsurer: string
  affStatus: 'todos' | AffiliationStatus
  planQuery: string
  planInsurer: string
  onEdit: (affiliation: Affiliation) => void
  onToggleStatus: (affiliation: Affiliation) => void
  onNew: () => void
}) {
  const insurerById = useMemo(() => new Map(insurers.map((insurer) => [insurer.id, insurer])), [insurers])
  const planById = useMemo(() => new Map(plans.map((plan) => [plan.id, plan])), [plans])

  const affiliationRows = useMemo(() => {
    const q = normalize(affQuery.trim())
    return affiliations
      .filter((item) => {
        if (affInsurer !== 'todos' && item.insurerId !== affInsurer) return false
        if (affStatus !== 'todos' && item.status !== affStatus) return false
        if (!q) return true
        const patient = patientById.get(item.patientId)
        const insurer = insurerById.get(item.insurerId)
        const plan = planById.get(item.planId)
        return normalize(`${patient?.name ?? ''} ${patient?.dni ?? ''} ${patient?.historyNumber ?? ''} ${item.memberCode} ${plan?.name ?? ''} ${insurer?.shortName ?? ''}`).includes(q)
      })
      .sort((a, b) => (patientById.get(a.patientId)?.name ?? '').localeCompare(patientById.get(b.patientId)?.name ?? '', 'es', { sensitivity: 'base' }))
  }, [affiliations, patientById, insurerById, planById, affQuery, affInsurer, affStatus])
  const affiliationPager = usePagination(affiliationRows, 10, `${affQuery}|${affInsurer}|${affStatus}`)

  const planRows = useMemo(() => {
    const q = normalize(planQuery.trim())
    return plans.filter((plan) => {
      if (planInsurer !== 'todos' && plan.insurerId !== planInsurer) return false
      if (!q) return true
      const insurer = insurerById.get(plan.insurerId)
      return normalize(`${plan.name} ${plan.code} ${plan.description} ${insurer?.name ?? ''} ${insurer?.shortName ?? ''}`).includes(q)
    })
  }, [plans, insurerById, planQuery, planInsurer])
  const planPager = usePagination(planRows, 10, `${planQuery}|${planInsurer}`)

  if (view === 'planes') {
    return (
      <>
        <TableScroll>
          {planRows.length === 0 ? (
            <EmptyState icon={Search} title="Sin planes que coincidan" description="Ajuste el buscador o el seguro seleccionado para ver otros planes de cobertura." />
          ) : (
            <table className="table-base table-compact table-dense w-full table-fixed min-w-[720px] lg:min-w-0">
              <thead>
                <tr>
                  <th className="w-[27%]">Plan</th>
                  <th className="w-[16%]">Seguro</th>
                  <th className="w-[25%]">Cobertura y copago</th>
                  <th className="w-[18%]">Tope anual y carencia</th>
                  <th className="w-[14%]">Estado</th>
                </tr>
              </thead>
              <tbody>
                {planPager.items.map((plan) => {
                  const insurer = insurerById.get(plan.insurerId)
                  const active = plan.active
                  return (
                    <tr key={plan.id}>
                      <td className="overflow-hidden">
                        <p className="truncate text-[12.5px] font-bold leading-tight text-ink">{plan.name}</p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium leading-tight text-muted" title={plan.description}>
                          <span className="font-mono font-semibold">{plan.code}</span> · {plan.description}
                        </p>
                      </td>
                      <td className="overflow-hidden">
                        <p className="truncate text-[12px] font-semibold text-ink">{insurer?.shortName ?? '—'}</p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">{insurer ? INSURER_KIND_LABEL[insurer.kind] : '—'}</p>
                      </td>
                      <td className="overflow-hidden">
                        <p className="truncate text-[12px] font-bold text-ink">
                          <span className="font-display text-[14px]">{plan.coveragePercent}%</span> de cobertura · <span className="font-semibold text-ink-soft">Copago: {copayLabel(plan)}</span>
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">
                          Consulta {plan.consultationCoverage}% · Emergencia {plan.emergencyCoverage}% · Hosp. {plan.hospitalizationCoverage}%
                        </p>
                      </td>
                      <td className="overflow-hidden">
                        <p className="truncate text-[12px] font-semibold text-ink">
                          {plan.maxAnnualAmount && plan.maxAnnualAmount > 0 ? currency(plan.maxAnnualAmount) : 'Sin tope anual'}
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">
                          {plan.waitingPeriodDays && plan.waitingPeriodDays > 0 ? `Carencia ${plan.waitingPeriodDays} días` : 'Sin carencia'}
                        </p>
                      </td>
                      <td>
                        <Pill tone={active ? 'green' : 'neutral'}>{active ? 'Vigente' : 'Inactivo'}</Pill>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </TableScroll>

        {planRows.length > 0 && (
          <Pagination page={planPager.page} totalPages={planPager.totalPages} total={planPager.total} from={planPager.from} to={planPager.to} onPageChange={planPager.setPage} label="planes" />
        )}
      </>
    )
  }

  return (
    <>
      <TableScroll>
        {affiliationRows.length === 0 ? (
          <EmptyState
            icon={affiliations.length === 0 ? ShieldCheck : Search}
            title={affiliations.length === 0 ? 'Aún no hay pacientes afiliados' : 'Sin afiliaciones que coincidan'}
            description={affiliations.length === 0 ? 'Registre la primera afiliación para gestionar coberturas y copagos.' : 'Ajuste el buscador, el seguro o el estado para ver otras afiliaciones.'}
            action={affiliations.length === 0 ? <button className="btn-primary" onClick={onNew}><ShieldCheck className="h-4 w-4" /> Nueva afiliación</button> : undefined}
          />
        ) : (
          <table className="table-base table-compact table-dense w-full table-fixed min-w-[760px] lg:min-w-0">
            <thead>
              <tr>
                <th className="w-[22%]">Paciente</th>
                <th className="w-[20%]">Plan y seguro</th>
                <th className="w-[14%]">Código</th>
                <th className="w-[15%]">Vigencia</th>
                <th className="w-[11%]">Estado</th>
                <th className="w-[18%] text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {affiliationPager.items.map((affiliation) => {
                const patient = patientById.get(affiliation.patientId)
                const insurer = insurerById.get(affiliation.insurerId)
                const plan = planById.get(affiliation.planId)
                const meta = AFFILIATION_STATUS_META[affiliation.status]
                return (
                  <tr key={affiliation.id}>
                    <td className="overflow-hidden">
                      {patient ? (
                        <PatientInline patient={patient} size="sm" className="max-w-full" subtitle={`${patient.historyNumber} · ${ageLabel(patient.birthDate)}`} />
                      ) : (
                        <span className="text-[12px] font-semibold text-muted">Paciente no disponible</span>
                      )}
                    </td>
                    <td className="overflow-hidden">
                      <p className="truncate text-[12px] font-bold leading-tight text-ink">{plan?.name ?? 'Plan'}</p>
                      <p className="mt-0.5 truncate text-[10.5px] font-medium leading-tight text-muted">
                        {insurer?.shortName ?? 'Seguro'}{plan ? ` · ${plan.coveragePercent}% · ${copayLabel(plan)}` : ''}
                      </p>
                    </td>
                    <td className="overflow-hidden">
                      <p className="truncate font-mono text-[11.5px] font-semibold text-ink-soft" title={affiliation.memberCode}>{affiliation.memberCode}</p>
                    </td>
                    <td className="overflow-hidden">
                      <p className="truncate text-[11.5px] font-semibold text-ink">Desde {formatDate(affiliation.validFrom, 'short')}</p>
                      <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted">
                        {affiliation.validUntil ? `Hasta ${formatDate(affiliation.validUntil, 'short')}` : 'Sin vencimiento'}
                      </p>
                    </td>
                    <td className="overflow-hidden">
                      <Pill tone={meta.tone}>{meta.label}</Pill>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(affiliation)}
                          className="btn-secondary btn-sm whitespace-nowrap !px-2 !py-1.5 !text-[11px]"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStatus(affiliation)}
                          className={cn(
                            'btn-ghost btn-sm whitespace-nowrap !px-2 !py-1.5 !text-[11px]',
                            affiliation.status === 'activo' ? '!text-coral-700 hover:!bg-coral-50 hover:!text-coral-700' : '!text-brand-700 hover:!bg-brand-50 hover:!text-brand-800',
                          )}
                        >
                          {affiliation.status === 'activo' ? 'Suspender' : 'Reactivar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </TableScroll>

      {affiliationRows.length > 0 && (
        <Pagination page={affiliationPager.page} totalPages={affiliationPager.totalPages} total={affiliationPager.total} from={affiliationPager.from} to={affiliationPager.to} onPageChange={affiliationPager.setPage} label="afiliados" />
      )}
    </>
  )
}
