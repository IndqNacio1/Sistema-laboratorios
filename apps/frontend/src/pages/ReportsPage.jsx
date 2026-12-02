import React, { useEffect, useState } from 'react';
import AppShell from '../layouts/AppShell.jsx';
import { requestJson } from '../services/apiClient.js';
import { downloadCsv } from '../services/exportService.js';

const input = 'mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2';
const labels = { total_estudios_realizados: 'Estudios registrados', estudios_pendientes: 'Resultados pendientes', estudios_completados: 'Estudios completados', pagos_recibidos: 'Pagos recibidos', ingresos_totales_mxn: 'Ingresos por cobros' };
export default function ReportsPage() {
  const [branches, setBranches] = useState([]);
  const [filters, setFilters] = useState({ desde: '', hasta: '', sucursalId: '' });
  const [query, setQuery] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setData(null); setError('');
    Promise.all([requestJson('/reportes/resumen?' + query, { signal: abort.signal }), requestJson('/reportes/filtros', { signal: abort.signal })])
      .then(([report, options]) => { if (!abort.signal.aborted) { setData(report); setBranches(options.sucursales); } })
      .catch((failure) => { if (!abort.signal.aborted) setError(failure.message); });
    return () => abort.abort();
  }, [query, revision]);
  const rows = data ? Object.entries(labels).map(([key, label]) => [label, data.estadisticas[key]]) : [];
  return <AppShell title="Reportes" subtitle="Administración">
    <style>{'@media print { aside, header, nav, form, .report-actions { display:none!important } main { max-width:none!important } .lg\\:pl-64 { padding-left:0!important } }'}</style>
    <section className="space-y-5 rounded-xl border bg-white p-5">
      <form className="grid items-end gap-4 text-sm sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); setQuery(new URLSearchParams(filters).toString()); setRevision((v) => v + 1); }}>
        <label>Desde<input type="date" className={input} max={filters.hasta || undefined} value={filters.desde} onChange={(e) => setFilters({ ...filters, desde: e.target.value })} /></label>
        <label>Hasta<input type="date" className={input} min={filters.desde || undefined} value={filters.hasta} onChange={(e) => setFilters({ ...filters, hasta: e.target.value })} /></label>
        <label>Sucursal<select aria-label="Sucursal" className={input} value={filters.sucursalId} onChange={(e) => setFilters({ ...filters, sucursalId: e.target.value })}><option value="">Todas las autorizadas</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select></label>
        <button className="rounded bg-sky-700 px-4 py-2 text-white">Consultar</button>
      </form>
      {error ? <p role="alert" className="text-red-800">{error}</p> : !data ? <p role="status">Consultando reportes...</p> : <>
        <p className="text-sm text-slate-600">Periodo: {data.filtros.desde || 'Inicio'} al {data.filtros.hasta || 'Actualidad'} · Sucursal: {branches.find((b) => b.id === data.filtros.sucursalId)?.nombre || 'Todas las autorizadas'}</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{rows.map(([label, value]) => <div key={label} className="rounded-lg border border-slate-200 p-4"><p className="text-sm text-slate-600">{label}</p><p className="mt-2 text-2xl font-semibold">{label === labels.ingresos_totales_mxn ? new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value) : value}</p></div>)}</div>
        <p className="text-xs text-slate-500">Generado: {new Date(data.fecha_generacion).toLocaleString('es-MX')}. Estudios según fecha de solicitud; ingresos según fecha de pago.</p>
        <div className="report-actions flex gap-4 text-sm"><button className="underline" onClick={() => window.print()}>Imprimir</button><button className="underline" onClick={() => downloadCsv('resumen-laboratorio.csv', ['Indicador', 'Valor', 'Desde', 'Hasta', 'Sucursal'], rows.map((row) => [...row, data.filtros.desde, data.filtros.hasta, data.filtros.sucursalId || 'Todas las autorizadas']))}>Exportar CSV</button></div>
      </>}
    </section>
  </AppShell>;
}
