# Sistema de Laboratorios Clínicos — INDQ S.A. DE C.V.

Plataforma web integral para la gestión multi-sucursal de laboratorios clínicos: control de pacientes, catálogo y carga de resultados en PDF, punto de venta, inventario de insumos, reportes ejecutivos y bitácora de auditoría.

## Arquitectura
- **Backend (`apps/backend`)**: Node.js, Express, TypeORM (PostgreSQL), Mongoose (MongoDB para bitácora de auditoría), JWT con revocación en memoria y subida de PDF con Multer.
- **Frontend (`apps/frontend`)**: React 18, Vite, Tailwind CSS, Material UI, Axios y React Router v7.

## Instalación y configuración
1. `npm install` en la raíz del monorepo.
2. `cp apps/backend/.env.example apps/backend/.env` y configura `JWT_SECRET`, PostgreSQL y MongoDB.
3. `echo "VITE_API_URL=http://localhost:3000/api" > apps/frontend/.env`.

## Migraciones y datos iniciales (Seed)
- Ejecutar migraciones: `npm --prefix apps/backend run migration:run`
- Revertir última migración: `npm --prefix apps/backend run migration:revert`
- Cargar sucursal y usuarios iniciales (solo desarrollo): `npm --prefix apps/backend run seed` (bloqueado en `NODE_ENV=production` sin `--force`; no sobrescribe contraseñas ni roles existentes).

## Pruebas y ejecución
- Pruebas integrales (13 tests): `npm --prefix apps/backend test`
- Desarrollo: `npm --prefix apps/backend run dev` y `npm --prefix apps/frontend run dev`
- Build producción frontend: `npm --prefix apps/frontend run build`
- Producción backend: `NODE_ENV=production npm --prefix apps/backend start`
