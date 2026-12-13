# Operación integrada del laboratorio

Implementación del 2 de diciembre de 2026. Amplía los módulos existentes y sustituye los pendientes descritos en los documentos de avances anteriores.

## Preparación

Ejecutar `npm --workspace apps/backend run db:migrate`, reiniciar la API y compilar el frontend. La aplicación de escritorio aplica también `005_operacion_completa.sql` al iniciar. La migración conserva los datos existentes, fija el precio de los estudios ya registrados y agrega las tablas operativas. No asigna automáticamente los pagos antiguos a cuentas: esa decisión requiere conciliación. En la base local no quedaron pagos previos sin cuenta al comprobar este avance.

## Finanzas y cobranza

- Cada pago nuevo exige una cuenta activa de la sucursal del paciente. Efectivo usa cuenta de efectivo; tarjeta y transferencia utilizan cuentas sin efectivo. El pago, el movimiento financiero y el saldo se guardan en la misma transacción.
- El precio se fija al registrar el estudio. Cambiar el catálogo no modifica deudas anteriores. La pantalla Cobros muestra costo original, total pagado y saldo pendiente; permite abonos y liquidación. Un UUID de solicitud permite reintentar sin duplicar el cobro.
- `GET /api/pagos/cuentas?estudioId=UUID` devuelve únicamente ID, nombre y tipo, sin saldos para recepción. `POST /api/pagos` admite `cuentaId`, `solicitudId`, `monto`, `montoRecibido`, `metodoPago`, `estudioId` y `esAbono` booleano.
- `/operaciones-financieras` muestra deudas por sucursal y permite regresar a Cobros. Administrador registra ajustes de saldo y transferencias mediante `POST /api/finanzas/operaciones`. Se conservan saldo anterior/final de ambas cuentas y motivo; los movimientos se consultan en el historial existente de Cuentas.
- `POST /api/finanzas/estados` guarda el estado de un mes terminado con saldo inicial, ingresos, egresos, saldo final y movimientos. La combinación cuenta/mes es única. Repetir la operación devuelve la misma fotografía histórica. `GET /api/finanzas/estados` muestra los últimos estados guardados; la página permite expandir su detalle. No hay rutas para editarlos ni eliminarlos.
- `POST /api/finanzas/cortes` registra el fondo inicial, conteo de denominaciones y total de vouchers. Se comparan los pagos del usuario desde su último corte; el primer corte incluye sus pagos anteriores aún no cortados. Los cobros y cortes se serializan por usuario para evitar omisiones. Solo administrador consulta resultados mediante `GET /api/finanzas/cortes`; recepción recibe folio y confirmación, sin expectativas ni diferencias. Las transferencias bancarias no se contabilizan como efectivo ni vouchers de tarjeta. Otros ingresos y egresos manuales se revisan en el historial financiero, no se consideran ventas del cajero.

Las cuentas ahora tienen sucursal. Los registros anteriores se asignan a Matriz al migrar; administrador puede registrar cuentas de otra sucursal desde Operaciones financieras. No existe modificación directa de saldos: se emplean ingresos, egresos, ajustes o transferencias. No se implementan cancelación de pagos confirmados, devoluciones ni un flujo fiscal de facturación.

## Inventario

La pantalla `/operaciones-inventario` incorpora edición y baja lógica de productos, compras, inventario inicial y ajustes. El catálogo nunca modifica existencias directamente y sus altas comienzan en cero.

| Ruta | Uso |
| --- | --- |
| `PUT /api/inventarios/:id` | Editar metadatos y estado; rechaza `cantidad` y `stock`. |
| `POST /api/inventarios/documentos` | Compra o inventario inicial con `solicitudId`, `tipo`, `concepto` e `items` de `productoId` y `cantidad`. |
| `GET /api/inventarios/documentos?page=1` | Consultar documentos en páginas de 20, incluyendo cantidades y saldos históricos. |
| `POST /api/inventarios/documentos/:id/cancelar` | Revertir una compra completa y conservar su documento cancelado. |
| `POST /api/inventarios/ajustes` | Registrar existencia física final y motivo. |

Un inventario inicial solo admite insumos sin movimientos y existencia cero; no puede editarse ni cancelarse. Una compra cancelada resta sus cantidades una sola vez. Si ya se consumió parte y la reversión dejaría stock negativo se rechaza por completo. Los ajustes guardan cantidad firmada, existencia anterior y final. Se conservan tres decimales y bloqueos de producto. Administrador y supervisor administran este inventario global; el catálogo actual no separa existencias por sucursal.

## Materiales por servicio y estudios

Administrador configura materiales desde Servicios: `GET/PUT /api/servicios/:id/materiales`. Cada receta admite productos activos sin duplicados y cantidades positivas. `POST /api/solicitudes-estudios/:id/iniciar`, disponible para administrador y operativo autorizado por sucursal, verifica y descuenta todos los materiales en una transacción. Si falta alguno no se descuenta ninguno y se informa qué insumo falta.

La carga de un PDF también realiza ese consumo si el estudio aún no fue iniciado. La fecha de consumo impide repetirlo al reintentar o reemplazar el resultado. Los movimientos quedan asociados al estudio. Cambiar una receta después no altera consumos previos. La recepción automática desde equipos sigue pendiente; el botón Iniciar estudio registra el inicio manual del proceso.

## Pacientes y equipos

La acción Historial de estudios abre los estudios del paciente con fechas, estados y descarga autorizada de PDF. `GET /api/pacientes/:id/historial` conserva el alcance por sucursal y pagina por 20 registros.

`/equipos` permite registrar y consultar nombre, marca, modelo, serie, sucursal, observaciones y estado. Administrador crea/edita y los otros roles autorizados consultan su sucursal. El usuario confirmó que la conexión con equipos reales queda pendiente: no hay receptores CSV, TCP ni serial simulados.

## Recuperación de cuenta

`/recuperar-cuenta` permite solicitar un código y establecer una contraseña nueva. `POST /api/auth/recuperar` devuelve una respuesta genérica sin revelar si el correo existe; requiere SMTP configurado. El código aleatorio de 256 bits se envía al correo y solo se guarda su hash, válido por 20 minutos. `POST /api/auth/restablecer` lo consume una sola vez con contraseña de 8 caracteres como mínimo y máximo de 72 bytes. Cambiar la contraseña incrementa la versión de sesión y revoca los JWT anteriores.

Hay límite de intentos de recuperación y se verifican usuario y sucursal activos. Sin SMTP real se muestra el error de configuración. Las pruebas usan transporte en memoria y códigos temporales preparados para verificar consumo y vencimiento; no confirman entrega externa de correo. MongoDB tampoco se instala con este avance.

## Verificación

Las pruebas con PostgreSQL cubren precisión decimal, idempotencia, compras canceladas, inventario inicial, insuficiencia de insumos sin descuentos parciales, consumo único, abonos concurrentes, transferencias, historial, cortes a ciegas, estados mensuales y recuperación concurrente de un solo uso y vencimiento.

Se comprobaron en Electron: inventario inicial, configuración de materiales, inicio y consumo, PDF sin segundo descuento, historial del paciente, abono con cuenta receptora, transferencia, registro de equipo y recuperación de contraseña con correo en memoria. Los registros temporales de esas pruebas se retiraron. La compilación para escritorio se verificó; regenerar y probar el instalador final en un equipo autorizado sigue siendo una tarea de entrega.
