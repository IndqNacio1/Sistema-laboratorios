import React, { useEffect, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import api from '../services/api.js';

const columns = [
  { key: 'codigo', label: 'Código' },
  { key: 'nombre', label: 'Estudio' },
  { key: 'precioTexto', label: 'Precio' },
  { key: 'estatus', label: 'Estatus' },
  { key: 'pdfTexto', label: 'Resultado PDF' },
];

const formInicial = { codigo: '', nombre: '', descripcion: '', precio: '' };

function EstudiosPage() {
  const [estudios, setEstudios] = useState([]);
  const [form, setForm] = useState(formInicial);
  const [estudioSeleccionado, setEstudioSeleccionado] = useState('');
  const [archivoPdf, setArchivoPdf] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  const cargarEstudios = async () => {
    setError(null);
    try {
      const resp = await api.get('/estudios?limit=50');
      const lista = resp.data?.data ?? [];
      setEstudios(
        lista.map((e) => ({
          ...e,
          precioTexto: `$${Number(e.precio ?? 0).toFixed(2)}`,
          pdfTexto: e.ruta_pdf ? 'Cargado' : 'Pendiente',
        }))
      );
    } catch (err) {
      setError(err.response?.data?.error ?? 'Error al cargar estudios clínicos.');
    }
  };

  useEffect(() => {
    cargarEstudios();
  }, []);

  const handleCrearEstudio = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    try {
      await api.post('/estudios', {
        codigo: form.codigo ? form.codigo : undefined,
        nombre: form.nombre,
        descripcion: form.descripcion ? form.descripcion : null,
        precio: Number(form.precio),
      });
      setMensaje('Estudio registrado correctamente.');
      setForm(formInicial);
      await cargarEstudios();
    } catch (err) {
      setError(err.response?.data?.error ?? 'No se pudo crear el estudio.');
    }
  };

  const handleSubirPdf = async (e) => {
    e.preventDefault();
    if (!estudioSeleccionado || !archivoPdf) {
      setError('Selecciona un estudio y un archivo PDF.');
      return;
    }
    setMensaje(null);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('documento', archivoPdf);
      await api.post(`/estudios/${estudioSeleccionado}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMensaje('Resultado PDF subido y estudio marcado como Completado.');
      setArchivoPdf(null);
      setEstudioSeleccionado('');
      await cargarEstudios();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Error al subir el resultado PDF.');
    }
  };

  const pendientes = estudios.filter((e) => e.estatus === 'Pendiente').length;
  const completados = estudios.filter((e) => e.estatus === 'Completado').length;

  return (
    <AppShell title="Estudios clínicos y resultados" subtitle="Módulo de laboratorio">
      {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {mensaje && <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{mensaje}</div>}

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total estudios" value={String(estudios.length)} detail="Catálogo y órdenes" />
        <StatCard label="Pendientes" value={String(pendientes)} detail="En espera de resultado" />
        <StatCard label="Completados" value={String(completados)} detail="Con PDF vinculado" />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-base font-semibold">Listado de estudios</h3>
          <DataTable columns={columns} rows={estudios} />
        </div>

        <div className="space-y-6">
          <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-base font-semibold">Nuevo estudio</h3>
            <form className="mt-3 space-y-3" onSubmit={handleCrearEstudio}>
              <input
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Código (opcional, ej. BH-01)"
                value={form.codigo}
                onChange={(e) => setForm((p) => ({ ...p, codigo: e.target.value }))}
              />
              <input
                required
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Nombre del estudio *"
                value={form.nombre}
                onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
              />
              <input
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Descripción (opcional)"
                value={form.descripcion}
                onChange={(e) => setForm((p) => ({ ...p, descripcion: e.target.value }))}
              />
              <input
                required
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Precio MXN *"
                value={form.precio}
                onChange={(e) => setForm((p) => ({ ...p, precio: e.target.value }))}
              />
              <button type="submit" className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
                Guardar estudio
              </button>
            </form>
          </aside>

          <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-base font-semibold">Subir resultado PDF</h3>
            <form className="mt-3 space-y-3" onSubmit={handleSubirPdf}>
              <select
                required
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={estudioSeleccionado}
                onChange={(e) => setEstudioSeleccionado(e.target.value)}
              >
                <option value="">Selecciona un estudio...</option>
                {estudios.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.codigo} — {e.nombre}
                  </option>
                ))}
              </select>
              <input
                required
                type="file"
                accept="application/pdf"
                className="w-full text-sm text-slate-600"
                onChange={(e) => setArchivoPdf(e.target.files?.[0] ?? null)}
              />
              <button type="submit" className="w-full rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
                Adjuntar PDF
              </button>
            </form>
          </aside>
        </div>
      </section>
    </AppShell>
  );
}

export default EstudiosPage;
