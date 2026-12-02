import React, { useEffect, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import api from '../services/api.js';

const columns = [
  { key: 'idCorto', label: 'ID' },
  { key: 'nombreCompleto', label: 'Paciente' },
  { key: 'fecha_nacimiento', label: 'Fecha nacimiento' },
  { key: 'telefono', label: 'Teléfono' },
];

const formInicial = { nombre: '', apellidos: '', fecha_nacimiento: '', telefono: '' };

function PacientesPage() {
  const [pacientes, setPacientes] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(formInicial);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  const cargarPacientes = async (termino = '') => {
    setCargando(true);
    setError(null);
    try {
      const query = termino.trim() ? `?search=${encodeURIComponent(termino.trim())}&limit=50` : '?limit=50';
      const resp = await api.get(`/pacientes${query}`);
      const lista = resp.data?.data ?? [];
      setPacientes(
        lista.map((p) => ({
          ...p,
          idCorto: p.id?.slice(0, 8),
          nombreCompleto: `${p.nombre} ${p.apellidos}`.trim(),
          fecha_nacimiento: p.fecha_nacimiento ?? 'No registrada',
          telefono: p.telefono ?? 'Sin teléfono',
        }))
      );
      setTotalItems(resp.data?.meta?.totalItems ?? lista.length);
    } catch (err) {
      setError(err.response?.data?.error ?? 'Error al cargar pacientes.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPacientes();
  }, []);

  const handleBuscar = (e) => {
    e.preventDefault();
    cargarPacientes(search);
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    try {
      await api.post('/pacientes', {
        nombre: form.nombre,
        apellidos: form.apellidos,
        fecha_nacimiento: form.fecha_nacimiento ? form.fecha_nacimiento : null,
        telefono: form.telefono ? form.telefono : null,
      });
      setMensaje('Paciente registrado correctamente.');
      setForm(formInicial);
      await cargarPacientes(search);
    } catch (err) {
      setError(err.response?.data?.error ?? 'No se pudo registrar el paciente.');
    }
  };

  return (
    <AppShell title="Gestión de pacientes" subtitle="Módulo de recepción">
      {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {mensaje && <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{mensaje}</div>}

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Pacientes en sucursal" value={String(totalItems)} detail="Filtrados automáticamente por sucursal" />
        <StatCard label="Mostrados en tabla" value={String(pacientes.length)} detail={cargando ? 'Actualizando...' : 'Registros sincronizados'} />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-semibold">Padrón de pacientes</h3>
            <form onSubmit={handleBuscar} className="flex gap-2">
              <input
                className="rounded border border-slate-200 px-3 py-1.5 text-sm outline-none"
                placeholder="Buscar nombre o teléfono..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="submit" className="rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white">
                Buscar
              </button>
            </form>
          </div>
          <div className="mt-4">
            <DataTable columns={columns} rows={pacientes} />
          </div>
        </div>

        <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-base font-semibold">Nuevo paciente</h3>
          <p className="mt-1 text-sm text-slate-500">Se asigna automáticamente a tu sucursal.</p>
          <form className="mt-4 space-y-3" onSubmit={handleCrear}>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Nombre *</span>
              <input
                required
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={form.nombre}
                onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Apellidos *</span>
              <input
                required
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={form.apellidos}
                onChange={(e) => setForm((p) => ({ ...p, apellidos: e.target.value }))}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Fecha de nacimiento</span>
              <input
                type="date"
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={form.fecha_nacimiento}
                onChange={(e) => setForm((p) => ({ ...p, fecha_nacimiento: e.target.value }))}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Teléfono</span>
              <input
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="6680000000"
                value={form.telefono}
                onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
              />
            </label>
            <button type="submit" className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Registrar paciente
            </button>
          </form>
        </aside>
      </section>
    </AppShell>
  );
}

export default PacientesPage;
