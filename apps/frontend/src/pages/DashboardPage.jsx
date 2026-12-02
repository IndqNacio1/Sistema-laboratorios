import React, { useEffect, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import { moduleSummary } from '../data/dashboardData.js';
import api from '../services/api.js';

const studyColumns = [
  { key: 'folio', label: 'Código / ID' },
  { key: 'paciente', label: 'Paciente' },
  { key: 'servicio', label: 'Estudio' },
  { key: 'estado', label: 'Estatus' },
  { key: 'precio', label: 'Precio' },
];

function DashboardPage() {
  const [stats, setStats] = useState([
    { label: 'Pacientes registrados', value: '—', detail: 'Cargando datos...' },
    { label: 'Estudios totales', value: '—', detail: 'Cargando datos...' },
    { label: 'Ingresos cobrados', value: '—', detail: 'Cargando datos...' },
    { label: 'Insumos bajos', value: '—', detail: 'Cargando datos...' },
  ]);
  const [recentStudies, setRecentStudies] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;

    const cargarDashboard = async () => {
      try {
        const [resumenResp, estudiosResp] = await Promise.allSettled([
          api.get('/reportes/resumen'),
          api.get('/estudios?page=1&limit=5'),
        ]);

        if (!activo) return;

        if (resumenResp.status === 'fulfilled' && resumenResp.value.data?.estadisticas) {
          const est = resumenResp.value.data.estadisticas;
          setStats([
            {
              label: 'Pacientes registrados',
              value: String(est.total_pacientes ?? 0),
              detail: `${est.total_ventas ?? 0} ventas registradas`,
            },
            {
              label: 'Estudios totales',
              value: String(est.total_estudios ?? 0),
              detail: `${est.estudios_pendientes ?? 0} pendientes · ${est.estudios_completados ?? 0} completados`,
            },
            {
              label: 'Ingresos cobrados',
              value: `$${Number(est.ingresos_totales ?? 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`,
              detail: 'Pagos completados',
            },
            {
              label: 'Insumos bajos',
              value: String(est.alertas_inventario?.length ?? 0),
              detail: 'Artículos con stock <= 10',
            },
          ]);
        } else if (resumenResp.reason?.response?.status === 403) {
          setStats([
            { label: 'Pacientes registrados', value: 'N/A', detail: 'Solo vista administrador' },
            { label: 'Estudios activos', value: 'Activo', detail: 'Consulta operativa disponible' },
            { label: 'Ingresos cobrados', value: 'Restringido', detail: 'Requiere rol administrador' },
            { label: 'Insumos bajos', value: 'N/A', detail: 'Solo vista administrador' },
          ]);
        }

        if (estudiosResp.status === 'fulfilled') {
          const lista = estudiosResp.value.data?.data || estudiosResp.value.data?.datos || [];
          setRecentStudies(
            lista.map((item) => ({
              folio: item.codigo || item.id?.slice(0, 8),
              paciente: item.paciente
                ? `${item.paciente.nombre} ${item.paciente.apellidos || ''}`.trim()
                : item.paciente_id?.slice(0, 8) || 'Sin asignar',
              servicio: item.nombre || 'Estudio clínico',
              estado: item.estatus || 'Pendiente',
              precio: `$${Number(item.precio ?? 0).toFixed(2)}`,
            }))
          );
        }
      } catch (err) {
        if (activo) setError('No se pudo conectar con el servidor para cargar el resumen.');
      }
    };

    cargarDashboard();
    return () => {
      activo = false;
    };
  }, []);

  return (
    <AppShell>
      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold">Estudios recientes</h3>
            <span className="text-sm text-emerald-700">Conectado a API</span>
          </div>
          <DataTable columns={studyColumns} rows={recentStudies} />
        </div>

        <div>
          <h3 className="mb-3 text-base font-semibold">Módulos prioritarios</h3>
          <div className="space-y-3">
            {moduleSummary.map((module) => (
              <article key={module.title} className="rounded border border-slate-200 bg-white p-4 shadow-sm">
                <h4 className="font-medium text-slate-900">{module.title}</h4>
                <p className="mt-1 text-sm text-slate-600">{module.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}

export default DashboardPage;
