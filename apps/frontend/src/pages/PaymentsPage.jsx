import React, { useEffect, useRef, useState } from 'react';
import AppShell from '../layouts/AppShell.jsx';
import DataTable from '../components/DataTable.jsx';
import { useSession } from '../context/SessionContext.jsx';
import { getPayments, getPaymentStudy, paymentChange, registerPayment } from '../services/paymentsService.js';
import { requestJson } from '../services/apiClient.js';

const input = 'mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2';
const methods = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', mixto: 'Mixto' };
const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short' });
const columns = [
  { key: 'estudioId', label: 'Folio', render: (value) => <span className="break-all">{value}</span> },
  { key: 'paciente', label: 'Paciente' },
  { key: 'fecha', label: 'Fecha', render: (value) => dateFormat.format(new Date(value)) },
  { key: 'metodoPago', label: 'Método', render: (value) => methods[value] },
  { key: 'monto', label: 'Importe', render: (value) => currency.format(value) },
  { key: 'estado', label: 'Estado', render: (value) => value === 'pagado' ? 'Pagado' : value },
];
const localDay = (value) => {
  const date = new Date(value);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};

export default function PaymentsPage() {
  const { user } = useSession();
  const [folio, setFolio] = useState(() => new URLSearchParams(window.location.search).get('folio') || '');
  const [accounts, setAccounts] = useState([]), [accountId, setAccountId] = useState(''), [partial, setPartial] = useState(false), [paymentAmount, setPaymentAmount] = useState('');
  const paymentId = useRef(null);
  const [study, setStudy] = useState(null);
  const [method, setMethod] = useState('efectivo');
  const [received, setReceived] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [payments, setPayments] = useState(null);
  const [historyError, setHistoryError] = useState('');
  const [revision, setRevision] = useState(0);
  const [filters, setFilters] = useState({ search: '', method: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const saving = useRef(false);
  const canCharge = ['administrador', 'recepcion'].includes(user.rol);

  useEffect(() => {
    const controller = new AbortController();
    setPayments(null);
    setHistoryError('');
    getPayments(controller.signal).then((items) => {
      if (!controller.signal.aborted) setPayments(items);
    }).catch((failure) => { if (!controller.signal.aborted) setHistoryError(failure.message); });
    return () => controller.abort();
  }, [revision]);

  async function lookup(event) {
    event.preventDefault();
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    setStudy(null);
    try {
      const data = await getPaymentStudy(folio.trim());
      const options = canCharge ? await requestJson('/pagos/cuentas?estudioId=' + data.estudioId) : [];
      setAccounts(options); setAccountId(''); setPartial(false); setPaymentAmount(data.importe); paymentId.current = null;
      setStudy(data);
      setReceived(data.importe);
    } catch (failure) { setError(failure.message); }
    finally { saving.current = false; setBusy(false); }
  }

  async function charge(event) {
    event.preventDefault();
    if (saving.current || study.pago) return;
    saving.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      paymentId.current ||= crypto.randomUUID();
      await registerPayment(study, method, received, { monto: partial ? paymentAmount : study.importe, cuentaId: accountId, esAbono: partial, solicitudId: paymentId.current });
      const updated = await getPaymentStudy(study.estudioId);
      setStudy(updated); setReceived(updated.importe); setPaymentAmount(updated.importe); paymentId.current = null;
      setNotice('Pago registrado correctamente.');
      setRevision((value) => value + 1);
    } catch (failure) { setError(failure.message); }
    finally { saving.current = false; setBusy(false); }
  }

  const rows = (payments || []).filter((payment) => {
    const day = localDay(payment.fecha);
    return [payment.estudioId, payment.paciente].join(' ').toLowerCase().includes(filters.search.toLowerCase().trim())
      && (!filters.method || filters.method === payment.metodoPago)
      && (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to);
  });
  const pages = Math.max(1, Math.ceil(rows.length / 20));
  const currentPage = Math.min(page, pages);
  const chargeAmount = partial ? paymentAmount : study?.importe;
  const change = study ? paymentChange(chargeAmount, method === 'efectivo' ? received : chargeAmount) : null;
  const filter = (name, value) => { setFilters((current) => ({ ...current, [name]: value })); setPage(1); };
  return (
    <AppShell title="Cobros" subtitle="Finanzas">
      <div className="space-y-5">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold">Consultar estudio</h2>
          <form onSubmit={lookup} className="flex flex-wrap items-end gap-3 text-sm">
            <label className="min-w-0 flex-1">Folio del estudio<input required value={folio} onChange={(e) => setFolio(e.target.value)} className={input} /></label>
            <button disabled={busy} className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50">Buscar estudio</button>
          </form>
          {notice && <p role="status" className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
          {study && <>
            <p className="text-sm text-slate-600">Total del estudio: {currency.format(study.costoTotal)} · Pagado: {currency.format(study.pagado)} · Saldo pendiente: {currency.format(study.saldo)}</p>
            <dl className="grid gap-4 border-y py-4 text-sm sm:grid-cols-3">
              <div><dt className="text-slate-500">Paciente</dt><dd className="mt-1 font-medium">{study.paciente}</dd></div>
              <div><dt className="text-slate-500">Servicio</dt><dd className="mt-1">{study.servicio}</dd></div>
              <div><dt className="text-slate-500">Importe</dt><dd className="mt-1 font-semibold">{currency.format(study.importe)}</dd></div>
            </dl>
            {study.pago ? <div className="space-y-2 text-sm"><p className="font-medium text-emerald-800">Este estudio ya está pagado.</p><p>Pago {study.pago.id}</p><p>Método {methods[study.pago.metodoPago]} · Cambio {currency.format(study.pago.cambioDevuelto)}</p></div>
              : study.estado === 'cancelado' ? <p className="text-sm text-amber-800">El estudio está cancelado.</p>
                : Number(study.importe) <= 0 ? <p className="text-sm">Este servicio no requiere cobro.</p>
                : canCharge && <form onSubmit={charge} className="space-y-4">
                  <fieldset disabled={busy} className="grid gap-4 text-sm sm:grid-cols-3">
                    <label>Cuenta receptora<select aria-label="Cuenta receptora" required value={accountId} onChange={(e) => { setAccountId(e.target.value); paymentId.current = null; }} className={input}><option value="">Seleccionar cuenta</option>{accounts.filter((v) => (method === 'efectivo') === (v.tipo === 'efectivo')).map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}</select></label>
                    <label className="flex items-center gap-2"><input type="checkbox" checked={partial} onChange={(e) => { setPartial(e.target.checked); paymentId.current = null; }} />Registrar abono</label>
                    {partial && <label>Importe del abono<input required type="number" min="0.01" max={study.saldo} step="0.01" className={input} value={paymentAmount} onChange={(e) => { setPaymentAmount(e.target.value); paymentId.current = null; }} /></label>}
                    <label>Método de pago<select aria-label="Método de pago" value={method} onChange={(e) => { setMethod(e.target.value); setAccountId(''); paymentId.current = null; }} className={input}>
                      {['efectivo', 'tarjeta', 'transferencia'].map((value) => <option key={value} value={value}>{methods[value]}</option>)}
                    </select></label>
                    {method === 'efectivo' && <label>Monto recibido<input required type="number" min={chargeAmount} max="9999999999.99" step="0.01" value={received} onChange={(e) => { setReceived(e.target.value); paymentId.current = null; }} className={input} /></label>}
                    <div className="py-1"><p className="text-slate-500">Cambio</p><output aria-label="Cambio" className="mt-2 block font-semibold">{change === null ? '—' : currency.format(change)}</output></div>
                  </fieldset>
                  <button disabled={busy || change === null} className="rounded bg-sky-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Registrando...' : 'Registrar pago'}</button>
                </form>}
          </>}
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        </section>
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Historial de pagos</h2><button className="text-sm underline" onClick={() => setRevision((value) => value + 1)}>Actualizar</button></div>
          <div className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
            <label>Buscar pago<input type="search" className={input} value={filters.search} onChange={(e) => filter('search', e.target.value)} /></label>
            <label>Método<select aria-label="Filtrar método" className={input} value={filters.method} onChange={(e) => filter('method', e.target.value)}><option value="">Todos</option>{Object.entries(methods).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
            <label>Desde<input type="date" className={input} max={filters.to || undefined} value={filters.from} onChange={(e) => filter('from', e.target.value)} /></label>
            <label>Hasta<input type="date" className={input} min={filters.from || undefined} value={filters.to} onChange={(e) => filter('to', e.target.value)} /></label>
          </div>
          {historyError ? <p role="alert" className="text-sm text-red-800">{historyError}</p> : !payments ? <p role="status" className="text-sm">Cargando pagos...</p>
            : <><DataTable columns={columns} rows={rows.slice((currentPage - 1) * 20, currentPage * 20)} emptyMessage="No hay pagos con estos filtros." />
              <div className="flex items-center gap-4 text-sm"><span>Página {currentPage} de {pages}</span>
                <button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className="underline disabled:opacity-50">Anterior</button>
                <button disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)} className="underline disabled:opacity-50">Siguiente</button>
              </div></>}
        </section>
      </div>
    </AppShell>
  );
}
