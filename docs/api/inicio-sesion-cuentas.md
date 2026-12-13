# Inicio de sesion y creacion de cuentas

Actualización: la recuperación mediante código de un solo uso está implementada en `/recuperar-cuenta`. Requiere SMTP configurado; consultar [operación integrada](operacion-integrada.md).

## Uso

1. Entrar a /login con correo y contrasena. Se puede mostrar u ocultar la contrasena.
2. El acceso correcto abre /solicitudes-estudios/listado, salvo regreso a una
   ruta interna conocida mediante next. No se permiten destinos externos.
3. Administrador puede abrir Crear cuenta desde el login o Nuevo usuario
   desde /usuarios. /crear-cuenta verifica la sesion y los permisos.
4. Registrar nombres, apellidos, correo, rol y sucursal; asignar y confirmar
   una contrasena de al menos 8 caracteres y un maximo de 72 bytes UTF-8.
5. El alta conserva la sesion del administrador. Ingresar con la nueva cuenta
   cierra esa sesion y abre el login; no muestra ni conserva la contrasena
   despues del alta. La cuenta nueva ya puede acceder a solicitudes.

El registro es administrado segun las reglas del proyecto. Recepcion y
operativo no crean usuarios; supervisor consulta usuarios de su sucursal.
Los registros iniciales de administracion deben aprovisionarse localmente
por el responsable del entorno; no existe alta publica de administradores.

## API vigente

| Metodo | Ruta | Comportamiento |
| --- | --- | --- |
| POST | /api/auth/login | Publico. Recibe correo y password; devuelve mensaje y JWT de dos horas. |
| GET | /api/auth/me | JWT. Devuelve id, nombre, apellidos, correo, rol, sucursalId y sucursalNombre. |
| POST | /api/auth/logout | JWT. Revoca el token actual en PostgreSQL; otros inicios de sesión continúan activos. |
| GET | /api/usuarios/opciones-registro | Administrador. Devuelve sucursales activas/vigentes y roles. |
| POST | /api/usuarios | Administrador. Recibe nombre, apellidos, correo, password, rol y sucursalId; devuelve cuenta sin hash, estado activo y respuesta 201. |
| GET | /api/usuarios | Administrador: todas las cuentas. Supervisor: su sucursal. Otros roles: 403. |
| PUT | /api/usuarios/:id | Administrador. Actualiza nombre, apellidos, correo, rol, sucursalId y estatus, con updated_at para detectar conflictos de edicion. |

El correo se normaliza sin distinguir mayusculas y PostgreSQL garantiza
unicidad. Un duplicado devuelve 409. Nombre y apellidos admiten hasta 100
caracteres; apellidos es opcional en API por compatibilidad y requerido
en la pantalla de alta. El cliente no envia confirmPassword al servidor.

El backend usa bcrypt con costo 12 para cuentas nuevas. No permite asignar
un estatus distinto durante el alta. Revalida cuenta administradora, rol y
sucursales dentro de una transaccion con bloqueo de lectura antes de guardar.
La sucursal del administrador y la seleccionada deben seguir activas y vigentes.

Credenciales incorrectas devuelven el mismo mensaje y codigo 401, exista o
no el correo. Cuenta inactiva o sucursal inactiva/vencida devuelve 403 al
ingresar con credenciales correctas. El JWT conserva HS256 y se valida
contra la cuenta actual; no se confia en el rol guardado en el token.

El frontend guarda solo el JWT en sessionStorage y lo elimina al recibir 401.
El botón principal de cerrar sesión solicita primero su revocación en el servidor.
La tabla se instala con `004_sesiones_revocadas.sql`. Si falla la conexión,
se muestra el error y se permite reintentar. El cambio local de cuenta o el cierre
de la ventana no revoca todos los tokens del usuario. Restablecer la contraseña mediante recuperación invalida las sesiones anteriores.

## Comprobacion

83 pruebas automatizadas aprobadas y compilacion frontend correcta.
Pruebas HTTP reales de permisos, altas, bcrypt, duplicados, datos invalidos,
login, sesion actual, sucursales inactivas/vencidas y listado de solicitudes.
En navegador se verifico login incorrecto/correcto, mostrar contrasena,
retorno al registro, confirmacion distinta, alta real, sesion administradora
conservada, cambio de cuenta, registro de solicitud y permisos de recepcion.
Se revisaron escritorio y movil; los datos temporales se retiraron.

## Alcance pendiente

Validar el envío de recuperación con SMTP real y completar las pruebas de entrega antes de publicación.
La revocación del token actual se incorporó en la actualización del PR 9 del 2 de diciembre.
No se crearon commits ni se hizo push de este avance.
