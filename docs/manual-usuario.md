# Manual de uso — Sistema de Laboratorios 0.2.0

## Entrar y salir

Abre Sistema de Laboratorios e ingresa con el correo y contraseña asignados. El menú muestra las opciones de tu rol. El administrador registra usuarios y cambia sus sucursales; cada cuenta pertenece a una sola sucursal. Los pacientes son registros del laboratorio y no tienen acceso a la aplicación.

Usa **Cerrar sesión** al terminar. Se revoca el token actual en el servidor. En **Recuperar contraseña** puedes solicitar un código al correo de tu cuenta; dura 20 minutos y solo se utiliza una vez. Establecer una contraseña nueva invalida las sesiones anteriores. Si el correo está sin configurar, solicita al responsable que configure SMTP.

## Funciones por perfil

| Perfil | Operación principal |
| --- | --- |
| Administrador | Usuarios, sucursales, servicios y materiales, cuentas, reportes, cortes y configuración de equipos. Consulta clínica de todas las sucursales. |
| Recepción | Pacientes, solicitudes, cobros, abonos y corte de caja de su operación. |
| Operativo | Consulta de pacientes y solicitudes de su sucursal, inicio de estudios y carga/descarga de resultados. Consulta del inventario y equipos autorizados. |
| Supervisor | Consulta clínica y reportes de su sucursal; gestión del inventario global. No registra cobros ni consulta los resultados de cortes de caja. |

## Preparación del administrador

1. Registra las sucursales, usuarios y servicios; conserva activas las sucursales que operarán.
2. En **Operaciones financieras**, crea las cuentas de efectivo y banco de cada sucursal. Los saldos comienzan en cero; registra ingresos o ajustes justificados.
3. Da de alta insumos en **Inventario**. Registra existencias mediante inventario inicial o compras en **Compras y ajustes**.
4. En **Servicios → Materiales por servicio**, selecciona el servicio y agrega sus insumos y cantidades. Evita repetir un producto.
5. Revisa **Estado del sistema** para comprobar si PostgreSQL y MongoDB están conectados y si el correo está configurado.

## Pacientes y solicitudes

En **Pacientes**, utiliza búsqueda y filtros para consultar, crear o editar registros. La baja se realiza cambiando su estado; no borra su historia. **Historial de estudios** muestra fechas, servicios, estados y resultados descargables.

En **Solicitudes**, crea una solicitud seleccionando paciente y servicio. El precio queda guardado en ese estudio; cambiar después el precio del catálogo no cambia la deuda anterior. El listado admite búsqueda por paciente, servicio o folio, filtros de estado y fechas, y paginación.

## Realizar estudios y entregar resultados

Administrador u operativo puede seleccionar **Iniciar estudio**. El sistema verifica todos sus materiales y registra el consumo en una sola operación. Si falta un insumo, informa el problema y no descuenta ninguno.

Utiliza **Subir PDF** para adjuntar un resultado de hasta 5 MB. Si el estudio no había sido iniciado, se verifica y registra el consumo en ese momento. Reemplazar el PDF pide confirmación y no vuelve a descontar insumos. **Descargar PDF** obtiene el documento autorizado. La notificación al paciente requiere un correo registrado y SMTP disponible; un resultado guardado no debe interpretarse automáticamente como correo entregado.

## Cobros y abonos

En **Cobros**, consulta el folio y revisa costo original, total pagado y saldo pendiente. Selecciona la cuenta receptora de la sucursal del paciente. Efectivo requiere cuenta de efectivo; tarjeta o transferencia requieren cuenta sin efectivo.

Para liquidar, registra el saldo completo. Para un pago parcial, activa **Registrar abono** y escribe el importe. En efectivo indica el monto recibido; se calcula el cambio. El pago actualiza el saldo de la cuenta y crea su movimiento financiero. No se permite cobrar más que el saldo pendiente. Si una solicitud tarda o falla, vuelve a consultar el folio antes de cambiar datos o intentar otro cobro.

El historial permite buscar pagos y filtrar por método y fechas. **Operaciones financieras → Saldos pendientes** permite localizar deudas y regresar a su cobro.

## Cuentas, transferencias y cierres

Administrador puede registrar ingresos y egresos desde **Cuentas**, y transferencias o ajustes desde **Operaciones financieras**. Un ajuste solicita el saldo final deseado y su motivo. Una transferencia requiere cuentas distintas y fondos suficientes. El historial conserva responsables y saldos anteriores/finales; los movimientos no se editan para corregirlos, se registra una operación de ajuste justificada.

Para un corte a ciegas, declara fondo inicial, cantidad de billetes/monedas y total de vouchers. No se muestran los valores esperados a recepción. Solo el administrador revisa las diferencias. El corte compara los pagos del usuario desde su último corte; las transferencias bancarias no cuentan como efectivo ni vouchers. Los ingresos/egresos manuales permanecen en el historial financiero y no se consideran ventas del cajero.

El administrador puede guardar el **estado de cuenta mensual** de un mes terminado y expandir sus movimientos. La fotografía histórica cuenta/mes se conserva y no cambia al generar nuevas operaciones. La consulta dispone de páginas para estados y cortes anteriores.

## Compras y ajustes de inventario

- **Editar insumo** cambia nombre, unidad, mínimo, códigos y estado; no modifica existencias.
- **Registrar compra** agrega productos y cantidades. **Cancelar compra** revierte esas cantidades una sola vez. Si parte del material ya se consumió y la reversión produciría existencias negativas, se rechaza toda la cancelación.
- **Inventario inicial** se permite únicamente para productos sin movimientos y existencia cero. Una vez registrado no se modifica ni cancela.
- **Ajustar existencia** registra la cantidad física final y el motivo. El historial conserva el ajuste y los saldos correspondientes.

Las existencias admiten tres decimales. El inventario actual es global; no divide físicamente el stock por sucursal.

## Reportes, bitácora y equipos

**Reportes** consulta estudios e ingresos por periodo y sucursal, permite imprimir y exportar CSV. Los estudios usan su fecha de solicitud y los ingresos su fecha de pago.

**Bitácora** requiere MongoDB. Filtra por fecha, nombre exacto del módulo o UUID del usuario, consulta el detalle y exporta la página visible a CSV. Sus fechas se filtran en UTC y se muestran en horario local. No registra cuerpos clínicos ni contraseñas. Si MongoDB se desconecta, las operaciones clínicas pueden continuar, pero los eventos de ese intervalo no se recuperan automáticamente.

**Equipo médico** conserva marca, modelo, serie, sucursal y estado. La recepción automática de mediciones está pendiente de las especificaciones y acceso a los equipos reales, según lo acordado con el laboratorio.
