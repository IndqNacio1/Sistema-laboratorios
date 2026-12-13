# Reportes, bitácora y cuentas financieras

Este documento describe el primer avance de estos módulos. La vinculación de cobros, abonos, ajustes, transferencias y cierres se completó posteriormente; consultar [operación integrada](operacion-integrada.md) para el comportamiento vigente.

Implementación del 2 de diciembre de 2026, a partir de las actividades pendientes. Los commits se realizan en la fecha de implementación.

## Resultados clínicos

El listado de solicitudes incorpora `desde` y `hasta` en formato `YYYY-MM-DD`. Incluye ambos días y mantiene los filtros por estado y búsqueda de paciente, servicio o folio. El reemplazo de un resultado PDF requiere confirmación. Se conservan validación de firma PDF, límite de 5 MB y restricciones de carga y descarga existentes.

## Reportes

`GET /api/reportes/resumen` admite `desde`, `hasta` y `sucursalId`. Administrador puede elegir sucursal; supervisor queda limitado a la suya. `GET /api/reportes/filtros` devuelve únicamente las sucursales autorizadas.

La pantalla `/reportes` muestra estudios registrados, pendientes o en proceso, completados, pagos recibidos e ingresos. Los estudios se cuentan por fecha de solicitud; los ingresos se suman por fecha del pago, incluso cuando el estudio se solicitó antes del periodo. Los importes corresponden a pagos con estado `pagado`. Se permite imprimir y exportar el resumen consultado a CSV, incluyendo periodo y sucursal.

## Bitácora

`GET /api/reportes/bitacora` admite `desde`, `hasta`, `usuario` (UUID), `modulo` (nombre exacto) y `page`. Las fechas se filtran en UTC. Devuelve `items`, `total`, `page` y `limit` de 50. Supervisor solamente consulta su sucursal; administrador puede consultar todos los registros.

La pantalla `/bitacora` presenta filtros, paginación, detalle del movimiento y exportación de la página filtrada a CSV. La exportación identifica que corresponde a una página, no a toda la colección. La interfaz muestra las fechas en el formato local del equipo y advierte que el periodo de búsqueda usa UTC.

MongoDB debe estar configurado y disponible. Si no lo está, la API responde 503 y la pantalla permite reintentar; no se presenta una colección vacía como si la conexión hubiera sido satisfactoria. Se registran también las operaciones de cobros y cuentas financieras mediante el middleware existente. Una falla de auditoría no revierte una operación confirmada en PostgreSQL.

## Cuentas financieras

Solo el administrador accede a `/cuentas` y a sus rutas API. Las cuentas actuales son globales: el modelo no contiene una sucursal y por ello no se exponen a supervisor o recepción.

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/api/cuentas` | Consultar cuentas y saldos. |
| POST | `/api/cuentas` | Crear cuenta con `nombre` y `tipo`: efectivo, banco o interna. El saldo comienza en cero. |
| GET | `/api/cuentas/movimientos` | Historial con `cuentaId`, `desde`, `hasta` y `page`; páginas de 20 registros. |
| POST | `/api/cuentas/movimientos` | Registrar `cuentaId`, `movimientoId` UUID, `tipo` ingreso o egreso, `monto` decimal como texto y `concepto`. |

El movimiento y el saldo se guardan en una transacción con bloqueo de la cuenta. El historial conserva usuario responsable, saldo anterior, ajuste y saldo final. Se rechazan importes inválidos y egresos sin saldo suficiente. Repetir el mismo `movimientoId` con los mismos datos devuelve el movimiento existente sin modificar de nuevo el saldo; cambiar sus datos provoca conflicto.

La pantalla conserva ese identificador al reintentar una solicitud que falló; cambiar los datos prepara un movimiento distinto. Los campos permanecen deshabilitados durante el envío. Los cobros clínicos no se asignan automáticamente a una cuenta. Transferencias, ajustes, bajas de cuentas, asignación de cobros y cierres de caja quedan fuera de este avance.

## Validación

Pruebas HTTP con PostgreSQL real cubren roles, nombres duplicados, saldo inicial, precisión decimal, idempotencia, egresos concurrentes, filtros de fechas y separación de sucursales. Los filtros de MongoDB se comprueban con un modelo sustituido durante la prueba; no equivalen a verificar persistencia en un servidor MongoDB real.

El CSV conserva acentos, comillas y saltos de línea y neutraliza valores que podrían interpretarse como fórmulas. Se verifica en Electron el flujo de cuentas, reportes, exportación CSV y carga/descarga PDF. La ejecución del instalador empaquetado continúa pendiente por el bloqueo de Device Guard registrado en la guía de escritorio.
