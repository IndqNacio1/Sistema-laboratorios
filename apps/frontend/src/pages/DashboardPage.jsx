import React, { useEffect, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import { getStudyRequests } from '../services/studyRequestService.js';

const states = { pendiente: 'Pendiente', en_proceso: 'En proceso', completado: 'Completado', cancelado: 'Cancelado' };
const columns = [
  { key: 'id', label: 'Folio', render: (id) => <span className="whitespace-nowrap">{id}</span> },
  { key: 'paciente', label: 'Paciente' },
  { key: 'servicio', label: 'Servicio' },
  { key: 'estado', label: 'Estado', render: (state) => states[state] || state },
];

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setSummary(null);
    setError(null);
    Promise.all([
      getStudyRequests({ signal }),
      getStudyRequests({ estado: 'pendiente', signal }),
      getStudyRequests({ estado: 'en_proceso', signal }),
    ]).then(([all, pending, processing]) => {
      if (!signal.aborted) setSummary({ all, pending: pending.total, processing: processing.total });
    }).catch((failure) => {
      if (!signal.aborted) setError(failure);
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [revision]);

  const user = summary?.all.usuario;
  return (
    <AppShell title="Resumen operativo" branchName={user?.sucursalNombre || '—'}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Solicitudes de estudios</h3>
        <button type="button" disabled={loading} onClick={() => setRevision((value) => value + 1)} className="rounded border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50">Actualizar</button>
      </div>
      {loading ? <p role="status">Cargando resumen...</p> : error ? (
        <div role="alert" className="rounded bg-white p-4 text-sm">
          <p>{error.message}</p>
          {error.status === 401 ? <a href="/login?next=%2Fdashboard" className="mt-2 inline-block underline">Iniciar sesión</a>
            : <button type="button" onClick={() => setRevision((value) => value + 1)} className="mt-2 underline">Reintentar</button>}
        </div>
      ) : summary && <>
        <section className="grid gap-4 sm:grid-cols-3">
          <a href="/solicitudes-estudios/listado" className="rounded focus:outline-none focus:ring-2 focus:ring-slate-500"><StatCard label="Total de solicitudes" value={summary.all.total} detail={user.rol === 'administrador' ? 'Todas las sucursales' : user.sucursalNombre} /></a>
          <a href="/solicitudes-estudios/listado?estado=pendiente" className="rounded focus:outline-none focus:ring-2 focus:ring-slate-500"><StatCard label="Pendientes" value={summary.pending} detail="Ver solicitudes pendientes" /></a>
          <a href="/solicitudes-estudios/listado?estado=en_proceso" className="rounded focus:outline-none focus:ring-2 focus:ring-slate-500"><StatCard label="En proceso" value={summary.processing} detail="Ver estudios en proceso" /></a>
        </section>
        <section className="mt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">Solicitudes recientes</h3>
            <a href="/solicitudes-estudios/listado" className="text-sm underline">Ver todas</a>
          </div>
          <DataTable columns={columns} rows={summary.all.items.slice(0, 5)} emptyMessage="Aún no hay solicitudes registradas." />
        </section>
      </>}
    </AppShell>
  );
}
