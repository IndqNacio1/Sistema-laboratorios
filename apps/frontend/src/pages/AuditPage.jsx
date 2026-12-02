import React, { useEffect, useState } from 'react';
import AppShell from '../layouts/AppShell.jsx';
import DataTable from '../components/DataTable.jsx';
import { requestJson } from '../services/apiClient.js';
import { downloadCsv } from '../services/exportService.js';

const input = 'mt-1 block w-full rounded border border-slate-300 px-3 py-2';
const fields = [['desde', 'Desde', 'date'], ['hasta', 'Hasta', 'date'], ['modulo', 'Módulo', 'text'], ['usuario', 'ID del usuario', 'text']];
export default function AuditPage() {
  const [filters, setFilters] = useState({ desde: '', hasta: '', modulo: '', usuario: '' });
  const [query, setQuery] = useState({ page: 1 });
  const [data, setData] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setData(null); setError(''); setDetail(null);
    requestJson('/reportes/bitacora?' + new URLSearchParams(query), { signal: abort.signal })
      .then((result) => { if (!abort.signal.aborted) setData(result); })
      .catch((failure) => { if (!abort.signal.aborted) setError(failure.message); });
    return () => abort.abort();
  }, [query, revision]);
  const columns = [{ key: 'fecha', label: 'Fecha', render: (v) => new Date(v).toLocaleString('es-MX') }, { key: 'usuario', label: 'Usuario' }, { key: 'modulo', label: 'Módulo' }, { key: 'accion', label: 'Acción' }, { key: '_id', label: 'Detalle', render: (_, row) => <button className="underline" onClick={() => setDetail(row)}>Ver movimiento</button> }];
  return <AppShell title="Bitácora" subtitle="Administración"><section className="space-y-5 rounded-xl border bg-white p-5">
    <form className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-5" onSubmit={(e) => { e.preventDefault(); setQuery({ ...filters, page: 1 }); setRevision((v) => v + 1); }}>
      {fields.map(([key, label, type]) => <label key={key}>{label}<input type={type} maxLength={100} className={input} value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} /></label>)}
      <button className="self-end rounded bg-sky-700 px-4 py-2 text-white">Consultar</button>
    </form>
    <p className="text-xs text-slate-500">Las fechas de la bitácora se filtran en UTC. Los usuarios se identifican por su UUID; el módulo se busca por nombre exacto.</p>
    {error ? <div role="alert" className="text-sm text-red-800"><p>{error}</p><button className="mt-2 underline" onClick={() => setRevision((v) => v + 1)}>Reintentar</button></div> : !data ? <p role="status">Consultando bitácora...</p> : <>
      <DataTable rows={data.items} columns={columns} emptyMessage="No hay movimientos con estos filtros." />
      <div className="flex flex-wrap gap-4 text-sm"><span>{data.total} registros · Página {data.page}</span><button disabled={data.page <= 1} className="underline disabled:opacity-50" onClick={() => setQuery({ ...query, page: data.page - 1 })}>Anterior</button><button disabled={data.page * data.limit >= data.total} className="underline disabled:opacity-50" onClick={() => setQuery({ ...query, page: data.page + 1 })}>Siguiente</button>
        <button disabled={!data.items.length} className="underline disabled:opacity-50" onClick={() => downloadCsv('bitacora-pagina-' + data.page + '.csv', ['Fecha UTC', 'Usuario', 'Módulo', 'Acción', 'Detalle'], data.items.map((v) => [new Date(v.fecha).toISOString(), v.usuario, v.modulo, v.accion, JSON.stringify(v.detalles)]))}>Exportar página CSV</button></div>
    </>}
    {detail && <section aria-label="Detalle del movimiento" className="space-y-2 rounded border border-sky-200 bg-sky-50 p-4 text-sm"><h2 className="font-semibold">Detalle del movimiento</h2><p>Usuario: {detail.usuario}</p><p>{detail.modulo} · {detail.accion} · {new Date(detail.fecha).toLocaleString('es-MX')}</p><pre className="overflow-auto whitespace-pre-wrap">{JSON.stringify(detail.detalles, null, 2)}</pre><button className="underline" onClick={() => setDetail(null)}>Cerrar detalle</button></section>}
  </section></AppShell>;
}
