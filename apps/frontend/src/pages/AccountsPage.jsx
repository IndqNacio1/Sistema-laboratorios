import React, { useEffect, useRef, useState } from 'react';
import AppShell from '../layouts/AppShell.jsx';
import DataTable from '../components/DataTable.jsx';
import { requestJson } from '../services/apiClient.js';

const input = 'mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2';
const button = 'rounded bg-sky-700 px-4 py-2 text-sm text-white disabled:opacity-50';
const money = (value) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
const columns = [{ key: 'fecha', label: 'Fecha', render: (v) => new Date(v).toLocaleString('es-MX') }, { key: 'cuenta', label: 'Cuenta' }, { key: 'tipo', label: 'Tipo' }, { key: 'concepto', label: 'Concepto' }, { key: 'monto', label: 'Importe', render: money }, { key: 'montoInicial', label: 'Saldo anterior', render: money }, { key: 'montoFinal', label: 'Saldo final', render: money }, { key: 'usuarioId', label: 'Usuario responsable' }];

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [history, setHistory] = useState(null);
  const [filters, setFilters] = useState({ cuentaId: '', desde: '', hasta: '' });
  const [query, setQuery] = useState({ page: 1 });
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [account, setAccount] = useState({ nombre: '', tipo: 'efectivo' });
  const [draft, setDraft] = useState({ cuentaId: '', tipo: 'ingreso', monto: '', concepto: '' });
  const busy = useRef(false), movementId = useRef(null);
  useEffect(() => {
    const abort = new AbortController();
    setHistory(null); setError('');
    Promise.all([requestJson('/cuentas', { signal: abort.signal }), requestJson('/cuentas/movimientos?' + new URLSearchParams(query), { signal: abort.signal })])
      .then(([items, result]) => { if (!abort.signal.aborted) { setAccounts(items); setHistory(result); } })
      .catch((failure) => { if (!abort.signal.aborted) setError(failure.message); });
    return () => abort.abort();
  }, [query, revision]);
  async function save(event, kind) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true; setSaving(true); setFormError(''); setNotice('');
    try {
      if (kind === 'account') {
        await requestJson('/cuentas', { method: 'POST', body: account });
        setAccount({ nombre: '', tipo: 'efectivo' });
        setNotice('Cuenta creada con saldo inicial de cero.');
      } else {
        movementId.current ||= crypto.randomUUID();
        await requestJson('/cuentas/movimientos', { method: 'POST', body: { ...draft, movimientoId: movementId.current } });
        movementId.current = null;
        setDraft((value) => ({ ...value, monto: '', concepto: '' }));
        setNotice('Movimiento registrado. El saldo fue actualizado.');
      }
      setRevision((value) => value + 1);
    } catch (failure) { setFormError(failure.message); }
    finally { busy.current = false; setSaving(false); }
  }
  function change(key, value) { movementId.current = null; setDraft((current) => ({ ...current, [key]: value })); setFormError(''); }
  return <AppShell title="Cuentas financieras" subtitle="Finanzas"><div className="space-y-5">
    <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Saldos de cuentas</h2>
      {error ? <p role="alert" className="mt-3 text-red-800">{error} <button className="underline" onClick={() => setRevision((v) => v + 1)}>Reintentar</button></p> : !history ? <p role="status" className="mt-3">Consultando cuentas...</p> : <div className="mt-4 grid gap-4 sm:grid-cols-3">{accounts.map((v) => <div key={v.id} className="rounded-lg border p-4"><p className="font-medium">{v.nombre}</p><p className="mt-1 text-xs text-slate-500">{v.tipo} · {v.estatus}</p><p className="mt-2 text-xl font-semibold">{money(v.saldo)}</p></div>)}{!accounts.length && <p>No hay cuentas registradas.</p>}</div>}
    </section>
    <section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="font-semibold">Registrar operaciones</h2>
      <p className="text-sm text-slate-600">Las cuentas comienzan en cero. Registra cada ingreso o egreso con su concepto. Los cobros de estudios se consultan por separado.</p>
      {notice && <p role="status" className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
      {formError && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{formError}</p>}
      <details><summary className="cursor-pointer text-sm font-medium">Nueva cuenta</summary><form onSubmit={(e) => save(e, 'account')} className="mt-4"><fieldset disabled={saving} className="grid items-end gap-3 text-sm sm:grid-cols-3"><label>Nombre de la cuenta<input required maxLength={100} className={input} value={account.nombre} onChange={(e) => setAccount({ ...account, nombre: e.target.value })} /></label><label>Tipo de cuenta<select className={input} value={account.tipo} onChange={(e) => setAccount({ ...account, tipo: e.target.value })}><option value="efectivo">Efectivo</option><option value="banco">Banco</option><option value="interna">Interna</option></select></label><button className={button}>Crear cuenta financiera</button></fieldset></form></details>
      <form onSubmit={(e) => save(e, 'movement')}><fieldset disabled={saving || !history} className="grid gap-4 text-sm sm:grid-cols-2"><label>Cuenta del movimiento<select aria-label="Cuenta del movimiento" required className={input} value={draft.cuentaId} onChange={(e) => change('cuentaId', e.target.value)}><option value="">Seleccionar</option>{accounts.filter((v) => v.estatus === 'activo').map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}</select></label><label>Tipo de movimiento<select className={input} value={draft.tipo} onChange={(e) => change('tipo', e.target.value)}><option value="ingreso">Ingreso</option><option value="egreso">Egreso</option></select></label><label>Importe<input required type="number" min="0.01" max="9999999999.99" step="0.01" className={input} value={draft.monto} onChange={(e) => change('monto', e.target.value)} /></label><label>Concepto<input required maxLength={500} className={input} value={draft.concepto} onChange={(e) => change('concepto', e.target.value)} /></label><button className={button}>{saving ? 'Guardando...' : 'Registrar movimiento'}</button></fieldset></form>
    </section>
    <section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="font-semibold">Historial de movimientos</h2><form className="grid items-end gap-3 text-sm sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); setQuery({ ...filters, page: 1 }); setRevision((v) => v + 1); }}><label>Filtrar cuenta<select className={input} value={filters.cuentaId} onChange={(e) => setFilters({ ...filters, cuentaId: e.target.value })}><option value="">Todas</option>{accounts.map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}</select></label>{['desde', 'hasta'].map((key) => <label key={key}>{key === 'desde' ? 'Desde' : 'Hasta'}<input type="date" className={input} value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} /></label>)}<button className={button}>Filtrar movimientos</button></form>
      {history && <><DataTable columns={columns} rows={history.items} emptyMessage="No hay movimientos con estos filtros." /><div className="flex gap-4 text-sm"><span>{history.total} movimientos · Página {history.page}</span><button disabled={history.page <= 1} className="underline disabled:opacity-50" onClick={() => setQuery({ ...query, page: history.page - 1 })}>Anterior</button><button disabled={history.page * history.limit >= history.total} className="underline disabled:opacity-50" onClick={() => setQuery({ ...query, page: history.page + 1 })}>Siguiente</button></div></>}
    </section>
  </div></AppShell>;
}
