# Actualización selectiva del backend de Cristhian

Las limitaciones de finanzas, inventario y recuperación descritas aquí corresponden a esta integración inicial. El avance posterior está documentado en [operación integrada](operacion-integrada.md).

Fuente: [PR 9](https://github.com/IndqNacio1/Sistema-laboratorios/pull/9), rama `Cristhian`, revisada el 2 de diciembre de 2026. No se creó un PR nuevo: el PR existente recibió los commits `b655c69`, `d680af0`, `3eb8d30` y `2f26884`. Esta integración adapta sus aportes a la base actual; no es un merge completo de su rama ni modifica su PR remoto.

## Aportes incorporados

- Cierre de sesión en `POST /api/auth/logout`. El botón principal ahora espera la confirmación del servidor antes de cerrar la sesión local. Los JWT nuevos tienen identificador único. La revocación almacena únicamente el hash SHA-256 y su vencimiento en PostgreSQL; sobrevive a reinicios y no afecta otros tokens de la misma cuenta.
- Paginación y búsqueda de pacientes, servicios e inventario, y paginación de ventas heredadas. Se mantiene el alcance de pacientes por sucursal y la precisión de existencias de tres decimales.
- Clasificación de errores de PostgreSQL: duplicados, relaciones inválidas, identificadores mal formados, restricciones y longitudes. Las respuestas conservan `message`, como espera el frontend, y no incluyen SQL ni detalles internos.
- Restricción de orígenes CORS y límite JSON de 1 MB. Se admiten los orígenes web configurados y el mismo origen de la API local de Electron. Se conserva el límite de intentos del login.
- Resumen ejecutivo ampliado con pacientes registrados según periodo y sucursal. Administrador recibe el número actual de insumos activos con stock menor o igual a su mínimo y los primeros 20 para resurtir. Son indicadores globales actuales, independientes del periodo y de la sucursal clínica; supervisor no recibe existencias de otras áreas.
- Auditoría de consultas satisfactorias de reportes financieros. Se registra ruta sin parámetros, identificador del recurso y código HTTP, sin copiar contraseñas, cuerpos de peticiones ni datos clínicos. `/api/reportes/auditoria` funciona como alias de `/bitacora` con los mismos permisos y filtros.
- Validación del importe y estado de ventas heredadas; se limita el alta a sus campos permitidos. No se asignan identificadores ni marcas de auditoría desde el cuerpo enviado por el cliente.

## Contrato de paginación

```text
GET /api/pacientes?page=1&limit=20&search=nombre
GET /api/servicios?page=1&limit=20&search=nombre
GET /api/inventarios?page=1&limit=20&search=insumo&stockBajo=true
GET /api/ventas?page=1&limit=20
```

Con `page` o `limit`, la respuesta es `{ items, total, page, limit }`. El límite máximo es 100 y se rechazan valores mal formados. Sin ambos parámetros se conserva la respuesta como arreglo para que sigan funcionando las pantallas existentes. Buscar no convierte automáticamente la respuesta en una página.

## Base de datos y despliegue

Se añadió `004_sesiones_revocadas.sql`. Para desarrollo web ejecutar `npm --workspace apps/backend run db:migrate` antes de reiniciar el backend. El arranque comprueba que exista la tabla de revocaciones; la aplicación de escritorio aplica la migración automáticamente al iniciar. La migración se aplicó en la base local durante la integración.

`CORS_ORIGINS` permite ampliar los orígenes web autorizados, separados por comas. Por defecto se permiten `http://localhost:5173`, `http://127.0.0.1:5173` y `http://localhost:4200`. CORS no sustituye autenticación: todos los módulos protegidos siguen verificando cuenta, rol y sucursal actuales en PostgreSQL.

## Diferencias que se conservaron

La rama de Cristhian propone entidades y migraciones en `public`; la aplicación actual usa el esquema `laboratorio`, separa servicios del catálogo y estudios de pacientes y mantiene pagos e inventario transaccionales. No se copiaron sus migraciones, semillas de cuentas, pantallas ni contratos alternativos de respuesta.

Se conservaron bcrypt obligatorio, importes exactos, bloqueo de pagos duplicados, autorización y firma de resultados PDF, sucursales vigentes y controles de concurrencia. El inventario y las cuentas actuales no tienen columna de sucursal; no se agregó una separación ficticia. Las ventas heredadas siguen siendo administrativas y no representan un punto de venta clínico integrado.

MongoDB y SMTP continúan dependiendo de servicios configurados. Esta actualización no verifica su disponibilidad ni sustituye esas conexiones con datos ficticios. El cierre del token funciona mientras el backend está disponible; si la solicitud falla, el botón informa el error y permite reintentar. El borrado local de una sesión por otros motivos no equivale a una revocación global de todos sus dispositivos.

## Verificación

Pruebas HTTP reales de PostgreSQL para compatibilidad de listados, paginación, sucursales, decimales, CORS, límite JSON y cierre de sesión. Se comprueba la revocación después de destruir y reiniciar el pool de conexiones. Pruebas de frontend comprueban que el botón de logout solicita primero la revocación y no confirma una caída de red como cierre satisfactorio.
