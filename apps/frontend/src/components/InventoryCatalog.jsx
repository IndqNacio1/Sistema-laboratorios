import React, { useRef, useState } from 'react';
import DataTable from './DataTable.jsx';
import { createInventoryItem } from '../services/inventoryService.js';

const input = 'mt-1 block w-full rounded border border-slate-300 px-3 py-2';
const initial = { articulo: '', unidad_medida: '', stockMinimo: '0' };
const needsStock = (item) => Number(item.cantidad) <= Number(item.stockMinimo);
const columns = [
  { key: 'articulo', label: 'Insumo' },
  { key: 'unidad_medida', label: 'Unidad' },
  { key: 'cantidad', label: 'Existencias' },
  { key: 'stockMinimo', label: 'Stock mínimo' },
  { key: 'reposicion', label: 'Reposición', render: (_, item) => (
    <span className={needsStock(item) ? 'font-medium text-amber-800' : 'text-emerald-800'}>
      {needsStock(item) ? 'Reponer' : 'Disponible'}
    </span>
  ) },
];

export default function InventoryCatalog({ products, canManage, onCreated }) {
  const [form, setForm] = useState(initial);
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const active = products.filter((item) => item.estatus === 'activo');
  const filtered = active.filter((item) => item.articulo.toLowerCase().includes(search.trim().toLowerCase()) && (!onlyLow || needsStock(item)));
  const lowCount = active.filter(needsStock).length;

  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const created = await createInventoryItem({ ...form, cantidad: '0' });
      onCreated(created);
      setForm(initial);
      setOpen(false);
      setNotice('Insumo registrado. Puedes agregar existencias con una entrada.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Catálogo de insumos</h3>
        {canManage && <button type="button" onClick={() => setOpen(!open)} disabled={saving} className="rounded bg-slate-900 px-3 py-2 text-sm text-white">{open ? 'Cerrar formulario' : 'Nuevo insumo'}</button>}
      </div>
      {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
      {open && <form onSubmit={submit} className="space-y-3 border-y border-slate-200 py-4">
        <fieldset disabled={saving} className="grid gap-3 text-sm sm:grid-cols-3">
          <label>Nombre del insumo<input required maxLength={150} className={input} value={form.articulo} onChange={(e) => setForm({ ...form, articulo: e.target.value })} /></label>
          <label>Unidad de medida<input required maxLength={50} className={input} placeholder="Piezas, mL, cajas" value={form.unidad_medida} onChange={(e) => setForm({ ...form, unidad_medida: e.target.value })} /></label>
          <label>Stock mínimo<input required type="number" min="0" step="0.001" max="999999999.999" className={input} value={form.stockMinimo} onChange={(e) => setForm({ ...form, stockMinimo: e.target.value })} /></label>
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button disabled={saving} className="rounded border px-3 py-2 text-sm disabled:opacity-50">{saving ? 'Guardando...' : 'Guardar insumo'}</button>
      </form>}
      <div className="flex flex-wrap items-end gap-4 text-sm">
        <label className="min-w-0 flex-1">Buscar insumo<input type="search" className={input} value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label className="flex items-center gap-2 py-2"><input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />Solo por reponer ({lowCount})</label>
      </div>
      {lowCount > 0 && <p role="status" className="rounded bg-amber-50 p-3 text-sm text-amber-900">Insumos que requieren reposición: {lowCount}.</p>}
      <DataTable columns={columns} rows={filtered} emptyMessage="No hay insumos con estos filtros." />
    </section>
  );
}
