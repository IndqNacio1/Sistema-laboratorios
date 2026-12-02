import React, { useEffect, useMemo, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import api from '../services/api.js';

const userColumns = [
  { key: 'idCorto', label: 'ID' },
  { key: 'nombre', label: 'Nombre' },
  { key: 'correo', label: 'Correo' },
  { key: 'rol', label: 'Rol' },
  { key: 'sucursalNombre', label: 'Sucursal' },
  { key: 'estadoTexto', label: 'Estado' },
];

const formularioInicial = {
  nombre: '',
  correo: '',
  password: '',
  rol: 'recepcionista',
  sucursal_id: '',
};

function UsersPage() {
  const [usuarios, setUsuarios] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(formularioInicial);

  const [filters, setFilters] = useState({
    rol: 'Todos',
    estado: 'Todos',
    sucursal: 'Todas',
  });

  const cargarDatos = async () => {
    setCargando(true);
    setError(null);
    try {
      const [usuariosResp, sucursalesResp] = await Promise.all([
        api.get('/usuarios'),
        api.get('/sucursales'),
      ]);
      setUsuarios(Array.isArray(usuariosResp.data) ? usuariosResp.data : []);
      setSucursales(Array.isArray(sucursalesResp.data) ? sucursalesResp.data : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al cargar usuarios y sucursales.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const mapaSucursales = useMemo(() => {
    const map = {};
    sucursales.forEach((s) => {
      map[String(s.id)] = s.nombre;
    });
    return map;
  }, [sucursales]);

  const usuariosFormateados = useMemo(
    () =>
      usuarios.map((u) => ({
        ...u,
        idCorto: u.id?.slice(0, 8),
        sucursalNombre: u.sucursal_id ? mapaSucursales[String(u.sucursal_id)] || 'Asignada' : 'Sin sucursal',
        estadoTexto: u.activo ? 'Activo' : 'Inactivo',
      })),
    [usuarios, mapaSucursales]
  );

  const filteredUsers = useMemo(
    () =>
      usuariosFormateados.filter((user) => {
        const matchesRole = filters.rol === 'Todos' || user.rol === filters.rol;
        const matchesStatus = filters.estado === 'Todos' || user.estadoTexto === filters.estado;
        const matchesBranch = filters.sucursal === 'Todas' || user.sucursalNombre === filters.sucursal;
        return matchesRole && matchesStatus && matchesBranch;
      }),
    [usuariosFormateados, filters]
  );

  const stats = useMemo(() => {
    const activos = usuarios.filter((u) => u.activo).length;
    const admins = usuarios.filter((u) => ['admin', 'administrador'].includes(u.rol)).length;
    const quimicos = usuarios.filter((u) => u.rol === 'quimico').length;
    return [
      { label: 'Total usuarios', value: String(usuarios.length), detail: 'Registrados en sistema' },
      { label: 'Cuentas activas', value: String(activos), detail: `${usuarios.length - activos} desactivadas` },
      { label: 'Administradores', value: String(admins), detail: 'Acceso total' },
      { label: 'Químicos', value: String(quimicos), detail: 'Operación clínica' },
    ];
  }, [usuarios]);

  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    try {
      await api.post('/usuarios', {
        nombre: form.nombre,
        correo: form.correo,
        password: form.password,
        rol: form.rol,
        sucursal_id: form.sucursal_id || null,
      });
      setMensaje('Usuario creado correctamente.');
      setForm(formularioInicial);
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear el usuario.');
    }
  };

  return (
    <AppShell title="Gestión de usuarios" subtitle="Módulo administrador">
      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {mensaje && (
        <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {mensaje}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-base font-semibold">Usuarios del sistema</h3>
              <p className="mt-1 text-sm text-slate-500">
                {cargando ? 'Cargando registros...' : `${filteredUsers.length} cuentas mostradas`}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <label className="block rounded border border-slate-200 px-3 py-2">
              <span className="text-xs uppercase text-slate-500">Rol</span>
              <select
                className="mt-1 w-full bg-transparent text-sm font-medium text-slate-800 outline-none"
                value={filters.rol}
                onChange={(e) => setFilters((prev) => ({ ...prev, rol: e.target.value }))}
              >
                <option value="Todos">Todos</option>
                <option value="admin">admin</option>
                <option value="administrador">administrador</option>
                <option value="quimico">quimico</option>
                <option value="recepcionista">recepcionista</option>
              </select>
            </label>

            <label className="block rounded border border-slate-200 px-3 py-2">
              <span className="text-xs uppercase text-slate-500">Estado</span>
              <select
                className="mt-1 w-full bg-transparent text-sm font-medium text-slate-800 outline-none"
                value={filters.estado}
                onChange={(e) => setFilters((prev) => ({ ...prev, estado: e.target.value }))}
              >
                <option value="Todos">Todos</option>
                <option value="Activo">Activo</option>
                <option value="Inactivo">Inactivo</option>
              </select>
            </label>

            <label className="block rounded border border-slate-200 px-3 py-2">
              <span className="text-xs uppercase text-slate-500">Sucursal</span>
              <select
                className="mt-1 w-full bg-transparent text-sm font-medium text-slate-800 outline-none"
                value={filters.sucursal}
                onChange={(e) => setFilters((prev) => ({ ...prev, sucursal: e.target.value }))}
              >
                <option value="Todas">Todas</option>
                {sucursales.map((s) => (
                  <option key={s.id} value={s.nombre}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4">
            <DataTable columns={userColumns} rows={filteredUsers} />
          </div>
        </div>

        <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-base font-semibold">Nuevo usuario</h3>
          <p className="mt-1 text-sm text-slate-500">Alta de personal en el sistema.</p>

          <form className="mt-4 space-y-3" onSubmit={handleCrearUsuario}>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Nombre</span>
              <input
                required
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Nombre completo"
                value={form.nombre}
                onChange={(e) => setForm((prev) => ({ ...prev, nombre: e.target.value }))}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Correo</span>
              <input
                required
                type="email"
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="correo@indq.mx"
                value={form.correo}
                onChange={(e) => setForm((prev) => ({ ...prev, correo: e.target.value }))}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Contraseña</span>
              <input
                required
                minLength={6}
                type="password"
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Mínimo 6 caracteres"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Rol</span>
              <select
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={form.rol}
                onChange={(e) => setForm((prev) => ({ ...prev, rol: e.target.value }))}
              >
                <option value="recepcionista">recepcionista</option>
                <option value="quimico">quimico</option>
                <option value="admin">admin</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Sucursal</span>
              <select
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={form.sucursal_id}
                onChange={(e) => setForm((prev) => ({ ...prev, sucursal_id: e.target.value }))}
              >
                <option value="">Sin sucursal asignada</option>
                {sucursales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Guardar usuario
            </button>
          </form>
        </aside>
      </section>
    </AppShell>
  );
}

export default UsersPage;
