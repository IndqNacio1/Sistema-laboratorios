import React, { useEffect, useRef, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import { userRoles } from '../data/usersData.js';
import { getUsers, getRegistrationOptions, updateUser } from '../services/usersService.js';
import { getCurrentUser } from '../services/authService.js';
import UserEditDialog from '../components/UserEditDialog.jsx';
import { clearSession } from '../services/session.js';

const roleLabel = (role) => userRoles.find((item) => item.value === role)?.label || role;
const columns = [
  { key: 'nombre', label: 'Nombre', render: (value, row) => [value, row.apellidos].filter(Boolean).join(' ') },
  { key: 'correo', label: 'Correo' },
  { key: 'rol', label: 'Rol', render: roleLabel },
  { key: 'sucursalNombre', label: 'Sucursal' },
  { key: 'estatus', label: 'Estado', render: (value) => value === 'activo' ? 'Activo' : 'Inactivo' },
];

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [current, setCurrent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [needsLogin, setNeedsLogin] = useState(false);
  const [revision, setRevision] = useState(0);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [branch, setBranch] = useState('');
  const [editing, setEditing] = useState(null);
  const [editOptions, setEditOptions] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [notice, setNotice] = useState('');
  const [opening, setOpening] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setUsers([]);
    setCurrent(null);
    Promise.all([getUsers({ signal: controller.signal }), getCurrentUser({ signal: controller.signal })])
      .then(([rows, user]) => { if (!controller.signal.aborted) { setUsers(rows); setCurrent(user); setNeedsLogin(false); } })
      .catch((failure) => { if (!controller.signal.aborted) { setError(failure.message); setNeedsLogin(failure.status === 401); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const filtered = users.filter((user) => (!role || user.rol === role) && (!status || user.estatus === status)
    && (!branch || user.sucursalId === branch)
    && [user.nombre, user.apellidos, user.correo].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const branches = [...new Map(users.map((user) => [user.sucursalId, user.sucursalNombre])).entries()];

  async function openEditor(user) {
    if (opening) return;
    setOpening(true);
    setSaveError('');
    setNotice('');
    try {
      setEditOptions(await getRegistrationOptions());
      setEditing(user);
    } catch (failure) {
      setNotice(failure.message);
    } finally {
      setOpening(false);
    }
  }

  async function saveUser(form) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setSaveError('');
    try {
      const saved = await updateUser(form);
      setUsers((items) => items.map((item) => item.id === saved.id ? saved : item));
      setEditing(null);
      setNotice('Usuario actualizado correctamente.');
      if (saved.id === current.id) {
        if (saved.estatus !== 'activo') {
          clearSession();
          window.location.assign('/login?next=%2Fusuarios');
        } else {
          const session = await getCurrentUser();
          setCurrent(session);
          setUsers([]);
          if (!['administrador', 'supervisor'].includes(session.rol)) window.location.assign('/solicitudes-estudios/listado');
          else setRevision((value) => value + 1);
        }
      }
    } catch (failure) {
      setSaveError(failure.message);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  const tableColumns = current?.rol === 'administrador' ? [...columns, {
    key: 'acciones', label: 'Acciones', render: (_, user) => (
      <button type="button" disabled={opening} className="underline disabled:opacity-50" onClick={() => openEditor(user)}>Editar</button>
    ),
  }] : columns;
  const stats = [
    { label: 'Usuarios', value: users.length },
    { label: 'Administradores', value: users.filter((user) => user.rol === 'administrador').length },
    { label: 'Recepcion', value: users.filter((user) => user.rol === 'recepcion').length },
  ];

  return (
    <AppShell title="Gestion de usuarios" subtitle="Modulo administrador" branchName={current?.sucursalNombre || 'Sin sesion'}>
      {notice && <p role="status" className="mb-4 rounded bg-white p-3 text-sm">{notice}</p>}
      <section className="grid gap-4 sm:grid-cols-3">{stats.map((stat) => <StatCard key={stat.label} {...stat} value={loading || error ? '--' : stat.value} />)}</section>
      <section className="mt-6 border-y border-slate-200 bg-white py-4 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold">Usuarios del sistema</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={loading} onClick={() => setRevision((value) => value + 1)} className="rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-50">Actualizar</button>
            {current?.rol === 'administrador' && <a href="/crear-cuenta" className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white">Nuevo usuario</a>}
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="block text-sm">Buscar<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nombre o correo" className="mt-1 w-full rounded border border-slate-300 px-3 py-2" /></label>
          <label className="block text-sm">Rol<select aria-label="Rol" value={role} onChange={(event) => setRole(event.target.value)} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2"><option value="">Todos</option>{userRoles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          <label className="block text-sm">Estado<select aria-label="Filtrar por estado" value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2"><option value="">Todos</option><option value="activo">Activo</option><option value="inactivo">Inactivo</option></select></label>
          <label className="block text-sm">Sucursal<select aria-label="Filtrar por sucursal" value={branch} onChange={(event) => setBranch(event.target.value)} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2"><option value="">Todas</option>{branches.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        </div>
        <div className="mt-4" aria-busy={loading}>
          {loading ? <p role="status" className="py-6 text-sm text-slate-600">Cargando usuarios...</p>
            : needsLogin ? <p className="text-sm"><a href="/login?next=%2Fusuarios" className="underline">Iniciar sesion</a></p>
              : error ? <div role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800"><p>{error}</p><button type="button" className="mt-2 underline" onClick={() => setRevision((value) => value + 1)}>Reintentar</button><a href="/login?next=%2Fusuarios" className="ml-4 underline">Cambiar cuenta</a></div>
                : <DataTable columns={tableColumns} rows={filtered} emptyMessage={users.length ? 'No hay usuarios con los filtros seleccionados.' : 'No hay usuarios registrados.'} />}
        </div>
      </section>
      {editing && <UserEditDialog key={editing.id} user={editing} options={editOptions} saving={saving} error={saveError} onSave={saveUser} onClose={() => setEditing(null)} />}
    </AppShell>
  );
}
