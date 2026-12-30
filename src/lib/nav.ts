import {
  BellRing, BedDouble, BookUser, CalendarDays, DoorOpen, FlaskConical, HeartPulse, LayoutDashboard, Pill, ReceiptText,
  ScrollText, Siren, Stethoscope, Wallet, Workflow, type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: LucideIcon
  group: string
  description: string
  keywords: string
}

export const navItems: NavItem[] = [
  { to: '/', label: 'Inicio', shortLabel: 'Inicio', icon: LayoutDashboard, group: 'Panel general', description: 'Pulso diario de la clínica y accesos rápidos', keywords: 'dashboard inicio panel resumen' },
  { to: '/hospitalizacion', label: 'Hospitalización', shortLabel: 'Hospitalización', icon: BedDouble, group: 'Operación clínica', description: 'Ingresos, camas, ocupación y historial de estancias', keywords: 'camas ingresos egresos hospitalizados ocupacion' },
  { to: '/emergencia', label: 'Emergencia y triaje', shortLabel: 'Emergencia', icon: Siren, group: 'Operación clínica', description: 'Llegadas, triaje I–V, cola de atención y evolución', keywords: 'emergencia triaje urgencias prioridad rojo naranja amarillo verde azul cola atencion observacion' },
  { to: '/evoluciones', label: 'Evoluciones médicas', shortLabel: 'Evoluciones', icon: Stethoscope, group: 'Operación clínica', description: 'Notas de evolución, diagnósticos e indicaciones', keywords: 'evolucion medico diagnostico indicaciones notas soap' },
  { to: '/enfermeria', label: 'Enfermería', shortLabel: 'Enfermería', icon: HeartPulse, group: 'Operación clínica', description: 'Signos vitales, medicamentos y notas de turno', keywords: 'enfermeria signos vitales medicamentos notas turno' },
  { to: '/historias', label: 'Historias clínicas', shortLabel: 'Historias', icon: BookUser, group: 'Operación clínica', description: 'Padrón de pacientes e historial clínico completo', keywords: 'pacientes historia clinica alergias antecedentes recetas' },
  { to: '/agenda', label: 'Agenda de citas', shortLabel: 'Agenda', icon: CalendarDays, group: 'Operación clínica', description: 'Calendario, disponibilidad médica y sala de espera', keywords: 'citas agenda calendario consulta reprogramar confirmar' },
  { to: '/laboratorio', label: 'Laboratorio clínico', shortLabel: 'Laboratorio', icon: FlaskConical, group: 'Diagnóstico y tratamiento', description: 'Solicitudes, muestras, resultados y validación', keywords: 'laboratorio examenes muestras resultados validacion' },
  { to: '/farmacia', label: 'Farmacia', shortLabel: 'Farmacia', icon: Pill, group: 'Diagnóstico y tratamiento', description: 'Catálogo, stock, lotes, recetas y ventas', keywords: 'farmacia medicamentos stock inventario recetas ventas lotes' },
  { to: '/cuentas', label: 'Servicios y cuentas', shortLabel: 'Cuentas', icon: ReceiptText, group: 'Gestión y continuidad', description: 'Cargos, consumos, pagos y estado de cuenta', keywords: 'cuentas facturacion cargos pagos consumos servicios' },
  { to: '/caja', label: 'Caja y seguros', shortLabel: 'Caja', icon: Wallet, group: 'Gestión y continuidad', description: 'Caja del día, comprobantes y coberturas de pacientes', keywords: 'caja cobros boletas facturas comprobantes seguros coberturas sis essalud copagos arqueo cierre' },
  { to: '/altas', label: 'Alta y egreso', shortLabel: 'Altas', icon: DoorOpen, group: 'Gestión y continuidad', description: 'Altas médicas, resumen, receta y cierre administrativo', keywords: 'alta egreso resumen medicacion cierre administrativo' },
  { to: '/recordatorios', label: 'Recordatorios', shortLabel: 'Recordatorios', icon: BellRing, group: 'Gestión y continuidad', description: 'Correos automáticos, plantillas e historial de envíos', keywords: 'recordatorios correos plantillas notificaciones automatizacion' },
  { to: '/flujos', label: 'Flujos integrados', shortLabel: 'Flujos', icon: Workflow, group: 'Gestión y continuidad', description: 'Mapa de procesos que conectan todos los módulos', keywords: 'flujos integracion procesos ecosistema hospitalizacion consulta laboratorio farmacia' },
  { to: '/auditoria', label: 'Auditoría', shortLabel: 'Auditoría', icon: ScrollText, group: 'Gestión y continuidad', description: 'Bitácora de acciones, cambios y eventos del sistema', keywords: 'auditoria bitacora eventos registro trazabilidad acciones cambios seguridad' },
]

export const navGroups = ['Panel general', 'Operación clínica', 'Diagnóstico y tratamiento', 'Gestión y continuidad']

export const pageMeta: { pattern: RegExp; label: string; eyebrow: string }[] = [
  { pattern: /^\/$/, label: 'Inicio', eyebrow: 'Panel general' },
  { pattern: /^\/hospitalizacion/, label: 'Hospitalización', eyebrow: 'Operación clínica' },
  { pattern: /^\/emergencia/, label: 'Emergencia y triaje', eyebrow: 'Operación clínica' },
  { pattern: /^\/evoluciones/, label: 'Evoluciones médicas', eyebrow: 'Operación clínica' },
  { pattern: /^\/enfermeria/, label: 'Enfermería', eyebrow: 'Operación clínica' },
  { pattern: /^\/historias/, label: 'Historias clínicas', eyebrow: 'Operación clínica' },
  { pattern: /^\/agenda/, label: 'Agenda de citas', eyebrow: 'Operación clínica' },
  { pattern: /^\/laboratorio/, label: 'Laboratorio clínico', eyebrow: 'Diagnóstico y tratamiento' },
  { pattern: /^\/farmacia/, label: 'Farmacia', eyebrow: 'Diagnóstico y tratamiento' },
  { pattern: /^\/cuentas/, label: 'Servicios y cuentas', eyebrow: 'Gestión y continuidad' },
  { pattern: /^\/caja/, label: 'Caja y seguros', eyebrow: 'Gestión y continuidad' },
  { pattern: /^\/altas/, label: 'Alta y egreso', eyebrow: 'Gestión y continuidad' },
  { pattern: /^\/recordatorios/, label: 'Recordatorios', eyebrow: 'Gestión y continuidad' },
  { pattern: /^\/flujos/, label: 'Flujos integrados', eyebrow: 'Gestión y continuidad' },
  { pattern: /^\/auditoria/, label: 'Auditoría', eyebrow: 'Gestión y continuidad' },
]
