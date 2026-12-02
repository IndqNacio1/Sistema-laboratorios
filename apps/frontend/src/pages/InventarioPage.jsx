import React, { useEffect, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import api from '../services/api.js';

const columns = [
  { key: 'nombre_item', label: 'Insumo / Reactivo' },
  { key: 'cantidad', label: 'Existencia' },
  { key: 'unidad_medida', label: 'Unidad' },
  { key: 'fecha_caducidad', label: 'Caducidad' },
  { key: 'alerta', label: 'Estado stock' },
];

const formInicial = { nombre_item: '', cantidad: '', unidad_medida: 'piezas', fecha_caducidad: '' };

function InventarioPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(formInicial);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  const cargarInventario = async () => {
    setError(null);
    try {
      const resp = await api.get('/inventarios?limit=50');
      const lista = resp.data?.data ?? [];
      setItems(
        lista.map((i) => ({
          ...i,
          fecha_caducidad: i.fecha_caducidad ?? 'N/A',
          alerta: Number(i.cantidad) <= 10 ? 'Stock bajo' : 'Óptimo',
        }))
      );
    } catch (err) {
      setError(err.response?.data?.error ?? 'Error al cargar inventario.');
    }
  };

  useEffect(() => {
    cargarInventario();
  }, []);

  const handleCrear = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    try {
      await api.post('/inventarios', {
        nombre_item: form.nombre_item,
        cantidad: Number(form.cantidad),
        unidad_medida: form.unidad_medida,
        fecha_caducidad: form.fecha_caducidad ? form.fecha_caducidad : null,
      });
      setMensaje('Insumo registrado en inventario.');
      setForm(formInicial);
      await cargarInventario();
    } catch (err) {
      setError(err.response?.data?.error ?? 'No se pudo registrar el insumo.');
    }
  };

  const bajos = items.filter((i) => Number(i.cantidad) <= 10).length;

  return (
    <AppShell title="Control de inventario" subtitle="Módulo de almacén">
      {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {mensaje && <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{mensaje}</div>}

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Artículos registrados" value={String(items.length)} detail="Insumos en sucursal" />
        <StatCard label="Alertas de stock bajo" value={String(bajos)} detail="Cantidad menor o igual a 10" />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-base font-semibold">Existencias actuales</h3>
          <DataTable columns={columns} rows={items} />
        </div>

        <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-base font-semibold">Alta de insumo</h3>
          <form className="mt-4 space-y-3" onSubmit={handleCrear}>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Nombre del insumo *</span>
              <input
                required
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Ej. Tubos Vacutainer Lila"
                value={form.nombre_item}
                onChange={(e) => setForm((p) => ({ ...p, nombre_item: e.target.value }))}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Cantidad *</span>
              <input
                required
                type="number"
                min="0"
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={form.cantidad}
                onChange={(e) => setForm((p) => ({ ...p, cantidad: e.target.value }))}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Unidad de medida *</span>
              <input
                required
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="piezas, cajas, ml..."
                value={form.unidad_medida}
                onChange={(e) => setForm((p) => ({ ...p, unidad_medida: e.target.value }))}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase text-slate-500">Fecha de caducidad</span>
              <input
                type="date"
                className="mt-1 w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={form.fecha_caducidad}
                onChange={(e) => setForm((p) => ({ ...p, fecha_caducidad: e.target.value }))}
              />
            </label>
            <button type="submit" className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
              Guardar insumo
            </button>
          </form>
        </aside>
      </section>
    </AppShell>
  );
}

export default InventarioPage;
