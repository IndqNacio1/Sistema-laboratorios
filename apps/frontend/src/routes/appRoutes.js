export const roleNames = {
  administrador: 'Administrador', supervisor: 'Supervisor', operativo: 'Operativo', recepcion: 'Recepción',
};
const allRoles = Object.keys(roleNames);

export const appRoutes = [
  { label: 'Resumen', path: '/dashboard', module: 'Inicio', roles: allRoles },
  { label: 'Pacientes', path: '/pacientes', module: 'Atención y laboratorio', roles: allRoles },
  { label: 'Solicitudes', path: '/solicitudes-estudios/listado', module: 'Atención y laboratorio', roles: allRoles, aliases: ['/solicitudes-estudios'] },
  { label: 'Servicios', path: '/servicios', module: 'Atención y laboratorio', roles: allRoles, aliases: ['/estudios'] },
  { label: 'Inventario', path: '/inventario', module: 'Almacén', roles: ['administrador', 'supervisor', 'operativo'] },
  { label: 'Cobros', path: '/cobros', module: 'Finanzas', roles: ['administrador', 'supervisor', 'recepcion'] },
  { label: 'Cuentas', path: '/cuentas', module: 'Finanzas', roles: ['administrador'] },
  { label: 'Operaciones financieras', path: '/operaciones-financieras', module: 'Finanzas', roles: ['administrador', 'supervisor', 'recepcion'] },
  { label: 'Compras y ajustes', path: '/operaciones-inventario', module: 'Almacén', roles: ['administrador', 'supervisor'] },
  { label: 'Equipo médico', path: '/equipos', module: 'Atención y laboratorio', roles: ['administrador', 'supervisor', 'operativo'] },
  { label: 'Usuarios', path: '/usuarios', module: 'Administración', roles: ['administrador', 'supervisor'] },
  { label: 'Reportes', path: '/reportes', module: 'Administración', roles: ['administrador', 'supervisor'] },
  { label: 'Bitácora', path: '/bitacora', module: 'Administración', roles: ['administrador', 'supervisor'] },
  { label: 'Estado del sistema', path: '/estado-sistema', module: 'Administración', roles: ['administrador'] },
  { label: 'Sucursales', path: '/sucursales', module: 'Administración', roles: ['administrador'] },
];

export function canAccessRoute(role, path) {
  if (path === '/crear-cuenta') return role === 'administrador';
  if (path === '/solicitudes-estudios') return ['administrador', 'operativo', 'recepcion'].includes(role);
  const route = appRoutes.find((item) => item.path === path || item.aliases?.includes(path));
  return route?.roles.includes(role) || false;
}

export function getHomePath(role) {
  if (role === 'recepcion') return '/pacientes';
  if (role === 'operativo') return '/solicitudes-estudios/listado';
  return '/dashboard';
}
