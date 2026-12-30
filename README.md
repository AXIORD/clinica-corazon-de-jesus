# Clínica Corazón de Jesús S.A.C. — Sistema de Gestión Clínica Integral

Prototipo frontend navegable y de alta fidelidad para la **Clínica Corazón de Jesús S.A.C.** (Av. Mariscal Benavides N.º 565, San Vicente de Cañete, Lima, Perú).

> Todos los datos, indicadores, correos y documentos son de demostración. El prototipo no representa información clínica real ni cuenta con backend.

## Enlaces

- **App en producción:** https://clinica-corazon-de-jesus.vercel.app/
- **Landing pública:** https://clinica-corazon-de-jesus.vercel.app/landing
- **Repositorio:** https://github.com/AXIORD/clinica-corazon-de-jesus

## Cómo ejecutar

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # compilación de producción
npm run preview   # previsualizar la compilación
```

## Stack

- **React 19 + TypeScript + Vite 8**
- **Tailwind CSS 4** con sistema de diseño propio (paleta petróleo cálido, coral y arena; tipografía única **Geist Variable**)
- **React Router 7** con todos los módulos precargados en un único bundle para navegación instantánea (sin pantallas de “cargando módulo”)
- **Recharts** para tendencias de signos vitales
- **Lucide React** para iconografía
- Estado global con Context + persistencia en `localStorage` (sin servidor)

## Arquitectura de interfaz (20 / 80)

- En escritorio (`lg+`) la aplicación ocupa exactamente el alto del viewport: el sidebar se mantiene fijo y **ningún módulo hace scroll de página**.
- La barra superior es solo utilitaria (búsqueda global, emergencia, alertas y usuario); no repite títulos.
- El **20% superior** concentra un único encabezado con título, una línea breve de contexto, botones de acción y la barra de KPIs (`ModuleHeader` + `KpiStrip`).
- El **80% restante** es el espacio de trabajo del módulo (`ModuleWorkspace`): tabs, búsquedas, filtros, tablas, listados y tarjetas con scroll interno cuando es necesario.
- Los listados maestros, CRUD y transaccionales usan **paginación de 10 registros por página** (`Pagination` + `usePagination`): pacientes, camas/hospitalizaciones, evoluciones, indicaciones, cuentas, movimientos, recetas, inventario, ventas, órdenes de laboratorio, altas, notificaciones y agenda en vista Lista.
- Las tablas paginadas usan `TableScroll`: en escritorio el cuerpo disponible se divide en **10 slots iguales**; con 10 registros llenan todo el espacio y, si hay menos, cada fila conserva el alto de su slot sin estirarse.
- Las acciones que antes eran enlaces de texto con flecha se muestran como **botones** consistentes con el resto de la interfaz.
- En móvil/tablet el flujo pasa a scroll vertical normal para conservar la usabilidad.

## Módulos incluidos

| Módulo | Ruta | Capacidades principales |
| --- | --- | --- |
| Inicio | `/` | Pulso de la clínica, ocupación, agenda, flujos, alertas y actividad |
| Hospitalización | `/hospitalizacion` | Ingresos, mapa de camas, estados, ficha e historial |
| Emergencia y triaje | `/emergencia` | Llegadas, triaje I–V con tiempos objetivo, cola priorizada, evolución rápida y traslado a hospitalización |
| Evoluciones médicas | `/evoluciones` | Notas SOAP, indicaciones, procedimientos e historial cronológico |
| Enfermería | `/enfermeria` | Signos vitales con gráfica, administración de medicamentos, notas y actividades |
| Historias clínicas | `/historias` | Padrón, registro/edición, resumen, evolución, consultas, laboratorio, recetas y documentos |
| Agenda de citas | `/agenda` | Vistas día/semana/mes, disponibilidad, confirmación, llegada, atención, reprogramación y cancelación |
| Laboratorio clínico | `/laboratorio` | Tablero por etapas, muestras, resultados, validación, publicación y reporte |
| Farmacia | `/farmacia` | Recetas, catálogo, stock, lotes, entradas/salidas, movimientos y ventas |
| Servicios y cuentas | `/cuentas` | Cuentas por paciente, cargos, pagos, movimientos y catálogo de tarifas |
| Caja y seguros | `/caja` | Sesión de caja (apertura, ingresos/egresos, cierre y arqueo), boletas/facturas y coberturas SIS, EsSalud, particulares y convenios |
| Alta y egreso | `/altas` | Asistente de alta en 4 pasos, resumen, indicaciones, receta y cierre administrativo |
| Recordatorios | `/recordatorios` | Historial, reenvío, plantillas editables con vista previa y reglas automáticas |
| Flujos integrados | `/flujos` | Mapa de procesos y caso demostrativo con datos reales del prototipo |
| Auditoría | `/auditoria` | Bitácora paginada de acciones y cambios con filtros por módulo, severidad, fecha y texto |

## Capa de servicios (backend-ready)

Los módulos de **Emergencia y triaje**, **Caja y seguros** y **Auditoría** consumen una fachada de servicios asíncrona (`src/services/`) con contratos tipados y adaptador local persistido en `localStorage` (`ccj-servicios-state-v1`). Para conectar un backend real solo se reemplaza el adaptador (`configureServices(createHttpServices(...))`) sin tocar páginas ni componentes. Detalles, convención REST y pendientes en [`docs/BACKEND_MIGRATION.md`](docs/BACKEND_MIGRATION.md).

## Flujos conectados

- **Hospitalización:** ingreso → cama → nota de ingreso → evolución → indicaciones → enfermería → cargos → alta → cama en limpieza.
- **Consulta externa:** paciente → cita → atención → historia → laboratorio → resultados → receta → farmacia.
- **Laboratorio:** solicitud → muestra → procesamiento → resultados → validación → publicación en historia + aviso + cargo hospitalario.
- **Farmacia:** receta → dispensación → descuento de stock → movimiento de kardex → cargo a cuenta hospitalaria si el paciente está internado.

## Mejoras de módulos

- **Hospitalización:** cambio de estado clínico del paciente desde la ficha, reflejado en camas, enfermería y alertas.
- **Evoluciones:** ciclo de vida completo de indicaciones (activas, suspendidas y cumplidas) con reactivación.
- **Enfermería:** actividades e intervenciones del turno persistentes, con progreso y creación de nuevas actividades.
- **Agenda:** registro de inasistencia desde la ficha de la cita.
- **Farmacia:** ajuste de stock por conteo físico además de entradas, salidas y edición.
- **Cuentas:** descuentos y convenios con impacto inmediato en el saldo y en el detalle de movimientos.
- **Historias clínicas:** filtro rápido por pacientes con alergias.
- **Recordatorios:** acceso directo a los correos fallidos desde el indicador superior.

## Demostración

- Los datos se generan dinámicamente alrededor de la fecha actual y se guardan en el navegador.
- Puede restablecer el estado inicial desde el menú de usuario (arriba a la derecha) → **Restablecer datos demo**.
- La búsqueda global se abre con el icono de lupa o `Ctrl/Cmd + K`.
- El centro de alertas (campana) se calcula en tiempo real con el estado de los módulos.
- Envíos de correo, impresión de documentos y pasarelas de pago son simulados.
