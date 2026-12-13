# Aplicación de escritorio para Windows

El cliente React se distribuye con Electron y un instalador NSIS para Windows x64. La aplicación inicia su propia API en una dirección local con puerto disponible y la cierra al salir. No requiere ejecutar Node.js ni abrir terminales en el equipo donde se instala.

## Desarrollo y distribución

Desde la raíz del repositorio:

```powershell
npm install
npm run desktop:dev
npm run desktop:dist
```

El último comando genera actualmente `release/Sistema-Laboratorios-0.3.0-Setup.msi`, con un asistente de Windows y accesos directos. La distribución no tiene certificado de firma ni actualizaciones automáticas. Consulta la [guía del instalador](../instalador-windows.md) para conocer la configuración y las validaciones pendientes; la [entrega 0.2.0](../entrega.md) documenta la versión anterior.

`desktop:prepare` compila el frontend con `/api` como URL relativa. Los comandos habituales de desarrollo web siguen disponibles. La aplicación utiliza contexto aislado, renderer sin acceso a Node.js y navegación limitada a su servidor local. La configuración se comunica mediante funciones específicas del preload.

## Primera ejecución

1. Tener PostgreSQL disponible, local o en un servidor accesible. Crear una base vacía llamada `laboratorio_db` si todavía no existe.
2. Abrir el programa y escribir servidor, puerto, nombre de base, usuario y contraseña de PostgreSQL. No es la contraseña maestra de pgAdmin.
3. Para una base nueva, completar también el correo y contraseña del administrador inicial. Si ya hay un administrador activo se conservan las cuentas existentes.
4. Seleccionar **Guardar y abrir**. Se verifica la conexión y se aplican las migraciones SQL pendientes. El usuario de conexión necesita permisos para preparar el esquema.
5. Iniciar sesión con una cuenta del laboratorio.

Se puede volver a estos datos desde **Laboratorio → Conexión y configuración**. Un error de conexión muestra este formulario. En desarrollo, si no hay configuración de escritorio, se utiliza como punto de partida el `.env` privado del backend.

La configuración queda en `config.json` dentro del directorio de datos del usuario de Electron, accesible desde **Abrir carpeta de configuración**. Contiene credenciales y debe mantenerse fuera del repositorio. Los resultados clínicos se guardan en la subcarpeta `resultados`, fuera de la instalación. La desinstalación conserva estos datos; las copias de seguridad deben incluir PostgreSQL y los documentos.

## Servicios externos y alcance

El instalador incluye la interfaz, la API y los scripts SQL; PostgreSQL y MongoDB se administran por separado. Para auditoría debe configurarse una conexión real de MongoDB. El correo requiere datos SMTP válidos; se pueden configurar mediante las claves `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM` del archivo privado. No se incluyen contraseñas del equipo de desarrollo en el instalador.

La interfaz actual permite consultar un estudio por folio y registrar su pago completo en efectivo, tarjeta o transferencia. El precio se valida en el servidor. Se calcula el cambio en efectivo, se impiden duplicados y se consulta el historial con búsqueda, fechas y método de pago. Administrador y recepción registran pagos; supervisor consulta los de su sucursal. Los movimientos de cuentas financieras, pagos parciales, métodos combinados y cierres de caja siguen pendientes.

## Validación

Se comprueba el cliente Electron en desarrollo con PostgreSQL mediante cuentas y estudios temporales: inicio de sesión, consulta de folio, pago, cambio, persistencia al recargar, filtros y bloqueo de duplicados. Al cerrar la ventana se comprueba que el servidor local deje de responder. También se verifica el formulario de configuración y el mensaje ante una conexión no disponible. El instalador se generó, pero Device Guard bloqueó el ejecutable empaquetado en el equipo de prueba; la validación de la versión instalada está pendiente. Las pruebas de configuración se ejecutan con:

```powershell
node --test desktop/tests/*.test.cjs
```
