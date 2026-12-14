import React, { useEffect, useRef, useState } from 'react';
import { navigate } from '../services/navigation.js';
import AppShell from '../layouts/AppShell.jsx';
import DataTable from '../components/DataTable.jsx';
import { getCurrentUser } from '../services/authService.js';
import { getInventory, getMovements, saveMovement } from '../services/inventoryService.js';
import { clearSession } from '../services/session.js';
import InventoryCatalog from '../components/InventoryCatalog.jsx';

const filtersInitial = { productoId: '', tipo: '', desde: '', hasta: '' };
const movementInitial = { productoId: '', tipo: 'entrada', cantidad: '', motivo: '' };
const types = { entrada: 'Entrada', salida: 'Salida', ajuste: 'Ajuste' };
const loginUrl = '/login?next=%2Finventario';
const input = 'mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2';
const button = 'rounded border border-slate-300 px-3 py-2 text-sm disabled:opacity-50';
const formatDate = new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short' });
const columns = [
  { key: 'fecha', label: 'Fecha', render: (value) => formatDate.format(new Date(value)) },
  { key: 'insumo', label: 'Insumo' },
  { key: 'tipo', label: 'Tipo', render: (value) => types[value] },
  { key: 'cantidad', label: 'Cantidad', render: (value, row) => value + ' ' + row.unidad },
  { key: 'responsable', label: 'Responsable' },
  { key: 'motivo', label: 'Motivo' },
];

