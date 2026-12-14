# Manual de usuario — Sistema de Laboratorios

**Versión funcional:** 0.3.0.

**Fecha:** 14 de diciembre de 2026.

**Equipo de desarrollo:** Julio César Lugo Franco y Cristhian Manuel Márquez Verdugo.

Este manual describe las funciones implementadas. La publicación en Railway está detenida hasta autorización. El instalador definitivo sigue pendiente de validación por las políticas de Windows; no se presenta como una distribución ya instalada y aceptada.

## Contenido

- 1. Inicio y perfiles de usuario
- 2. Acceso, recuperación y navegación
- 3. Usuarios y sucursales
- 4. Pacientes e historial
- 5. Servicios y materiales
- 6. Solicitudes de estudios
- 7. Realización del estudio y resultados
- 8. Cobros y abonos
- 9. Cuentas y movimientos financieros
- 10. Cortes y estados de cuenta
- 11. Inventario y compras
- 12. Reportes y bitácora
- 13. Equipos y estado del sistema
- 14. Ayuda y cierre de jornada

## 1. Inicio y perfiles de usuario

Utiliza este manual para registrar pacientes, solicitar estudios, manejar resultados y realizar las operaciones administrativas del laboratorio. Las opciones disponibles dependen del perfil asignado a tu cuenta.

### Antes de comenzar

- Solicita al administrador una cuenta activa y la sucursal que te corresponde.
- Confirma que el responsable haya preparado la conexión del sistema. En modo local se requieren PostgreSQL y, para la bitácora, MongoDB.
- Si se utiliza un servidor central, necesitas su dirección autorizada y conexión a internet o a la red del laboratorio.

### Responsabilidades por perfil

| Perfil | Uso principal |
| --- | --- |
| Administrador | Configura usuarios, sucursales, servicios, materiales, cuentas y equipos. Puede consultar la información de todas las sucursales. |
| Supervisor | Registra y edita pacientes de su sucursal; consulta usuarios, estudios, cobros y reportes autorizados. Gestiona el inventario global. No registra pagos ni cortes. |
| Recepción | Registra pacientes y solicitudes de su sucursal, realiza cobros y abonos, consulta saldos pendientes y presenta su corte de caja. |
| Operativo | Consulta pacientes de su sucursal, registra solicitudes, inicia estudios y carga resultados. Consulta insumos y equipos autorizados. |

Los pacientes son registros del laboratorio: no tienen un perfil para iniciar sesión. Los perfiles distintos de administrador consultan la información clínica de su sucursal. El inventario es global y no representa existencias separadas por sucursal.


## 2. Acceso, recuperación y navegación

### Iniciar sesión

1. Abre Sistema de Laboratorios y espera a que aparezca Iniciar sesión.
2. Escribe el correo y la contraseña que te asignaron. Usa Mostrar contraseña únicamente si puedes hacerlo sin exponerla.
3. Selecciona Entrar. Revisa el nombre del usuario, el perfil y la sucursal que aparecen en la aplicación.

Recepción entra a Pacientes y operativo al listado de Solicitudes. Administrador y supervisor entran al Resumen. Usa el menú para cambiar de módulo; que una opción no aparezca puede deberse a tus permisos.

### Recuperar la contraseña

1. En el inicio de sesión, selecciona Recuperar contraseña.
2. En Solicitar código, escribe el Correo de la cuenta y envía la solicitud.
3. Si el correo está configurado y la cuenta corresponde, recibirás un código. Cópialo en Código del correo.
4. Escribe Nueva contraseña y Confirmar contraseña; selecciona Cambiar contraseña y vuelve a iniciar sesión.

El código dura 20 minutos y sirve una sola vez. El cambio de contraseña invalida las sesiones anteriores. La entrega del código requiere que el administrador haya configurado el servicio de correo.

### Finalizar la sesión

Selecciona Cerrar sesión y espera a que vuelva la pantalla de acceso. No te limites a cerrar la ventana si otra persona utilizará el mismo equipo. Si el sistema informa que la sesión dejó de ser válida, vuelve a ingresar antes de continuar.


## 3. Usuarios y sucursales

Perfil: administrador para crear o modificar. El supervisor puede consultar los usuarios de su sucursal.

### Crear una cuenta de usuario

1. Entra a Usuarios y selecciona Nuevo usuario.
2. Completa nombre, apellidos y correo; asigna el rol y una sucursal activa.
3. Escribe y confirma una contraseña de al menos ocho caracteres.
4. Selecciona Crear cuenta. Comprueba que el usuario aparezca en el listado y entrega sus datos de acceso de forma privada.

