import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  BedDouble, Bell, CalendarDays, ChevronDown, FlaskConical, Info, Menu, PanelLeftClose, PanelLeftOpen, Plus, RotateCcw, Siren, Stethoscope, UserPlus, X,
} from 'lucide-react'
import { useClinic } from '../../store/ClinicContext'
import { navGroups, navItems } from '../../lib/nav'
import { getClinicAlerts } from '../../lib/alerts'
import { cn, formatLongDay } from '../../lib/utils'
import { Avatar, ToastViewport } from '../ui'
import { LogoMark } from '../Logo'
import { SearchPalette } from './SearchPalette'
import { AlertsDrawer } from './AlertsDrawer'

function SidebarContent({
  collapsed, openGroup, onToggleGroup, onNavigate, onToggleCollapse, onCloseMobile,
}: {
  collapsed: boolean
  openGroup: string | null
  onToggleGroup: (group: string) => void
  onNavigate?: () => void
  onToggleCollapse?: () => void
  onCloseMobile?: () => void
}) {
  const { pathname } = useLocation()
  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`))
  const isCollapsible = (group: string) => group !== 'Panel general'

  return (
    <div className="flex h-full min-h-0 flex-col">
      {collapsed ? (
        <div className="flex flex-col items-center gap-3 pb-3 pt-5">
          <Link to="/" onClick={onNavigate} aria-label="Ir al inicio">
            <LogoMark size={40} />
          </Link>
          {onToggleCollapse && (
            <button onClick={onToggleCollapse} className="sidebar-icon-btn flex h-8 w-8 items-center justify-center rounded-lg text-brand-100/60 hover:bg-white/10 hover:text-white" aria-label="Expandir menú">
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 px-5 pb-5 pt-5">
          <Link to="/" onClick={onNavigate} className="flex min-w-0 items-center gap-3">
            <LogoMark size={42} />
            <span className="min-w-0">
              <span className="block text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-brand-200/60">Clínica</span>
              <span className="block truncate text-[15px] font-bold leading-tight tracking-[-0.025em] text-white">Corazón de Jesús</span>
            </span>
          </Link>
          {onCloseMobile ? (
            <button onClick={onCloseMobile} className="sidebar-icon-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-brand-100/70 hover:bg-white/10 hover:text-white" aria-label="Cerrar menú">
              <X className="h-4 w-4" />
            </button>
          ) : onToggleCollapse && (
            <button onClick={onToggleCollapse} className="sidebar-icon-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-brand-100/55 hover:bg-white/10 hover:text-white" aria-label="Contraer menú">
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      <nav className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {navGroups.map((group, groupIndex) => {
          const items = navItems.filter((item) => item.group === group)
          const collapsible = isCollapsible(group)
          const isOpen = openGroup === group
          const hasActive = items.some((item) => isActive(item.to))
          const showItems = collapsed || !collapsible || isOpen
          return (
            <div key={group} className={cn(groupIndex > 0 && 'mt-3', collapsed && 'mt-2 border-t border-white/[0.07] pt-2')}>
              {!collapsed && (
                collapsible ? (
                  <button
                    type="button"
                    onClick={() => onToggleGroup(group)}
                    aria-expanded={isOpen}
                    className={cn(
                      'sidebar-group-toggle flex w-full items-center justify-between gap-2 rounded-lg px-3 pb-2 pt-3.5 text-left text-[12px] font-semibold tracking-[0.01em] hover:bg-white/[0.04]',
                      isOpen || hasActive ? 'text-brand-100/90' : 'text-brand-200/55 hover:text-brand-200/85',
                    )}
                  >
                    <span>{group}</span>
                    <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-200 ease-out', isOpen && 'rotate-180', !isOpen && hasActive && 'text-coral-300/80')} />
                  </button>
                ) : (
                  <div className="px-3 pb-2 pt-3.5 text-[12px] font-semibold tracking-[0.01em] text-brand-200/55">{group}</div>
                )
              )}
              <div className={cn('sidebar-group-grid grid', showItems ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                <div className={cn('sidebar-group-content overflow-hidden', showItems ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0')} aria-hidden={!showItems}>
                  <div className="space-y-1 px-0.5 pb-1">
                    {items.map((item) => {
                      const active = isActive(item.to)
                      const Icon = item.icon
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={onNavigate}
                          title={collapsed ? item.label : undefined}
                          tabIndex={showItems ? undefined : -1}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'sidebar-link group relative flex items-center rounded-xl text-[13px] font-bold',
                            collapsed ? 'mx-auto h-10 w-10 justify-center px-0 py-0' : 'gap-3 px-3 py-2.5',
                            active
                              ? 'sidebar-link-active text-brand-900'
                              : 'text-[#c9dcd8]/78 hover:bg-white/[0.07] hover:text-white',
                          )}
                        >
                          <Icon className={cn('sidebar-icon h-[18px] w-[18px] shrink-0', active ? 'text-coral-500' : 'text-brand-200/70 group-hover:text-white')} strokeWidth={2.1} />
                          {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                        </Link>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </nav>

    </div>
  )
}

const QUICK_ACTIONS = [
  { to: '/historias?nuevo=1', label: 'Nuevo paciente', sub: 'Registrar historia clínica', icon: UserPlus },
  { to: '/agenda?nueva=1', label: 'Agendar cita', sub: 'Disponibilidad médica', icon: CalendarDays },
  { to: '/hospitalizacion?nuevo=1', label: 'Nuevo ingreso', sub: 'Asignar cama y cuenta', icon: BedDouble },
  { to: '/evoluciones?nueva=1', label: 'Nueva evolución', sub: 'Nota clínica SOAP', icon: Stethoscope },
  { to: '/laboratorio?nueva=1', label: 'Solicitud de laboratorio', sub: 'Exámenes y muestra', icon: FlaskConical },
]

export function AppShell() {
  const { state, resetDemo, pushToast } = useClinic()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [openGroup, setOpenGroup] = useState<string | null>(() => {
    const active = navItems.find((item) => item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(`${item.to}/`))
    return active && active.group !== 'Panel general' ? active.group : 'Operación clínica'
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const userMenuRef = useRef<HTMLDivElement>(null)
  const quickMenuRef = useRef<HTMLDivElement>(null)
  const alerts = getClinicAlerts(state)
  const hour = now.getHours()
  const shiftLabel = hour >= 6 && hour < 14 ? 'Turno mañana' : hour >= 14 && hour < 22 ? 'Turno tarde' : 'Turno noche'
  const dateLabel = `${formatLongDay(now)} de ${now.getFullYear()}`
  const timeLabel = new Intl.DateTimeFormat('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true }).format(now)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setUserMenuOpen(false)
    setQuickOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    const active = navItems.find((item) => item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(`${item.to}/`))
    if (active && active.group !== 'Panel general') setOpenGroup(active.group)
  }, [pathname])

  const toggleGroup = (group: string) => setOpenGroup((prev) => (prev === group ? null : group))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
      if (e.key === 'Escape') {
        setQuickOpen(false)
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false)
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target as Node)) setQuickOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div className="flex min-h-screen bg-canvas lg:h-screen lg:overflow-hidden">
      <aside className={cn('sidebar-panel no-print sidebar-texture sticky top-0 hidden h-screen shrink-0 flex-col shadow-sidebar lg:flex', collapsed ? 'w-[78px]' : 'w-[268px]')}>
        <SidebarContent collapsed={collapsed} openGroup={openGroup} onToggleGroup={toggleGroup} onToggleCollapse={() => setCollapsed((prev) => !prev)} />
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-brand-950/55 backdrop-blur-[2px] animate-fade-in" onClick={() => setMobileOpen(false)} />
          <aside className="sidebar-texture absolute left-0 top-0 h-full w-[290px] max-w-[86vw] shadow-float animate-slide-in-left">
            <SidebarContent collapsed={false} openGroup={openGroup} onToggleGroup={toggleGroup} onNavigate={() => setMobileOpen(false)} onCloseMobile={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:min-h-0 lg:overflow-hidden">
        <header className="no-print sticky top-0 z-40 shrink-0 border-b border-line/70 bg-white/80 backdrop-blur-xl">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-7">
            <button onClick={() => setMobileOpen(true)} className="icon-btn h-10 w-10 shrink-0 lg:hidden" aria-label="Abrir menú">
              <Menu className="h-[18px] w-[18px]" />
            </button>

            <div className="flex min-w-0 items-center gap-2.5">
              <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-700 sm:flex">
                <CalendarDays className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-semibold leading-tight text-ink">{dateLabel}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10.5px] font-medium leading-tight text-muted">
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </span>
                  {shiftLabel} · {timeLabel}
                </p>
              </div>
            </div>

            <span className="mx-1 hidden h-6 w-px bg-line sm:block" />

            <div className="relative" ref={quickMenuRef}>
              <button
                type="button"
                onClick={() => setQuickOpen((prev) => !prev)}
                aria-expanded={quickOpen}
                aria-haspopup="menu"
                className="hidden h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[12px] font-semibold text-ink-soft transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-900 sm:flex"
              >
                <Plus className="h-4 w-4 text-brand-600" /> Acciones rápidas
                <ChevronDown className={cn('h-3.5 w-3.5 text-muted transition-transform', quickOpen && 'rotate-180')} />
              </button>
              {quickOpen && (
                <div role="menu" className="absolute left-0 top-[calc(100%+10px)] z-50 w-[310px] overflow-hidden rounded-2xl border border-line bg-white shadow-float animate-scale-in">
                  <div className="border-b border-line-soft bg-[#fbfaf6] px-4 py-3">
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.13em] text-muted">Crear o registrar</p>
                  </div>
                  <div className="p-2">
                    {QUICK_ACTIONS.map((action) => {
                      const Icon = action.icon
                      return (
                        <Link
                          key={action.to}
                          to={action.to}
                          role="menuitem"
                          onClick={() => setQuickOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-brand-50"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-100 bg-brand-50 text-brand-700">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12px] font-semibold text-ink">{action.label}</span>
                            <span className="mt-0.5 block truncate text-[10.5px] font-medium text-muted">{action.sub}</span>
                          </span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="ml-auto flex items-center gap-2.5">
              <a href="tel:015813115" className="hidden h-10 items-center gap-2 rounded-xl border border-coral-100 bg-coral-50/70 px-3 text-[12px] font-semibold text-coral-700 transition hover:border-coral-200 hover:bg-coral-100/70 xl:flex">
                <Siren className="h-4 w-4" />
                Emergencia 24 h
                <span className="font-bold">· (01) 581-3115</span>
              </a>

              <button onClick={() => setAlertsOpen(true)} className="icon-btn h-10 w-auto gap-1.5 px-3" aria-label="Abrir centro de alertas">
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && <span className="text-[11px] font-semibold text-coral-700">{alerts.length}</span>}
              </button>

              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex h-10 items-center gap-2.5 rounded-xl border border-line bg-white pl-1.5 pr-3 transition hover:border-brand-200 hover:bg-[#fdfcf9]"
                  aria-label="Menú de usuario"
                >
                  <Avatar name="Valeria Quispe" tone="teal" size="sm" />
                  <span className="hidden text-left md:block">
                    <span className="block text-[12px] font-extrabold leading-tight text-ink">Dra. Valeria Quispe</span>
                    <span className="block text-[10px] font-semibold leading-tight text-muted">Directora médica</span>
                  </span>
                  <ChevronDown className={cn('h-3.5 w-3.5 text-muted transition-transform', userMenuOpen && 'rotate-180')} />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 overflow-hidden rounded-2xl border border-line bg-white shadow-float animate-scale-in">
                    <div className="flex items-center gap-3 border-b border-line-soft bg-[#fbfaf6] px-4 py-3.5">
                      <Avatar name="Valeria Quispe" tone="teal" size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-extrabold text-ink">Dra. Valeria Quispe</p>
                        <p className="truncate text-[11.5px] text-muted">Directora médica · CMP 42871</p>
                      </div>
                    </div>
                    <div className="p-2">
                      <button
                        onClick={() => { pushToast({ title: 'Sistema de Gestión Clínica Integral', description: 'Todos los módulos comparten la misma información clínica y administrativa.', variant: 'info' }); setUserMenuOpen(false) }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-bold text-ink-soft transition hover:bg-brand-50 hover:text-brand-900"
                      >
                        <Info className="h-4 w-4" /> Acerca del sistema
                      </button>
                      <button
                        onClick={() => { resetDemo(); setUserMenuOpen(false) }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-bold text-ink-soft transition hover:bg-coral-50 hover:text-coral-700"
                      >
                        <RotateCcw className="h-4 w-4" /> Restablecer datos
                      </button>
                    </div>
                    <div className="border-t border-line-soft px-4 py-3 text-[11px] leading-relaxed text-muted">
                      <span className="font-bold text-ink-soft">Clínica Corazón de Jesús S.A.C.</span><br />
                      Central (01) 581-3115 · Cel. 903 208 962
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1560px] flex-1 flex-col px-4 pb-10 pt-5 sm:px-6 lg:min-h-0 lg:overflow-hidden lg:px-7 lg:pb-4 lg:pt-3.5">
          <Outlet />
        </main>
      </div>

      <SearchPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <AlertsDrawer open={alertsOpen} onClose={() => setAlertsOpen(false)} />
      <ToastViewport />
    </div>
  )
}
