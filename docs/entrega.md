# Instalación y entrega — versión 0.2.0

## Ejecutar desde el repositorio

```powershell
npm install
npm --workspace apps/backend run db:migrate
npm run desktop:dev
```

Se necesita PostgreSQL disponible. Para preparar una base vacía, crear `laboratorio_db` en PostgreSQL y configurar los datos de conexión. No borrar ni recrear una base que ya contiene información. Las migraciones 001 a 005 se administran mediante el comando anterior; no ejecutar solo el último archivo sobre una base vacía.

El primer arranque de escritorio permite indicar un administrador inicial si la base aún no tiene uno. En una base existente se conservan sus cuentas. Las credenciales de prueba no se incluyen en el instalador ni en la documentación pública.

## Instalador para Windows

Generar con `npm run desktop:dist`. El archivo esperado es `release/Sistema-Laboratorios-0.2.0-Setup.exe`. Instalarlo y abrir el acceso directo. No requiere Node.js en el equipo de destino; PostgreSQL y MongoDB son servicios separados. El instalador conserva la carpeta de datos de usuario al desinstalar, pero esto no sustituye un respaldo.

La versión de desarrollo está verificada. El ejecutable generado no tiene certificado de firma y la ejecución empaquetada fue bloqueada por Device Guard en este equipo. La aceptación de la versión instalada en un equipo autorizado sigue pendiente. Entregar el instalador al responsable de TI si la política de la empresa lo bloquea.

## Conexiones

Abre **Laboratorio → Conexión y configuración**. Escribe PostgreSQL, activa MongoDB si está disponible y completa SMTP si se utilizarán correos. Las contraseñas en blanco mantienen las guardadas; desactivar SMTP elimina sus datos de esa configuración. **Comprobar conexiones** verifica PostgreSQL, MongoDB y el acceso a SMTP sin enviar mensajes.

En desarrollo web se utiliza `apps/backend/.env`; Electron utiliza su propio `config.json`. Configurar uno no modifica automáticamente el otro. La carpeta privada se abre desde el mismo formulario de escritorio. No compartir esos archivos: contienen credenciales. El instalador excluye `.env`, configuración, resultados y datos locales.

En **Estado del sistema**, administrador consulta disponibilidad de PostgreSQL y MongoDB y si el correo está configurado o en modo de pruebas. Configurado no significa que se haya verificado la entrega de un correo.

## MongoDB local en este equipo

El asistente del repositorio instala MongoDB Community 8.0.40 desde el [servidor oficial](https://downloads.mongodb.org/current.json), comprueba el SHA-256 publicado y extrae el servidor y sus licencias. No cambia el firewall, el PATH ni los servicios de Windows. La [documentación de MongoDB](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-windows/) describe también la instalación como servicio.

```powershell
npm run mongo:install
npm run mongo:start
```

Se guarda bajo `%LOCALAPPDATA%/SistemaLaboratorios/MongoDB`. El servidor acepta conexiones únicamente en `127.0.0.1:27017`; los datos quedan en `data` y su registro en `mongo.log`. Usa `mongodb://127.0.0.1:27017/laboratorio_logs`. Si ya hay un servicio en ese puerto, no se sustituye. Electron puede iniciar este servidor local si está instalado con el asistente y esa dirección está configurada. Permanece en segundo plano al cerrar la aplicación, como servicio compartido por los clientes locales.

El asistente no instala el servidor en otros equipos mediante el instalador de la aplicación. En ellos debe instalarse MongoDB Community o configurarse un servidor autorizado. Este modo local está destinado al equipo de desarrollo; una instalación compartida requiere autenticación y administración de red por el responsable de TI.

## Correos

Solicitar al responsable del laboratorio servidor SMTP, puerto, usuario, contraseña de aplicación cuando corresponda y correo remitente. Configurarlos en el formulario de escritorio o mediante `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM` en el entorno del backend web. El puerto 465 utiliza TLS directo; para otros puertos se utiliza la negociación del servidor.

La comprobación de conexión no envía correos. La entrega real de notificaciones y recuperación requiere una prueba con un destinatario autorizado y el servicio del laboratorio. `SMTP_TEST_MODE=true` produce mensajes en memoria y no debe confundirse con entrega real.

## Respaldos y actualización

Conservar un respaldo de PostgreSQL antes de aplicar actualizaciones, la base de auditoría de MongoDB y la carpeta `resultados` del perfil de Electron. Respaldar la configuración en una ubicación privada. En desarrollo web los PDF están en la ruta definida por `RESULTS_DIR` o en `apps/backend/uploads`.

Actualizar código, instalar dependencias, aplicar migraciones y reiniciar. Comprobar inicio de sesión, consulta de un paciente y descarga de un resultado existente. Restaurar una copia en una base aparte para verificar un respaldo; no probar restauraciones sobre la base de trabajo.

## Límites de esta entrega

- Las mediciones automáticas de equipos reales siguen pendientes por acuerdo; el catálogo sí funciona.
- SMTP requiere credenciales y verificación de entrega real.
- El inventario es global, no hay stock físico separado por sucursal.
- No incluye facturación fiscal, devoluciones ni cancelación de pagos confirmados.
- La validación del instalador y de restauración de respaldos en otro equipo debe documentarse al realizarla. Las pruebas de desarrollo no sustituyen esa aceptación.

Consultar el [manual de usuario](manual-usuario.md) y la [operación integrada](api/operacion-integrada.md) para los flujos disponibles.

## Verificación del 12 de diciembre de 2026

- 129 pruebas aprobadas, sin fallos ni omisiones, incluyendo PostgreSQL y auditoría persistida en una base MongoDB temporal independiente.
- Compilación del frontend y prueba de escritorio con inventario inicial, receta de materiales, consumo único de insumos, PDF, historial, abonos, transferencias, equipos y recuperación con correo en memoria.
- Formulario de conexiones verificado con PostgreSQL y MongoDB reales; rechazo seguro de un SMTP no disponible, sin enviar mensajes ni alterar la configuración guardada.
- Paquete ASAR revisado: incluye la migración 005 y los módulos nuevos, sin archivos privados de entorno ni resultados locales.

Para repetir las pruebas de integración con auditoría real desde PowerShell:

```powershell
$env:TEST_MONGO_URI='mongodb://127.0.0.1:27017/laboratorio_logs'
node --test --test-concurrency=2 apps/backend/tests/*.test.mjs apps/frontend/tests/*.test.mjs desktop/tests/*.test.cjs
```

Las pruebas crean datos temporales y los eliminan al finalizar. La prueba de auditoría utiliza su propia base `laboratorio_pruebas_<identificador>` y elimina únicamente esa base. Ejecutarlas en el entorno de desarrollo con PostgreSQL y MongoDB disponibles.
