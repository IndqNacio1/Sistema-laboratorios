# Sistema-laboratorios
Sistema de escritorio para la gestión integral de un laboratorio médico, con módulos para usuarios, pacientes, estudios, cobros, inventario, finanzas y sucursales. Desarrollado con React, Tailwind, MUI, Node.js, PostgreSQL y MongoDB.

## Estructura inicial

apps/
  frontend/   Aplicacion de escritorio con React, Tailwind y MUI.
  backend/    API con Node.js y conexion a bases de datos.
docs/         Documentacion, planeacion y analisis del proyecto.

## Comandos iniciales

```bash
npm install
npm run dev:frontend
npm run dev:backend
```

## Aplicación de escritorio

Ejecutar `npm run desktop:dev` para abrir el programa o `npm run desktop:dist` para generar el instalador de Windows en `release`. PostgreSQL debe estar disponible. Consulta la [guía de instalación y configuración](docs/arquitectura/aplicacion-escritorio.md).

## Modulos principales

- Autenticacion y usuarios
- Pacientes
- Estudios
- Finanzas
- Punto de venta
- Inventario
- Laboratorio / servicios
- Reportes y dashboard

## Documentacion

- [Manual de usuario](docs/manual-usuario.md)
- [Instalador de Windows 0.3.0](docs/instalador-windows.md)
- [Despliegue centralizado en Railway](docs/despliegue-railway.md)
- [Instalación y entrega 0.2.0](docs/entrega.md)

- [Operación integrada: finanzas, inventario, materiales y recuperación](docs/api/operacion-integrada.md)

- [Actualización del backend de Cristhian — PR 9](docs/api/integracion-pr9-actualizacion-2026-12-02.md)

- [Reportes, bitácora y cuentas financieras](docs/api/reportes-bitacora-cuentas.md)

- [Arquitectura frontend/backend](docs/arquitectura/arquitectura-frontend-backend.md)
- [Estructura inicial de rutas](docs/arquitectura/estructura-rutas.md)
- [Base de datos inicial PostgreSQL y MongoDB](docs/arquitectura/base-datos-inicial.md)
- [Contratos de API - Autenticacion](docs/api/contratos-autenticacion.md)
- [Contratos de API - Usuarios](docs/api/contratos-usuarios.md)
- [Integracion del frontend de usuarios](docs/api/integracion-usuarios-frontend.md)
- [Inicio de sesion y creacion de cuentas](docs/api/inicio-sesion-cuentas.md)
- [Integración de resultados, pagos y auditoría del PR 9](docs/api/integracion-pr9-cristhian.md)
- [Integracion de pacientes](docs/api/integracion-pacientes.md)
- [Integracion del catalogo de servicios](docs/api/integracion-servicios.md)
- [Integracion de sucursales](docs/api/integracion-sucursales.md)
- [Avance de solicitud de estudios](docs/planeaciones/avance-2026-11-04-solicitud-estudios.md)
- [Guardado y listado de solicitudes de estudios](docs/api/integracion-solicitudes-estudios.md)
- [Reglas de acceso por rol](docs/api/reglas-acceso-roles.md)
- [Diccionario de datos inicial](docs/modelos/diccionario-datos-inicial.md)
- [Base local de PostgreSQL](docs/modelos/base-local-postgresql.md)
- [Revision de consistencia del diccionario de datos](docs/modelos/revision-consistencia-diccionario.md)
- [Preparacion para diagrama de base de datos](docs/modelos/preparacion-diagrama-base-datos.md)
- [Diagrama inicial de clases](docs/diagramas/diagrama-clases-inicial.md)
- [Relaciones y reglas iniciales del modelo](docs/modelos/relaciones-y-reglas-iniciales.md)
- [Modulo de autenticacion y usuarios](docs/modulos/autenticacion-usuarios.md)
- [Procesos principales iniciales](docs/procesos/procesos-principales-iniciales.md)
- [Diagramas de procesos](docs/diagramas/procesos/README.md)
- [Cierre semanal 2026-09-25](docs/planeaciones/cierre-semanal-2026-09-25.md)
- [Sincronizacion entre Figma y diccionario de datos](docs/diseno/sincronizacion-figma-datos.md)
- [Avance frontend 2026-10-01](docs/planeaciones/avance-2026-10-01-frontend.md)
- [Avance frontend usuarios 2026-10-06](docs/planeaciones/avance-2026-10-06-usuarios-frontend.md)
- [Avance frontend usuarios 2026-10-07](docs/planeaciones/avance-2026-10-07-usuarios-frontend.md)
- [Avance frontend usuarios 2026-10-08](docs/planeaciones/avance-2026-10-08-usuarios-api.md)
- [Avance frontend usuarios 2026-10-12](docs/planeaciones/avance-2026-10-12-servicio-usuarios.md)