### Editar una cuenta

1. Localiza a la persona con los filtros de rol, estado o sucursal y selecciona Editar.
2. Modifica los datos necesarios, el rol, la sucursal o el estado; revisa antes de guardar.
3. Guarda los cambios y comprueba el registro actualizado.

La edición de datos básicos conserva la contraseña. Desactivar una cuenta impide que continúe operando. Debe quedar al menos un administrador activo; el sistema rechaza una modificación que elimine el último.

### Registrar o modificar una sucursal

1. Abre Sucursales y selecciona Nueva sucursal.
2. Captura nombre, dirección, teléfono cuando corresponda y estado; guarda el registro.
3. Para cambiar información, localiza la sucursal con la búsqueda o el filtro Estado y selecciona Editar.

Antes de desactivar una sucursal, revisa sus usuarios y actividades pendientes. La inactivación conserva la información histórica, pero restringe el acceso de sus cuentas y las nuevas asignaciones.


## 4. Pacientes e historial

Perfil: administrador, supervisor y recepción para registrar o editar. Operativo puede consultar.

### Registrar un paciente

1. En Pacientes, busca primero a la persona para evitar duplicados.
2. Si no existe, selecciona Nuevo paciente.
3. Completa Nombre y Apellidos. Captura teléfono, correo, fecha de nacimiento y género cuando estén disponibles.
4. Selecciona la sucursal autorizada y revisa el estado del registro.
5. Guarda y comprueba que aparezca en el listado.

Verifica el correo si se utilizarán notificaciones de resultados. No inventes datos para completar campos opcionales. Los usuarios que no son administradores trabajan con pacientes de su propia sucursal.

### Consultar o corregir una ficha

1. Localiza al paciente mediante la búsqueda y el filtro Estado.
2. Selecciona Ver ficha para consultar sus datos.
3. Si tu perfil lo permite, selecciona Editar, corrige la información y guarda.

Cambiar un paciente a Inactivo conserva su historial. Revisa que un registro esté activo antes de generar una solicitud nueva.

### Consultar estudios anteriores

1. En la fila del paciente, selecciona Historial de estudios.
2. Revisa el folio, servicio, fecha y estado; cambia de página cuando haya más registros.
3. Si existe un resultado, usa la opción de descarga. Confirma que corresponde al paciente antes de entregarlo.
4. Selecciona Cerrar historial para regresar al listado.


## 5. Servicios y materiales

Perfil: administrador para modificar el catálogo y sus materiales. Los demás perfiles consultan los servicios autorizados.

### Crear o editar un servicio

1. Abre Servicios y revisa la búsqueda y el filtro Estado.
2. Selecciona Nuevo servicio para registrar un estudio del catálogo.
3. Captura el nombre, la descripción, el costo y el estado; guarda.
4. Para corregir un servicio existente, selecciona Editar en su fila y confirma los cambios.

El servicio es el concepto del catálogo, por ejemplo una biometría hemática. La solicitud representa el estudio encargado para un paciente. Cambiar el precio del catálogo no modifica el importe que ya quedó registrado en una solicitud anterior.

### Asignar insumos a un servicio

1. En Servicios, busca el apartado Materiales por servicio.
2. Selecciona el Servicio a configurar.
3. En Materiales necesarios, pulsa Agregar insumo y elige un producto activo.
4. Escribe la cantidad necesaria para realizar un estudio, usando la misma unidad del inventario.
5. Agrega los demás materiales sin repetir productos y selecciona Guardar materiales del servicio.

Las cantidades de inventario admiten tres decimales. Antes de iniciar los estudios, confirma que la receta contiene los materiales correctos y que existen unidades suficientes. El consumo se registra al iniciar el estudio o al cargar su primer resultado si no había sido iniciado.


## 6. Solicitudes de estudios

Perfil: administrador, recepción y operativo para crear solicitudes. Supervisor puede consultar el listado.

### Registrar una solicitud

1. En Solicitudes, selecciona Nueva solicitud.
2. Busca y selecciona al paciente correcto.
3. Selecciona el servicio y revisa el costo mostrado.
4. Selecciona Revisar solicitud. Confirma paciente, servicio e importe en el resumen.
5. Si necesitas corregir algo, usa Editar borrador. Si todo está bien, selecciona Guardar solicitud.
6. Conserva el folio generado: permite localizar el estudio y registrar su cobro.

### Buscar y dar seguimiento

