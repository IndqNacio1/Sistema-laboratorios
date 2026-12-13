import React, { useEffect } from 'react';
import { SessionProvider, useSession } from './context/SessionContext.jsx';
import { appRoutes, canAccessRoute, getHomePath } from './routes/appRoutes.js';
import { clearSession } from './services/session.js';
import AppShell from './layouts/AppShell.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import PatientsPage from './pages/PatientsPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import BranchesPage from './pages/BranchesPage.jsx';
import StudyRequestPage from './pages/StudyRequestPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import CreateAccountPage from './pages/CreateAccountPage.jsx';
import StudyRequestsListPage from './pages/StudyRequestsListPage.jsx';
import InventoryPage from './pages/InventoryPage.jsx';
import PaymentsPage from './pages/PaymentsPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import AuditPage from './pages/AuditPage.jsx';
import AccountsPage from './pages/AccountsPage.jsx';
import FinancialOperationsPage from './pages/FinancialOperationsPage.jsx';
import StockOperationsPage from './pages/StockOperationsPage.jsx';
import EquipmentPage from './pages/EquipmentPage.jsx';
import RecoveryPage from './pages/RecoveryPage.jsx';
import SystemStatusPage from './pages/SystemStatusPage.jsx';

function ProtectedPages() {
  const { user, loading, error, retry } = useSession();
  const path = window.location.pathname;
  const publicPage = ['/login', '/crear-cuenta', '/recuperar-cuenta'].includes(path);
  useEffect(() => {
    if (publicPage || loading || error) return;
    if (!user) window.location.replace('/login?next=' + encodeURIComponent(path));
    else if (path === '/') window.location.replace(getHomePath(user.rol));
  }, [publicPage, loading, error, user, path]);
  if (path === '/login') return <LoginPage />;
  if (path === '/recuperar-cuenta') return <RecoveryPage />;
  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-100"><p role="status" className="text-sm text-slate-600">Verificando sesión...</p></main>;
  if (error && !publicPage) return <main className="mx-auto mt-20 max-w-md space-y-4 rounded border bg-white p-6"><p role="alert">{error.message}</p><button onClick={retry} className="mr-4 underline">Reintentar</button><button onClick={() => { clearSession(); window.location.assign('/login'); }} className="underline">Cambiar cuenta</button></main>;
  if (!user && !publicPage) return null;
  if (user && path !== '/' && !canAccessRoute(user.rol, path)) {
    const known = path === '/crear-cuenta' || appRoutes.some((item) => item.path === path || item.aliases?.includes(path));
    return <AppShell title={known ? 'Acceso restringido' : 'Página no encontrada'}>
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <p>{known ? 'Tu cuenta no tiene permiso para entrar a esta sección.' : 'La dirección solicitada no está disponible.'}</p>
        <a href={getHomePath(user.rol)} className="mt-4 inline-block font-medium text-sky-800 underline">Volver a mi inicio</a>
      </section>
    </AppShell>;
  }
  if (path === '/reportes') return <ReportsPage />;
  if (path === '/estado-sistema') return <SystemStatusPage />;
  if (path === '/operaciones-financieras') return <FinancialOperationsPage />;
  if (path === '/operaciones-inventario') return <StockOperationsPage />;
  if (path === '/equipos') return <EquipmentPage />;
  if (path === '/cuentas') return <AccountsPage />;
  if (path === '/bitacora') return <AuditPage />;
  if (window.location.pathname === '/cobros') return <PaymentsPage />;
  if (window.location.pathname === '/inventario') return <InventoryPage />;
  if (window.location.pathname === '/crear-cuenta') return <CreateAccountPage />;
  if (window.location.pathname === '/solicitudes-estudios/listado') return <StudyRequestsListPage />;
  if (window.location.pathname === '/solicitudes-estudios') {
    return <StudyRequestPage />;
  }
  if (window.location.pathname === '/sucursales') {
    return <BranchesPage />;
  }
  if (['/servicios', '/estudios'].includes(window.location.pathname)) {
    return <ServicesPage />;
  }
  if (window.location.pathname === '/pacientes') {
    return <PatientsPage />;
  }
  if (window.location.pathname === '/usuarios') {
    return <UsersPage />;
  }

  return <DashboardPage />;
}

export default function App() {
  return <SessionProvider><ProtectedPages /></SessionProvider>;
}
