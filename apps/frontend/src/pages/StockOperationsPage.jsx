import React, { useEffect, useState } from 'react';
import AppShell from '../layouts/AppShell.jsx';
import OperationForm from '../components/OperationForm.jsx';
import DataTable from '../components/DataTable.jsx';
import { requestJson } from '../services/apiClient.js';
const statuses = ['activo', 'inactivo'].map((value) => ({ value, label: value }));
export default function StockOperationsPage() {
  const [products, setProducts] = useState([]), [documents, setDocuments] = useState([]), [selected, setSelected] = useState(null), [error, setError] = useState(''), [revision, setRevision] = useState(0), [page, setPage] = useState(1), [busy, setBusy] = useState(false);
  const refresh = () => setRevision((v) => v + 1);
  useEffect(() => {
    const abort = new AbortController(); setError('');
    Promise.all([requestJson('/inventarios', { signal: abort.signal }), requestJson('/inventarios/documentos?page=' + page, { signal: abort.signal })]).then(([p, d]) => { if (!abort.signal.aborted) { setProducts(p); setDocuments(d); } }).catch((e) => { if (!abort.signal.aborted) setError(e.message); });
    return () => abort.abort();
  }, [revision, page]);
  const options = products.filter((p) => p.estatus === 'activo').map((p) => ({ value: p.id, label: p.articulo + ' (' + p.unidad_medida + ')' }));
  const fields = [{ name: 'concepto', label: 'Concepto o referencia' }, { name: 'items', label: 'Insumos del documento', type: 'items', options, allowZero: true }];
  async function cancel(id) {
    if (busy || !window.confirm('¿Cancelar esta compra y revertir sus existencias?')) return;
    setBusy(true); setError('');
    try { await requestJson('/inventarios/documentos/' + id + '/cancelar', { method: 'POST' }); refresh(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <AppShell title="Compras e inventarios" subtitle="Almacén"><div className="space-y-5">
    {error && <p role="alert" className="text-red-800">{error}</p>}
    <section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="font-semibold">Catálogo de insumos</h2><DataTable rows={products} columns={[{ key: 'articulo', label: 'Insumo' }, { key: 'cantidad', label: 'Existencias' }, { key: 'estatus', label: 'Estado' }, { key: 'id', label: 'Datos', render: (_, row) => <button className="underline" onClick={() => setSelected(row)}>Editar insumo</button> }]} /></section>
    {selected && <><OperationForm key={selected.id} title="Guardar datos del insumo" initial={selected} fields={[{ name: 'articulo', label: 'Nombre del insumo', maxLength: 150 }, { name: 'unidad_medida', label: 'Unidad de medida', maxLength: 50 }, { name: 'stockMinimo', label: 'Stock mínimo', type: 'number', min: '0', step: '0.001' }, { name: 'estatus', label: 'Estado del insumo', options: statuses }, { name: 'codigoBarras', label: 'Código de barras', optional: true, maxLength: 100 }, { name: 'clave', label: 'Clave', optional: true, maxLength: 100 }]} submit={(b) => requestJson('/inventarios/' + selected.id, { method: 'PUT', body: b })} onSaved={() => { setSelected(null); refresh(); }} /><button className="text-sm underline" onClick={() => setSelected(null)}>Cerrar edición</button></>}
    <OperationForm title="Registrar compra" fields={fields} submit={(b) => requestJson('/inventarios/documentos', { method: 'POST', body: { ...b, tipo: 'compra' } })} onSaved={refresh} />
    <p className="text-sm text-slate-600">El inventario inicial solo se registra para insumos sin movimientos y con existencia cero. Después no puede modificarse.</p>
    <OperationForm title="Registrar inventario inicial" fields={fields} submit={(b) => requestJson('/inventarios/documentos', { method: 'POST', body: { ...b, tipo: 'inicial' } })} onSaved={refresh} />
    <OperationForm title="Ajustar existencia" fields={[{ name: 'productoId', label: 'Insumo a ajustar', options }, { name: 'existencia', label: 'Existencia física final', type: 'number', min: '0', step: '0.001' }, { name: 'motivo', label: 'Motivo del ajuste' }]} submit={(b) => requestJson('/inventarios/ajustes', { method: 'POST', body: b })} onSaved={refresh} />
    <section className="space-y-3 rounded-xl border bg-white p-5"><h2 className="font-semibold">Documentos registrados</h2>{documents.map((d) => <details key={d.id} className="rounded border p-3"><summary>{d.tipo} · {d.concepto} · {d.estado}</summary><DataTable rows={d.detalles} columns={[{ key: 'nombre', label: 'Insumo' }, { key: 'cantidad', label: 'Cantidad' }, { key: 'anterior', label: 'Anterior' }, { key: 'final', label: 'Final al registrar' }]} />{d.tipo === 'compra' && d.estado === 'aplicado' && <button disabled={busy} onClick={() => cancel(d.id)} className="mt-3 text-sm text-red-800 underline">Cancelar compra</button>}</details>)}<div className="flex gap-4 text-sm"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page}</span><button disabled={documents.length < 20} onClick={() => setPage(page + 1)}>Siguiente</button></div></section>
  </div></AppShell>;
}