1. Regresa al listado de Solicitudes.
2. Utiliza la búsqueda por paciente, servicio o folio; aplica Estado y las fechas cuando sea necesario.
3. Selecciona Buscar y recorre las páginas con Anterior y Siguiente.

| Estado | Significado |
| --- | --- |
| Pendiente | La solicitud está registrada y aún no se ha iniciado. |
| En proceso | El estudio fue iniciado. Se registró el consumo de sus materiales. |
| Completado | Se guardó un resultado en el flujo de carga de PDF. |
| Cancelado | No admite nuevos cobros ni carga de resultados. |

Antes de guardar, verifica que no exista ya una solicitud equivalente. Si una operación tarda, consulta el listado antes de volver a crearla. La pantalla descrita permite seguimiento; no ofrece un procedimiento general de cancelación manual.


## 7. Realización del estudio y resultados

Perfil: administrador u operativo para iniciar estudios y cargar resultados. Los perfiles con acceso al estudio pueden consultar sus resultados.

### Iniciar el estudio

1. Localiza el folio en el listado de Solicitudes.
2. Confirma el paciente y el servicio; si está Pendiente, selecciona Iniciar estudio.
3. Comprueba el cambio de estado. Si falta un material, revisa el aviso y solicita su reposición antes de continuar.

El sistema verifica los materiales en conjunto: si alguno no alcanza, no aplica un consumo parcial. No registres además una salida manual por el mismo consumo.

### Cargar un resultado PDF

1. En la fila del estudio, selecciona Subir PDF.
2. Elige el documento correcto. Debe ser PDF y tener un tamaño máximo de 5 MB.
3. Espera la confirmación y comprueba que aparezca Descargar PDF.
4. Descarga el archivo y verifica su correspondencia con el paciente y el folio.

Si el estudio no se había iniciado, la primera carga también comprueba y descuenta materiales. Si existe un resultado, Reemplazar PDF solicita confirmación; el reemplazo no vuelve a consumir insumos. Conserva las versiones que deban archivarse antes de sustituir un documento.

### Entrega y notificación

La notificación requiere un correo registrado en el paciente y el servicio de correo habilitado. Guardar el resultado no demuestra que el correo haya llegado. Si no se envía, informa al administrador y utiliza el procedimiento de entrega acordado por el laboratorio.


## 8. Cobros y abonos

Perfil: administrador y recepción para registrar pagos. Supervisor puede consultar cobros e historial.

### Liquidar un estudio

1. Abre Cobros, captura el Folio del estudio y selecciona Buscar estudio.
2. Confirma paciente, servicio, total, importe pagado y saldo pendiente.
3. Elige el Método de pago: efectivo, tarjeta o transferencia.
4. Selecciona una Cuenta receptora activa de la sucursal del paciente. Para efectivo, usa una cuenta de efectivo; para tarjeta o transferencia, una cuenta compatible sin efectivo.
5. Si recibes efectivo, captura el Monto recibido y verifica el Cambio.
6. Para liquidar el saldo, deja desmarcado Registrar abono y selecciona Registrar pago.
7. Espera la confirmación y vuelve a comprobar el saldo del estudio.

### Registrar un pago parcial

1. Consulta el folio y activa Registrar abono.
2. Escribe el Importe del abono, mayor que cero y sin superar el saldo pendiente.
3. Completa cuenta, método y monto recibido cuando corresponda; selecciona Registrar pago.

Ejemplo: un estudio de $300.00 con un abono de $100.00 conserva $200.00 pendientes. Para localizar deudas, abre Operaciones financieras y revisa Saldos pendientes de pacientes.

### Comprobar movimientos

En Historial de pagos usa búsqueda, método y fechas. Si se interrumpe una operación, consulta de nuevo el folio antes de intentar cobrar otra vez. No se permite exceder el saldo ni cobrar un estudio cancelado. La interfaz actual no ofrece cancelación o devolución de pagos confirmados.


## 9. Cuentas y movimientos financieros

Perfil: administrador. Cada cuenta debe corresponder a la sucursal que recibirá sus pagos.

### Crear una cuenta por sucursal

1. En Operaciones financieras, busca Crear cuenta para sucursal.
2. Captura Nombre de cuenta; elige el tipo efectivo, banco o interna y la Sucursal.
3. Selecciona Crear cuenta para sucursal y comprueba su aparición. El saldo inicial es cero.

El apartado Nueva cuenta de Cuentas asigna la cuenta a la sucursal del administrador. Usa el formulario con selector de sucursal cuando debas crearla para otra ubicación.

