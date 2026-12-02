# Reglas de acceso por rol

Este documento define las reglas iniciales de acceso por rol para las pantallas y modulos principales del sistema.

## Roles

- Administrador.
- Supervisor.
- Operativo.
- Recepcion.

## Reglas generales

- Todos los usuarios deben iniciar sesion para acceder al sistema.
- Un usuario inactivo no puede iniciar sesion.
- Cada usuario pertenece a una sola sucursal.
- Solo el administrador puede consultar informacion de todas las sucursales.
- Supervisor, operativo y recepcion solo consultan informacion de su sucursal asignada.
- La baja de usuarios se maneja por estatus.

## Matriz de acceso

| Modulo | Administrador | Supervisor | Operativo | Recepcion |
| --- | --- | --- | --- | --- |
| Dashboard | Si | Si | Si | Si |
| Usuarios | Si | Consulta | No | No |
| Sucursales | Si | No | No | No |
| Pacientes | Si | Si | Consulta | Si |
| Servicios | Si | Consulta | Consulta | Consulta |
| Estudios | Si | Si | Si | Registro |
| Pagos | Si | Consulta | No | Si |
| Productos | Si | Si | Consulta | No |
| Inventario | Si | Si | Consulta | No |
| Reportes | Si | Si | No | No |

## Reglas por modulo

### Usuarios

- Administrador puede crear, editar, consultar y cambiar estatus.
- Supervisor solo puede consultar usuarios de su sucursal si el flujo lo requiere.
- Operativo y recepcion no administran usuarios.

### Pacientes

- Administrador y supervisor pueden consultar informacion de pacientes.
- Recepcion puede registrar y editar pacientes.
- Operativo puede consultar pacientes para registrar estudios.

### Estudios

- Operativo puede registrar estudios y capturar resultados.
- Recepcion puede registrar solicitud inicial de estudio cuando aplique.
- Supervisor puede consultar y dar seguimiento.
- Administrador puede consultar todos los registros.

### Pagos

- Recepcion puede registrar pagos.
- Administrador puede consultar y auditar pagos.
- Supervisor puede consultar pagos de su sucursal.
- Operativo no registra pagos.

### Productos e inventario

- Administrador y supervisor pueden gestionar inventario.
- Operativo puede consultar disponibilidad de insumos.
- Recepcion no gestiona inventario.

## Pendientes

- Definir permisos finales por endpoint.
- Completar las pantallas de cobros y reportes para las API integradas.
- Definir reglas especificas para sucursales.
- Validar permisos contra los wireframes finales.

## Navegacion por rol implementada

La sesion se consulta en /api/auth/me antes de abrir pantallas protegidas.
Administracion y supervision entran al resumen; operativo al listado de
solicitudes; recepcion a pacientes. Un destino de regreso al login solo se
acepta cuando corresponde a un modulo disponible para ese rol.

El menu muestra los modulos disponibles segun el perfil y destaca la ruta
actual. Usuarios solo aparece para administracion y supervision; sucursales
para administracion; inventario para administracion, supervision y operativo.
La entrada por URL tambien verifica el rol antes de cargar la pantalla.
Los permisos se comprueban de nuevo en la API.

Operativo consulta pacientes sin botones de alta o edicion. Solo
administracion ve las acciones de edicion de servicios. El encabezado
comparte identidad, rol, sucursal y cierre de sesion con componentes MUI.
El cierre o una respuesta 401 retiran la sesion y el contenido protegido.

Verificacion del 23 de noviembre: 102 pruebas automatizadas aprobadas,
compilacion correcta y navegacion real de los cuatro perfiles, incluida
entrada por URL, consulta/edicion, cuenta inactiva y cierre de sesion.
