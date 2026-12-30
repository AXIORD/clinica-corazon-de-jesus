# Migración a backend real — Emergencia, Caja y Seguros, Auditoría

Los módulos nuevos (**Emergencia y triaje**, **Caja y seguros** y **Auditoría**) consumen datos exclusivamente a través de una capa de servicios asíncrona. Las páginas y componentes no importan arreglos de ejemplo ni conocen `localStorage`: solo describen consultas y ejecutan comandos contra los contratos.

## Estructura

```
src/services/
├── contracts.ts                 # DTOs, filtros, comandos e interfaces de servicio (REST/RPC-ready)
├── index.ts                     # Fachada activa (getServices / services), configureServices, notificaciones
├── hooks.ts                     # useServiceQuery y serviceErrorMessage
├── http/
│   └── createHttpServices.ts    # Adaptador HTTP listo para apuntar a un API REST
└── demo/
    ├── seed.ts                  # Datos de ejemplo relativos al día de hoy + catálogo de triaje
    ├── store.ts                 # Persistencia local (ccj-servicios-state-v1) y reinicio diario
    └── createDemoServices.ts    # Implementación local de todos los contratos
```

- **Contratos** (`contracts.ts`): `EmergencyService`, `CashService`, `InsuranceService`, `AuditService`, `SessionService` y la interfaz agregada `Services`. Todos los métodos devuelven `Promise<T>` y los errores de negocio se expresan con `ServiceError { code, message }`.
- **Fachada** (`index.ts`): `getServices()` devuelve el adaptador activo envuelto para notificar cambios después de cada método mutador. `subscribeServices()` permite que las consultas se invaliden y vuelvan a leer. `configureServices(adapter)` sustituye el adaptador en tiempo de arranque.
- **Hook de consulta** (`hooks.ts`): `useServiceQuery(svc => svc.emergency.listCases(), initial, deps)` ejecuta la consulta, maneja error/carga y se vuelve a ejecutar cuando la fachada notifica una mutación. Con el adaptador local la respuesta es inmediata; con HTTP equivale a invalidar la caché tras cada comando.
- **Adaptador local** (`demo/`): persiste los nuevos dominios en `localStorage` bajo `ccj-servicios-state-v1` con `savedOn` = día actual. Si cambia la fecha o se usa «Restablecer datos» del menú de usuario, se regeneran los datos de ejemplo del día. Las acciones del adaptador local generan eventos de auditoría automáticamente; las acciones clave de los módulos existentes (pacientes, hospitalización, cuentas, farmacia, laboratorio, agenda, altas y evoluciones) registran eventos desde `ClinicContext` mediante `getServices().audit.record(...)`.

## Cómo sustituir el adaptador local por HTTP

1. Implementar el backend respetando los contratos de `contracts.ts` (o ajustar `createHttpServices` a las rutas reales).
2. En el arranque (por ejemplo `src/main.tsx` o un módulo de bootstrap), reemplazar el adaptador:

```ts
import { configureServices, createHttpServices } from './services'

configureServices(
  createHttpServices('https://api.clinica.pe/v1', {
    getToken: () => localStorage.getItem('access_token'),
  }),
)
```

3. Verificar que el backend:
   - Derive el usuario autenticado del token (no confiar en `userId/userName` enviados por el cliente) y los use para auditoría y campos `createdBy/openedBy`.
   - Devuelva `{ message }` en errores de validación/negocio para que la UI muestre el mensaje en línea o en el toast.
   - Genere correlativos de comprobantes en el servidor (`getNextReceiptNumber` es solo una vista previa; `registerReceipt` debe asignar serie/número de forma atómica).
   - Registre la auditoría en el servidor dentro de la misma transacción que cada mutación (incluidas las de módulos existentes). El endpoint `POST /audit/events` queda disponible para eventos de cliente que no correspondan a una mutación de dominio.

### Convención REST sugerida (implementada en `createHttpServices`)