### Registrar ingresos o egresos

1. Abre Cuentas y selecciona la Cuenta del movimiento.
2. Elige ingreso o egreso; captura el Importe y un Concepto que permita identificarlo.
3. Selecciona Registrar movimiento y revisa el saldo y el historial.

### Transferir entre cuentas

1. En Operaciones financieras, localiza Transferir entre cuentas.
2. Selecciona Cuenta de origen y Cuenta de destino, que deben ser distintas.
3. Captura Importe a transferir y Concepto; confirma la operación. El origen debe tener fondos suficientes.

### Corregir un saldo

En Ajustar saldo de cuenta, selecciona Cuenta a ajustar, escribe el Saldo final deseado y el Motivo del ajuste. Revisa antes de guardar: se registra la diferencia necesaria para llegar al saldo final. El historial conserva responsables y saldos; una corrección se documenta con otra operación justificada, no borrando movimientos anteriores.


## 10. Cortes y estados de cuenta

Perfil: administrador y recepción para presentar su corte; únicamente administrador consulta diferencias y estados mensuales.

### Presentar un corte de caja a ciegas

1. Al terminar tu operación de caja, cuenta físicamente el efectivo y separa los comprobantes de tarjeta.
2. Abre Operaciones financieras y localiza Registrar corte de caja.
3. Captura Fondo inicial y Total de vouchers de tarjeta.
4. En Cantidad de billetes y monedas, registra el número de piezas de cada denominación.
5. Revisa tus cantidades y selecciona Registrar corte de caja. Conserva la confirmación o el folio.

Recepción declara su conteo sin consultar los importes esperados. El administrador revisa los resultados. La comparación utiliza los pagos del usuario desde su último corte; las transferencias no cuentan como efectivo ni vouchers. Los ingresos y egresos manuales de cuentas no se consideran ventas del cajero.

### Revisar diferencias

El administrador abre Resultados de cortes y revisa responsable, fecha, efectivo declarado, efectivo esperado y diferencias. Si hay una diferencia, comprueba pagos y conteos antes de decidir una corrección.

### Guardar un estado mensual

1. En Guardar estado de cuenta mensual, selecciona la cuenta y un Mes terminado.
2. Guarda el estado y localízalo en Estados de cuenta guardados.
3. Despliega el registro para revisar saldo inicial, ingresos, egresos, saldo final y detalle de movimientos.

El registro cuenta/mes conserva una fotografía histórica. Las operaciones posteriores no cambian el estado ya guardado. Usa la paginación para consultar estados y cortes anteriores.


## 11. Inventario y compras

Perfil: administrador y supervisor para gestionar. Operativo puede consultar el catálogo.

### Registrar y mantener insumos

En Inventario, selecciona Nuevo insumo, captura nombre, unidad y stock mínimo y guarda. El alta no agrega existencias. En Compras y ajustes, usa Editar insumo para cambiar datos, códigos o estado; esta edición no cambia el stock.

### Inventario inicial

1. En Compras y ajustes, abre Registrar inventario inicial.
2. Captura Concepto o referencia y utiliza Agregar insumo para seleccionar productos y cantidades.
3. Revisa y guarda. Solo aplica a productos con existencia cero y sin movimientos anteriores.

El inventario inicial queda inmutable: no se edita ni se cancela. Para una diferencia posterior, utiliza un ajuste justificado.

### Compras y cancelación

1. En Registrar compra, escribe una referencia y agrega los insumos con sus cantidades; revisa y guarda.
2. Consulta Documentos registrados para comprobar el detalle.
3. Si corresponde cancelarla, despliega la compra, selecciona Cancelar compra y confirma.

La cancelación revierte sus cantidades una sola vez. Si produciría existencias negativas por material ya consumido, se rechaza toda la cancelación.

### Ajustes y movimientos manuales

En Ajustar existencia, elige el insumo, captura Existencia física final y Motivo del ajuste; guarda. Para una entrada o salida manual en Inventario, selecciona insumo, tipo, cantidad y motivo y pulsa Registrar movimiento. No dupliques compras ni consumos de estudios con movimientos manuales.

Consulta Historial de movimientos con sus filtros. Las cantidades admiten tres decimales y las existencias son globales para el sistema.


## 12. Reportes y bitácora

Perfil: administrador y supervisor, conforme a las sucursales autorizadas.

### Consultar reportes

