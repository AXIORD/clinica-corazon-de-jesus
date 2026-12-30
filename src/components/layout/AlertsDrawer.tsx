import { useNavigate } from 'react-router-dom'
import { ArrowRight, BellRing, CheckCheck } from 'lucide-react'
import { Drawer, Pill, toneSoft } from '../ui'
import { useClinic } from '../../store/ClinicContext'
import { getClinicAlerts } from '../../lib/alerts'
import { cn } from '../../lib/utils'

export function AlertsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useClinic()
  const navigate = useNavigate()
  const alerts = getClinicAlerts(state)

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="md"
      eyebrow="Notificaciones operativas"
      title="Centro de alertas"
      subtitle={`${alerts.length} avisos generados por los módulos conectados.`}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cerrar</button>
          <button
            className="btn-primary"
            onClick={() => { navigate('/recordatorios'); onClose() }}
          >
            Historial de notificaciones <ArrowRight className="h-4 w-4" />
          </button>
        </>
      }
    >
      <div className="mb-4 flex items-center gap-2 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-[12.5px] font-semibold text-brand-800">
        <CheckCheck className="h-4 w-4 shrink-0" />
        Alertas calculadas en tiempo real con la información de los módulos.
      </div>
      <div className="space-y-2.5">
        {alerts.map((alert) => {
          const Icon = alert.icon
          return (
            <button
              key={alert.id}
              onClick={() => { navigate(alert.to); onClose() }}
              className="group flex w-full items-start gap-3.5 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-brand-200 hover:bg-brand-50/30"
            >
              <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', toneSoft[alert.tone])}>
                <Icon className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <Pill tone={alert.tone}>{alert.tag}</Pill>
                </div>
                <p className="text-[13.5px] font-extrabold leading-snug text-ink">{alert.title}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{alert.description}</p>
              </div>
              <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
            </button>
          )
        })}
        {alerts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line p-8 text-center">
            <BellRing className="mx-auto h-6 w-6 text-brand-500" />
            <p className="mt-3 text-sm font-bold">Sin alertas pendientes</p>
          </div>
        )}
      </div>
    </Drawer>
  )
}
