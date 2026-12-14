import React, { useState } from 'react';
import { Avatar, Button, Chip } from '@mui/material';
import { appRoutes, roleNames } from '../routes/appRoutes.js';
import { useSession } from '../context/SessionContext.jsx';
import { logout as closeSession } from '../services/authService.js';
import { navigate } from '../services/navigation.js';

export default function AppShell({ children, title = 'Resumen operativo', subtitle = 'Laboratorio' }) {
  const { user } = useSession();
  const [closing, setClosing] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const routes = appRoutes.filter((route) => route.roles.includes(user?.rol));
  const groups = [...new Set(routes.map((route) => route.module))];
  const role = roleNames[user?.rol] || 'Cuenta';
  const fullName = [user?.nombre, user?.apellidos].filter(Boolean).join(' ');
  const path = window.location.pathname;
  const active = (route) => route.path === path || route.aliases?.includes(path);
  const logout = async () => {
    if (closing) return;
    setClosing(true); setLogoutError('');
    try { await closeSession(); navigate('/login', { replace: true }); }
    catch (error) { setLogoutError(error.message); setClosing(false); }
  };
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <a href="#contenido" className="sr-only z-50 rounded bg-white p-3 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Ir al contenido</a>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-slate-900 px-5 py-6 text-white lg:flex">
        <a href="/" className="block border-b border-slate-700 pb-6">
          <span className="text-lg font-semibold tracking-tight">Laboratorios</span>
          <span className="mt-2 block text-sm text-slate-300">{role}</span>
        </a>
        <nav aria-label="Navegación principal" className="flex-1 space-y-6 overflow-y-auto py-6">
          {groups.map((group) => <div key={group}>
            <p className="mb-2 px-3 text-xs font-medium text-slate-400">{group}</p>
            <div className="space-y-1">{routes.filter((route) => route.module === group).map((route) => (
              <a key={route.path} href={route.path} aria-current={active(route) ? 'page' : undefined}
                className={`block rounded-lg px-3 py-2.5 text-sm transition-colors ${active(route) ? 'bg-sky-700 font-semibold text-white' : 'text-slate-200 hover:bg-slate-800 hover:text-white'}`}>{route.label}</a>
            ))}</div>
          </div>)}
        </nav>
        <div className="border-t border-slate-700 pt-4"><p className="truncate text-sm font-medium">{fullName}</p><p className="mt-1 truncate text-xs text-slate-400">{user?.sucursalNombre}</p></div>
      </aside>
      <div className="lg:pl-64">
        <header className="border-b border-slate-200 bg-white px-6 py-5">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div><p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">{subtitle}</p><h1 className="text-xl font-semibold tracking-tight">{title}</h1></div>
            <div className="flex items-center gap-3">
              <Avatar sx={{ bgcolor: '#e0f2fe', color: '#075985', width: 38, height: 38, fontSize: 15 }}>{user?.nombre?.slice(0, 1).toUpperCase()}</Avatar>
              <div className="max-w-xs"><p className="truncate text-sm font-semibold">{fullName}</p><p className="truncate text-xs text-slate-500">{user?.sucursalNombre}</p></div>
              <Chip label={role} size="small" variant="outlined" sx={{ borderColor: '#cbd5e1', color: '#334155' }} />
              <Button disabled={closing} onClick={logout} variant="outlined" size="small">{closing ? 'Cerrando...' : 'Cerrar sesión'}</Button>
            </div>
          </div>
        </header>
        <nav aria-label="Navegación principal" className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          {routes.map((route) => <a key={route.path} href={route.path} aria-current={active(route) ? 'page' : undefined} className={`shrink-0 rounded-lg px-3 py-2 text-sm ${active(route) ? 'bg-sky-50 font-semibold text-sky-900' : 'text-slate-600'}`}>{route.label}</a>)}
        </nav>
        <main id="contenido" tabIndex={-1} className="mx-auto max-w-6xl px-6 py-7 focus:outline-none">{logoutError && <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-sm text-red-800">{logoutError}</p>}{children}</main>
      </div>
    </div>
  );
}
