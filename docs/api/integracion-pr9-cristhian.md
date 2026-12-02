# Integración del PR 9 - 23 de noviembre de 2026

Se integra origin/Cristhian (977ad14) en julio, adaptando los módulos al
esquema laboratorio, UUID, roles actuales y una sola sesión JWT.

## Preparación

Ejecutar npm install y npm --workspace apps/backend run db:migrate.
La nueva migración 003_resultados_pdf agrega ruta_pdf, resultado_subido_por
y resultado_subido_at. Ya se aplicó en la base local. Las migraciones
001 y 002 siguen formando parte de la instalación desde cero.

Configurar apps/backend/.env con MONGO_URI para auditoría y SMTP_HOST,
SMTP_PORT, SMTP_USER, SMTP_PASS y SMTP_FROM para correo.
SMTP_TEST_MODE=true genera mensajes en memoria durante pruebas.
En este equipo no se encontró un servidor MongoDB local. Su persistencia
real y la entrega externa de correo quedan pendientes de configurar y verificar.
Si MongoDB falla, PostgreSQL continúa disponible, pero no se guardan eventos
nuevos de auditoría y su consulta devuelve 503.

## Resultados

POST /api/solicitudes-estudios/:id/upload recibe multipart con documento.
Administración y operativo suben PDF con verificación de sucursal.
GET /api/solicitudes-estudios/:id/resultado descarga con autenticación.
El listado del frontend incluye Subir PDF y Descargar PDF según permisos.
/api/estudios/:id/upload se conserva como compatibilidad del PR.

Se aceptan PDFs de hasta 5 MB, comprobando su firma inicial. Los archivos
se guardan con UUID en apps/backend/uploads, fuera del control de versiones.
Una carga correcta marca el estudio completado. Reemplazar un resultado
retira el archivo anterior. Una operación fallida retira el nuevo.
La respuesta informa si el correo se envió, se probó, falló o requiere configuración.

## Pagos, reportes y bitácora

- POST /api/pagos recibe estudioId (o estudio_id), monto, metodoPago (o metodo_pago) y montoRecibido opcional. Administración y recepción registran pagos completos.
- El importe debe coincidir con el costo actual del servicio. El usuario procede de la sesión, el estado es pagado y el cambio se calcula en centavos.
- La transacción y la restricción única impiden cobrar dos veces el mismo estudio.
- GET /api/pagos consulta global para administración y por sucursal para recepción y supervisor.
- GET /api/reportes/resumen calcula estudios, pendientes e ingresos pagados, globales para administración y de su sucursal para supervisor.
- GET /api/reportes/bitacora pagina eventos de MongoDB con el mismo ámbito.

Estos endpoints preparan la conexión de una pantalla de cobros. Falta
actualizar saldos de cuentas, cortes de caja y estados mensuales. El precio
histórico del estudio sigue pendiente.

## Permisos

Pacientes, servicios, sucursales, inventario y ventas requieren sesión.
El middleware consulta cuenta, rol y sucursal vigentes en PostgreSQL.
Solo administración reasigna sucursales y gestiona servicios.
Recepción y supervisor registran pacientes de su sucursal. Operativo consulta.
La ruta anterior de ventas queda restringida a administración.
El login limita a 30 intentos por IP cada 15 minutos.

La bitácora registra identidad, sucursal, módulo, acción y referencia.
No copia contraseñas, tokens, archivos ni fichas clínicas del cuerpo HTTP.

## Verificación

99 pruebas aprobadas y compilación frontend correcta. Se comprobaron PDFs
inválidos, límites de tamaño, permisos entre sucursales, carga, reemplazo y
descarga, pagos concurrentes y reportes reales en PostgreSQL.
Correo probado en memoria y auditoría con un modelo simulado.
En navegador se verificaron login, carga PDF, estado completado, descarga
y persistencia al recargar. Los datos temporales se retiraron al terminar.