export default function InventoryPage() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [accessError, setAccessError] = useState(null);
  const [filters, setFilters] = useState(filtersInitial);
  const [applied, setApplied] = useState(filtersInitial);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [history, setHistory] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [movement, setMovement] = useState(movementInitial);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const pending = useRef(null);
  const busy = useRef(false);
  const canManage = ['administrador', 'supervisor'].includes(user?.rol);
  const selected = products.find((item) => item.id === movement.productoId);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      let current;
      try {
        current = await getCurrentUser({ signal });
        const items = await getInventory(signal);
        if (signal.aborted) return;
        setUser(current);
        setProducts(items);
      } catch (error) {
        if (signal.aborted) return;
        if (current && error.status !== 401) setUser(current);
        setAccessError(error);
      }
    }
    load();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!canManage || accessError) return;
    const controller = new AbortController();
    const { signal } = controller;
    setHistory(null);
    setHistoryError('');
    getMovements(applied, page, signal)
      .then((data) => { if (!signal.aborted) setHistory(data); })
      .catch((error) => {
        if (signal.aborted) return;
        if (error.status === 401) setAccessError(error);
        else setHistoryError(error.message);
      });
    return () => controller.abort();
  }, [canManage, applied, page, revision, accessError]);

  function updateMovement(event) {
    const { name, value } = event.target;
    pending.current = null;
    setMovement((current) => ({ ...current, [name]: value }));
    setSaveError('');
    setNotice('');
  }

  async function submitMovement(event) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setSaveError('');
    setNotice('');
    try {
      pending.current ??= { ...movement, solicitudId: crypto.randomUUID() };
      const { stock } = await saveMovement(pending.current);
      setProducts((items) => items.map((item) => item.id === movement.productoId ? { ...item, cantidad: stock } : item));
      pending.current = null;
      setMovement({ ...movementInitial, productoId: movement.productoId });
      setNotice('Movimiento registrado. Existencias actuales: ' + stock + ' ' + selected.unidad_medida + '.');
      setPage(1);
      setRevision((value) => value + 1);
    } catch (error) {
      if (error.status === 401) setAccessError(error);
      else setSaveError(error.message);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function submitFilters(event) {
    event.preventDefault();
    setApplied({ ...filters });
    setPage(1);
  }

  return (
    <AppShell title="Inventario" subtitle="Almacén" branchName={accessError?.status === 401 ? 'Sin sesión' : user?.sucursalNombre || '—'}>
      {accessError ? (
        <div role="alert" className="rounded bg-white p-4 text-sm">
          <p>{accessError.status === 403 && user
            ? 'Tu cuenta no tiene acceso a Inventario. Administración y Supervisión pueden registrar movimientos. El personal operativo puede consultar existencias.'
            : accessError.message}</p>
          {accessError.status === 401 ? (
            <a className="mt-2 inline-block underline" href={loginUrl}>Iniciar sesión</a>
          ) : accessError.status === 403 ? (
            <button type="button" className="mt-2 underline" onClick={() => {
              clearSession();
              navigate(loginUrl, { replace: true });
            }}>Cambiar de cuenta</button>
          ) : (
            <button type="button" className="mt-2 underline" onClick={() => window.location.reload()}>Reintentar</button>
          )}
        </div>
      ) : !user ? <p role="status">Cargando inventario...</p> : !canManage ? (
        <InventoryCatalog products={products} canManage={false} />
      ) : (
        <div className="space-y-5">
          <InventoryCatalog products={products} canManage onCreated={(item) => setProducts((items) => [...items, item])} />
          <section className="rounded border border-slate-200 bg-white p-4">
            <h3 className="font-semibold">Registrar movimiento</h3>
            <form onSubmit={submitMovement} className="mt-4 space-y-3">
              <fieldset disabled={saving} className="grid gap-3 text-sm sm:grid-cols-2">
                <label>Insumo<select aria-label="Insumo del movimiento" className={input} required name="productoId" value={movement.productoId} onChange={updateMovement}>
                  <option value="">Seleccionar insumo</option>
                  {products.filter((item) => item.estatus === 'activo').map((item) => <option key={item.id} value={item.id}>{item.articulo}</option>)}
                </select></label>
                <label>Tipo<select aria-label="Tipo de movimiento" className={input} name="tipo" value={movement.tipo} onChange={updateMovement}>
                  <option value="entrada">Entrada</option><option value="salida">Salida</option>
                </select></label>
                <label>Cantidad<input className={input} required name="cantidad" type="number" min="0.001" max="999999999.999" step="0.001" value={movement.cantidad} onChange={updateMovement} /></label>
                <label>Motivo<input className={input} required name="motivo" maxLength={500} value={movement.motivo} onChange={updateMovement} /></label>
              </fieldset>
              {selected && <p className="text-sm text-slate-600">Existencias disponibles: {selected.cantidad} {selected.unidad_medida}</p>}
              {saveError && <p role="alert" className="text-sm text-red-800">{saveError}</p>}
              {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
              <button type="submit" disabled={saving || !products.some((item) => item.estatus === 'activo')} className="rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50">
                {saving ? 'Guardando...' : 'Registrar movimiento'}
              </button>
            </form>
          </section>
          <section className="space-y-4 rounded border border-slate-200 bg-white p-4">
            <h3 className="font-semibold">Historial de movimientos</h3>
            <form onSubmit={submitFilters} className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
              <label>Insumo<select aria-label="Filtrar por insumo" className={input} value={filters.productoId} onChange={(e) => setFilters({ ...filters, productoId: e.target.value })}>
                <option value="">Todos los insumos</option>
                {products.map((item) => <option key={item.id} value={item.id}>{item.articulo}</option>)}
              </select></label>
              <label>Tipo<select aria-label="Filtrar por tipo" className={input} value={filters.tipo} onChange={(e) => setFilters({ ...filters, tipo: e.target.value })}>
                <option value="">Todos los tipos</option>
                {Object.entries(types).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>
              <label>Desde<input className={input} type="date" max={filters.hasta || undefined} value={filters.desde} onChange={(e) => setFilters({ ...filters, desde: e.target.value })} /></label>
              <label>Hasta<input className={input} type="date" min={filters.desde || undefined} value={filters.hasta} onChange={(e) => setFilters({ ...filters, hasta: e.target.value })} /></label>
              <div className="flex flex-wrap gap-2 sm:col-span-2">
                <button type="submit" className={button}>Aplicar filtros</button>
                <button type="button" className={button} onClick={() => { setFilters(filtersInitial); setApplied({ ...filtersInitial }); setPage(1); }}>Limpiar filtros</button>
              </div>
            </form>
            {historyError ? <div role="alert" className="text-sm"><p>{historyError}</p><button type="button" className={button} onClick={() => setRevision((value) => value + 1)}>Reintentar</button></div>
              : !history ? <p role="status" className="text-sm">Cargando movimientos...</p>
                : <>
                  <DataTable columns={columns} rows={history.items} emptyMessage="No hay movimientos con estos filtros." />
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span>Página {page}</span>
                    <button type="button" className={button} disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button>
                    <button type="button" className={button} disabled={!history.hasMore} onClick={() => setPage(page + 1)}>Siguiente</button>
                  </div>
                </>}
          </section>
        </div>
      )}
    </AppShell>
  );
}
