import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { appRoutes } from '../routes/appRoutes.js';
import { cerrarSesion, obtenerUsuarioActual } from '../services/auth.service.js';

function AppShell({ children, title = 'Resumen operativo', subtitle = 'Panel administrativo' }) {
  const location = useLocation();
  const usuario = obtenerUsuarioActual();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white px-5 py-6 lg:flex lg:flex-col lg:justify-between">
        <div>
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">INDQ S.A. DE C.V.</p>
            <h1 className="mt-1 text-lg font-semibold">Laboratorios</h1>
          </div>

          <nav className="mt-8 space-y-1">
            {appRoutes.map((route) => {
              const activa = location.pathname === route.path;
              return (
                <Link
                  key={route.path}
                  to={route.path}
                  className={`block rounded px-3 py-2 text-sm ${
                    activa
                      ? 'bg-slate-900 font-medium text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {route.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={cerrarSesion}
          className="w-full rounded border border-slate-300 px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Cerrar sesión
        </button>
      </aside>

      <div className="lg:pl-64">
        <header className="border-b border-slate-200 bg-white px-5 py-4">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">{subtitle}</p>
              <h2 className="text-lg font-semibold">{title}</h2>
            </div>
            <div className="text-right text-sm text-slate-500">
              <p className="font-medium text-slate-800">{usuario?.nombre || 'Usuario activo'}</p>
              <p className="capitalize">{usuario?.rol || 'Personal'}</p>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-5 py-6">{children}</main>
      </div>
    </div>
  );
}

export default AppShell;