1. Abre Reportes y selecciona Desde, Hasta y Sucursal.
2. Selecciona Consultar y comprueba el periodo y la sucursal del resumen.
3. Revisa estudios registrados, resultados pendientes o completados, pagos e ingresos disponibles.
4. Usa Imprimir para abrir la impresión o Exportar CSV para descargar los datos del resumen.

Los estudios se agrupan por la fecha de su solicitud y los ingresos por la fecha de pago. Una solicitud de un periodo anterior puede generar un ingreso en el periodo actual. Los indicadores de inventario, cuando se muestran, describen existencias actuales, no un inventario histórico del periodo.

### Consultar la bitácora

1. Abre Bitácora y establece los filtros que necesites.
2. Para filtrar por usuario, utiliza su identificador UUID; para módulo, escribe el nombre exacto.
3. Selecciona Consultar y recorre las páginas.
4. Usa Ver movimiento para consultar su detalle y Cerrar detalle para regresar.
5. Selecciona Exportar página CSV si necesitas conservar los eventos de la página visible.

Los filtros de fecha de la bitácora se interpretan en UTC; las fechas en pantalla se muestran en horario local. Considera esta diferencia al revisar eventos cercanos a medianoche.

La bitácora depende de MongoDB. Si se desconecta, informa al administrador: pueden continuar algunas operaciones clínicas sin que sus eventos queden registrados, y estos no se reconstruyen automáticamente. El registro de actividad no incluye contraseñas ni el contenido clínico completo.


## 13. Equipos y estado del sistema

Perfil: administrador para registrar equipos y revisar conexiones; supervisor y operativo para consultar los equipos autorizados.

### Registrar un equipo médico

1. Abre Equipo médico y localiza Registrar equipo.
2. Captura Nombre del equipo, Marca y Modelo.
3. Registra el Número de serie cuando esté disponible y selecciona Sucursal del equipo y Estado del equipo.
4. Agrega Observaciones útiles y selecciona Registrar equipo.
5. Comprueba el registro en el listado.

### Editar un equipo

1. Localiza el equipo y selecciona Editar equipo.
2. Corrige sus datos o cambia su estado a Inactivo si deja de utilizarse.
3. Selecciona Guardar equipo o Cancelar edición si no deseas aplicar cambios.

El módulo funciona como catálogo. La recepción automática de mediciones no está habilitada: requiere definir modelos, protocolos y pruebas con los equipos del laboratorio.

### Comprobar las conexiones

El administrador abre Estado del sistema para revisar PostgreSQL, MongoDB y el estado del correo. PostgreSQL almacena los registros operativos; MongoDB conserva la bitácora. Correo configurado indica que existen parámetros, pero no demuestra la entrega real de mensajes.

Si una conexión falla, informa al responsable técnico. En la aplicación de escritorio, Laboratorio → Conexión y configuración permite comprobar los servicios. No cambies contraseñas o direcciones sin contar con los datos autorizados. Las bases locales son servicios separados de la aplicación.


## 14. Ayuda y cierre de jornada

### Situaciones frecuentes

| Situación | Qué hacer |
| --- | --- |
| No puedo entrar | Revisa correo y contraseña. Si la cuenta o la sucursal está inactiva, solicita revisión al administrador. |
| No tengo permiso | Comprueba tu perfil y sucursal. Pide al administrador que revise la asignación; no uses credenciales de otra persona. |
| No conecta o tarda demasiado | Comprueba la red y que el servidor autorizado esté disponible. Antes de repetir un pago o una solicitud, consulta si ya se registró. |
| No permite iniciar un estudio | Revisa el aviso de material insuficiente. Repón o corrige el inventario antes de reintentar. |
| No se carga el resultado | Confirma que sea PDF, que no supere 5 MB y que el folio sea correcto. Revisa también el estado del estudio. |
| No llega el correo | Confirma el correo registrado y consulta al administrador el estado del servicio. No sustituyas el resultado solo para intentar reenviarlo. |

### Antes de terminar

- Comprueba que se guardaron las solicitudes, resultados y pagos del día.
- Presenta tu corte de caja si corresponde y comunica diferencias o registros pendientes.
- Protege los PDF y las exportaciones; no los dejes en equipos compartidos ni los compartas sin autorización.
- Cierra sesión y reporta fallos con módulo, hora, folio y mensaje, sin incluir contraseñas.

El administrador debe coordinar respaldos de PostgreSQL, MongoDB, configuración y PDF. Desinstalar la aplicación no equivale a respaldar ni a eliminar las bases de datos. La publicación del servidor y la aceptación del instalador requieren autorización y validación por separado.
