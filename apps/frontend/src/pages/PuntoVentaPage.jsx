import React, { useEffect, useState } from 'react';
import DataTable from '../components/DataTable.jsx';
import StatCard from '../components/StatCard.jsx';
import AppShell from '../layouts/AppShell.jsx';
import api from '../services/api.js';

const ventaColumns = [
  { key: 'idCorto', label: 'Folio' },
  { key: 'totalTexto', label: 'Total' },
  { key: 'estado_pago', label: 'Estado' },
  { key: 'fechaTexto', label: 'Fecha' },
];

function PuntoVentaPage() {
  const [ventas, setVentas] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [estudios, setEstudios] = useState([]);
  const [ventaForm, setVentaForm] = useState({ paciente_id: '', total: '', estado_pago: 'pagado' });
  const [pagoForm, setPagoForm] = useState({ estudio_id: '', monto: '', metodo_pago: 'Efectivo' });
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);

  const cargarDatos = async () => {
    try {
      const [ventasResp, pacientesResp, estudiosResp] = await Promise.allSettled([
        api.get('/ventas?limit=50'),
        api.get('/pacientes?limit=50'),
        api.get('/estudios?limit=50'),
      ]);

      if (ventasResp.status === 'fulfilled') {
        const lista = ventasResp.value.data?.data ?? [];
        setVentas(
          lista.map((v) => ({
            ...v,
            idCorto: v.id?.slice(0, 8),
            totalTexto: `$${Number(v.total ?? 0).toFixed(2)}`,
            fechaTexto: v.created_at ? new Date(v.created_at).toLocaleDateString('es-MX') : 'Hoy',
          }))
        );
      }
      if (pacientesResp.status === 'fulfilled') setPacientes(pacientesResp.value.data?.data ?? []);
      if (estudiosResp.status === 'fulfilled') setEstudios(estudiosResp.value.data?.data ?? []);
    } catch {
      setError('Error al cargar información de caja.');
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleCrearVenta = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    try {
      await api.post('/ventas', {
        paciente_id: ventaForm.paciente_id ? ventaForm.paciente_id : null,
        total: Number(ventaForm.total),
        estado_pago: ventaForm.estado_pago,
      });
      setMensaje('Venta registrada correctamente.');
      setVentaForm({ paciente_id: '', total: '', estado_pago: 'pagado' });
      await cargarDatos();
    } catch (err) {
      setError(err.response?.data?.error ?? 'Error al registrar la venta.');
    }
  };

  const handleCrearPago = async (e) => {
    e.preventDefault();
    setMensaje(null);
    setError(null);
    try {
      await api.post('/pagos', {
        estudio_id: pagoForm.estudio_id,
        monto: Number(pagoForm.monto),
        metodo_pago: pagoForm.metodo_pago,
      });
      setMensaje('Pago de estudio registrado correctamente.');
      setPagoForm({ estudio_id: '', monto: '', metodo_pago: 'Efectivo' });
    } catch (err) {
      setError(err.response?.data?.error ?? 'Error al registrar el pago.');
    }
  };

  const montoTotal = ventas.reduce((acc, v) => acc + Number(v.total ?? 0), 0);

  return (
    <AppShell title="Punto de venta y cobros" subtitle="Módulo de finanzas">
      {error && <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {mensaje && <div className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{mensaje}</div>}

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Ventas registradas" value={String(ventas.length)} detail="Historial en sucursal" />
        <StatCard label="Monto acumulado" value={`$${montoTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`} detail="Suma de ventas listadas" />
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-base font-semibold">Historial de ventas</h3>
          <DataTable columns={ventaColumns} rows={ventas} />
        </div>

        <div className="space-y-6">
          <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-base font-semibold">Registrar venta</h3>
            <form className="mt-3 space-y-3" onSubmit={handleCrearVenta}>
              <select
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={ventaForm.paciente_id}
                onChange={(e) => setVentaForm((p) => ({ ...p, paciente_id: e.target.value }))}
              >
                <option value="">Público general (sin paciente)</option>
                {pacientes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} {p.apellidos}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Total MXN *"
                value={ventaForm.total}
                onChange={(e) => setVentaForm((p) => ({ ...p, total: e.target.value }))}
              />
              <select
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={ventaForm.estado_pago}
                onChange={(e) => setVentaForm((p) => ({ ...p, estado_pago: e.target.value }))}
              >
                <option value="pagado">pagado</option>
                <option value="pendiente">pendiente</option>
              </select>
              <button type="submit" className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
                Guardar venta
              </button>
            </form>
          </aside>

          <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-base font-semibold">Registrar pago por estudio</h3>
            <form className="mt-3 space-y-3" onSubmit={handleCrearPago}>
              <select
                required
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={pagoForm.estudio_id}
                onChange={(e) => {
                  const est = estudios.find((item) => item.id === e.target.value);
                  setPagoForm((p) => ({
                    ...p,
                    estudio_id: e.target.value,
                    monto: est ? String(est.precio) : p.monto,
                  }));
                }}
              >
                <option value="">Selecciona estudio...</option>
                {estudios.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.codigo} — {e.nombre} (${e.precio})
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                placeholder="Monto MXN *"
                value={pagoForm.monto}
                onChange={(e) => setPagoForm((p) => ({ ...p, monto: e.target.value }))}
              />
              <select
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm outline-none"
                value={pagoForm.metodo_pago}
                onChange={(e) => setPagoForm((p) => ({ ...p, metodo_pago: e.target.value }))}
              >
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Transferencia">Transferencia</option>
              </select>
              <button type="submit" className="w-full rounded bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">
                Procesar cobro
              </button>
            </form>
          </aside>
        </div>
      </section>
    </AppShell>
  );
}

export default PuntoVentaPage;
