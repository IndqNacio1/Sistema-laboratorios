# Checklist de Pruebas y Aseguramiento de Calidad (QA)

- **Proyecto:** Sistema de Laboratorios Clínicos INDQ S.A. DE C.V. (`Sistema-laboratorios`)
- **Responsable de Pruebas:** Cristhian Manuel Márquez Verdugo
- **Responsable de Documentación:** Julio Cesar Lugo Franco 
- **Rama / Versión:** `qa/evaluacion-final` / `v0.3.0`

---

## 1. Integración Técnica y Pruebas Automatizadas

- [x] **Repositorio limpio:** `git status -s` sin archivos `.env`, temporales ni PDFs de prueba rastreados en `apps/backend/uploads/`.
- [x] **Migraciones de PostgreSQL al día:** Ejecución exitosa de las migraciones `001` a `005` en `laboratorio_db` (*No migrations are pending*).
- [x] **Suite de pruebas automatizadas del Backend (86/86):** Ejecución completa de los 15 archivos de pruebas aprobando el 100% de los casos de integración, módulos, seguridad y auditoría (0 fallos).
- [x] **Compilación de producción del Frontend:** Ejecución limpia del build de Vite sin errores de empaquetado.
- [x] **Arranque y conexión en vivo:** Backend (`http://localhost:3000`) y Frontend (`http://localhost:5173`) operativos con conexión estable a PostgreSQL y MongoDB local (`laboratorio_logs`).

---

## 2. Pruebas Funcionales por Perfil (End-to-End en UI)

### Perfil Recepción (`recepcion@indq.mx` y `norte@indq.mx`)
- [x] **Inicio de sesión y sesión activa:** Acceso correcto con almacenamiento seguro del JWT y redirección al panel principal.
- [x] **Alta y búsqueda de pacientes:** Registro exitoso de paciente asociado automáticamente a la sucursal del usuario (`Matriz`) y filtrado en vivo por nombre o teléfono.
- [x] **Validación de campos obligatorios:** Alerta controlada en interfaz si se intenta guardar un paciente sin nombre o apellidos.
- [x] **Creación de orden de estudio:** Alta de estudio clínico con folio único y estatus inicial `Pendiente`.
- [x] **Registro de cobro y pago:** Cobro exitoso en el módulo de Cobros asociado al estudio y cuenta receptora (`Caja Principal Matriz`), con actualización inmediata de saldo pendiente e historial de pagos.
- [x] **Restricción de módulos:** Ocultamiento de opciones administrativas y financieras en el menú lateral y pantalla de *Acceso restringido* al intentar navegar directamente por URL a rutas protegidas (`/usuarios`, `/sucursales`, `/cuentas`).

### Perfil Operativo (`operativo@indq.mx`)
- [x] **Consulta y gestión de estudios:** Visualización de las órdenes de estudio correspondientes a su sucursal y transición de estados (`Pendiente` → `En proceso` → `Completado`).
- [x] **Carga de resultado en PDF:** Subida exitosa de un documento `.pdf` válido (menor a 5 MB), guardándose en servidor, habilitando descarga íntegra y confirmación previa de reemplazo.
- [x] **Gestión de inventario y alertas:** Acceso a módulos operativos de Equipo médico e Inventario con control de existencias y alertas de reposición.

### Perfil Administrador (`admin@indq.mx`)
- [x] **Resumen operativo (Dashboard ejecutivo):** Visualización completa de indicadores consolidados (solicitudes totales, pendientes, en proceso y listado de solicitudes recientes).
- [x] **Administración general y financiera:** Gestión de sucursales, creación y edición de cuentas de usuario con rol y sucursal asignada, catálogo de servicios con insumos vinculados, cuentas financieras y operaciones.
- [x] **Reportes y cierre de sesión:** Consulta de reportes financieros con filtrado por fechas y exportación CSV, además de cierre de sesión con limpieza de credenciales y redirección a `/login`.

---

## 3. Pruebas de Blindaje y Seguridad (Adversariales)

- [x] **Aislamiento multi-sucursal (IDOR):** Un usuario de `Sucursal Norte` (`norte@indq.mx`) no puede listar ni consultar por folio o UUID registros de pacientes, solicitudes o cobros pertenecientes a `Matriz` (*"No tienes permiso para realizar esta accion"*).
- [x] **Inyección de sucursal en peticiones:** Si se envía otro identificador de sucursal en el cuerpo de una petición, el backend lo ignora y aplica la sucursal del token JWT autenticado.
- [x] **Falsificación y rechazo de archivos en subida de resultados:** Filtro `.pdf` en selector de interfaz y rechazo controlado en backend ante archivos falsos o corruptos sin firma válida `%PDF-` (*"Adjunta un archivo PDF válido"*), archivos mayores a 5 MB o peticiones sin archivo adjunto (cero errores 500).
- [x] **Validación de reglas numéricas:** Rechazo controlado al intentar registrar cobros, movimientos financieros o ajustes de inventario con montos o cantidades negativas o en 0.
- [x] **Revocación de JWT:** Reutilizar un token después de cerrar sesión devuelve error de autorización (`401 Unauthorized`).
- [x] **Protección de credenciales:** Las respuestas de autenticación y consulta de usuarios nunca exponen contraseñas, y en PostgreSQL todas las claves están cifradas con `bcrypt`.

---

## 4. Persistencia, Auditoría y Preparación de Entrega

- [x] **Bitácora de auditoría en MongoDB:** Todas las operaciones críticas (sesiones, pacientes, resultados clínicos, cobros, movimientos financieros y reportes) quedan registradas en `laboratorio_logs` con usuario, módulo, acción, detalle y fecha/hora.
- [x] **Catálogo base listo para evaluación:** Base de datos precargada con sucursales, usuarios de prueba por perfil, catálogo de estudios clínicos, cuentas e inventario inicial para la validación de INDQ.
- [x] **Cierre de rama de evaluación:** Revisión de `git status` limpio en `qa/evaluacion-final` previo a la entrega documental.