| Dominio | Método del contrato | Endpoint |
| --- | --- | --- |
| Sesión | `getCurrentUser` | `GET /session/me` |
| Emergencia | `getTriageLevels` | `GET /emergency/triage-levels` |
| Emergencia | `listCases(filter)` | `GET /emergency/cases?status=&level=&query=&date=` |
| Emergencia | `registerArrival` | `POST /emergency/cases` |
| Emergencia | `updateStatus({ caseId, ...rest })` | `PATCH /emergency/cases/:caseId/status` |
| Emergencia | `addNote({ caseId, ...rest })` | `POST /emergency/cases/:caseId/notes` |
| Caja | `getOpenSession` / `listSessions` | `GET /cash/sessions/open` · `GET /cash/sessions` |
| Caja | `getSessionSummary` | `GET /cash/sessions/:id/summary` |
| Caja | `openSession` / `closeSession` | `POST /cash/sessions` · `POST /cash/sessions/:id/close` |
| Caja | `listMovements` / `addMovement` | `GET /cash/movements?sessionId=` · `POST /cash/movements` |
| Caja | `listReceipts(filter)` | `GET /cash/receipts?query=&type=&status=&date=` |
| Caja | `getNextReceiptNumber(type)` | `GET /cash/receipts/next-number?type=` |
| Caja | `registerReceipt` | `POST /cash/receipts` |
| Caja | `settleReceipt` / `voidReceipt` | `POST /cash/receipts/:id/settle` · `POST /cash/receipts/:id/void` |
| Coberturas | `listInsurers` / `listPlans` | `GET /insurance/insurers` · `GET /insurance/plans` |
| Coberturas | `listAffiliations(filter)` | `GET /insurance/affiliations?query=&insurerId=&status=` |
| Coberturas | `saveAffiliation` | `POST /insurance/affiliations` o `PUT /insurance/affiliations/:id` |
| Coberturas | `updateAffiliationStatus` | `PATCH /insurance/affiliations/:id/status` |
| Auditoría | `listEvents(filter)` | `GET /audit/events?query=&module=&severity=&date=` |
| Auditoría | `record(input)` | `POST /audit/events` |

Los endpoints con filtros aceptan los mismos parámetros que los filtros definidos en `contracts.ts` (`todos` se omite en la query). La paginación de 10 registros por página es cliente-side sobre la lista devuelta; si el volumen crece, se puede mover a servidor añadiendo `page/pageSize` a los filtros y `Paginated<T>` a las respuestas sin cambiar las tablas (solo el hook de consulta de cada vista).

## Reglas de negocio relevantes

- **Triaje**: niveles I–V con meta de atención 0, 10, 30, 60 y 120 minutos. `TriageLevelInfo` se obtiene del servicio (`getTriageLevels`), de modo que el backend puede gobernar tiempos y criterios. La cola ordena casos activos por nivel y hora de llegada; los cerrados (`hospitalizado`, `alta`) pasan al final. Al pasar a hospitalización, la UI marca el caso como `hospitalizado` y navega a `/hospitalizacion?nuevo=1&pacienteId=…`.
- **Caja**: el efectivo esperado se calcula como `monto inicial + ingresos en efectivo − egresos en efectivo + cobros pagados en efectivo`. Los métodos distintos de efectivo se informan en la conciliación por método y no alteran el cajón. Los comprobantes `pendiente` no impactan la caja hasta `settleReceipt`; los `anulado` dejan de contar y conservan su motivo. Solo puede existir una sesión abierta a la vez y los cobros requieren una caja abierta.
- **Coberturas**: un paciente puede tener varias afiliaciones (una por plan); no se permite duplicar una afiliación activa en el mismo plan. `coverages` describen porcentaje global, coberturas por consulta/emergencia/hospitalización, copago (`ninguno`, `monto_fijo`, `porcentaje`), carencia y tope anual.
- **Auditoría**: cada evento guarda fecha, usuario, rol, módulo, acción, entidad, entidadId, detalle y severidad (`info`, `advertencia`, `crítica`). La UI no permite editar ni eliminar eventos.

## Pendientes para producción

- **Autenticación y roles**: hoy la sesión devuelve el usuario institucional fijo (`Dra. Valeria Quispe`, Directora médica). Falta login real (OIDC/JWT), expiración de sesión y autorización por rol/módulo (por ejemplo, cajero para Caja, enfermería/triaje para Emergencia, auditoría solo para dirección). El contrato `SessionService` ya está separado para inyectar el usuario real.
- **Auditoría de servidor**: mover el registro a middleware/transacción del backend e incluir cambios de los módulos existentes que aún no pasan por servicios (citas, enfermería, etc. ya tienen eventos parciales desde `ClinicContext`). Añadir retención, exportación y consulta paginada en servidor.
- **Facturación electrónica**: integración con PSE/OSE/SUNAT para boletas y facturas, notas de crédito por anulación, firma y envío del XML/PDF, y correlativos fiscales por serie administrados por el backend.
- **Pasarelas de pago**: integración real para tarjeta y Yape/Plin (confirmación por webhook), conciliación bancaria y cierre Z por terminal.
- **Aseguradoras**: validación en línea de afiliación/vigencia con SIS, EsSalud y EPS, y convenios institucionales; historial de verificaciones.
- **Emergencia**: integración con admisión/hospitalización para que el ingreso hospitalario cierre el episodio de emergencia con el `admissionId` real; notificaciones al médico de guardia y tablero de camas disponibles.
- **Datos existentes**: los módulos previos siguen usando `ClinicContext` + `ccj-clinica-state-v6`; para una migración completa conviene llevarlos progresivamente a contratos de servicios equivalentes y compartir un único cliente HTTP con manejo de errores, cancelación y reintentos.
