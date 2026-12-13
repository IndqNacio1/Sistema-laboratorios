import React, { useEffect, useState } from 'react';
import AppShell from '../layouts/AppShell.jsx';
import DataTable from '../components/DataTable.jsx';
import OperationForm from '../components/OperationForm.jsx';
import { requestJson } from '../services/apiClient.js';
import { useSession } from '../context/SessionContext.jsx';
const amount = (v) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(v);
const option = (v) => ({ value: v.id, label: v.nombre });
const money = (name, label, min = '0') => ({ name, label, type: 'number', min, max: '9999999999.99', step: '0.01' });
export default function FinancialOperationsPage() {
  const { user } = useSession(), admin = user.rol === 'administrador';
  const [data, setData] = useState(null), [error, setError] = useState(''), [revision, setRevision] = useState(0), [page, setPage] = useState(1);
  const [statementPage, setStatementPage] = useState(1), [cutPage, setCutPage] = useState(1);
  const refresh = () => setRevision((v) => v + 1);
  useEffect(() => {
    const abort = new AbortController(); setError(''); setData(null);
    const get = (path) => requestJson(path, { signal: abort.signal });
    Promise.all([get('/finanzas/pendientes?page=' + page), ...(admin ? [get('/cuentas'), get('/finanzas/estados?page=' + statementPage), get('/finanzas/cortes?page=' + cutPage), get('/sucursales')] : [])])
      .then(([debts, accounts = [], statements = [], cuts = [], branches = []]) => { if (!abort.signal.aborted) setData({ debts, accounts, statements, cuts, branches }); }).catch((e) => { if (!abort.signal.aborted) setError(e.message); });
    return () => abort.abort();
  }, [revision, page, admin, statementPage, cutPage]);
  const post = (path, body) => requestJson(path, { method: 'POST', body });
  const accounts = data?.accounts.map(option) || [];
  return <AppShell title="Operaciones financieras" subtitle="Finanzas"><div className="space-y-5">
    {error ? <p role="alert">{error} <button className="underline" onClick={refresh}>Reintentar</button></p> : !data ? <p role="status">Consultando operaciones...</p> : <>
      <section className="space-y-4 rounded-xl border bg-white p-5"><h2 className="font-semibold">Saldos pendientes de pacientes</h2><DataTable rows={data.debts.items} columns={[{ key: 'paciente', label: 'Paciente' }, { key: 'servicio', label: 'Servicio' }, { key: 'saldo', label: 'Saldo pendiente', render: amount }, { key: 'id', label: 'Cobrar', render: (id) => ['administrador', 'recepcion'].includes(user.rol) ? <a className="underline" href={'/cobros?folio=' + id}>Registrar pago</a> : id }]} /><div className="flex gap-4 text-sm"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page}</span><button disabled={data.debts.items.length < 20} onClick={() => setPage(page + 1)}>Siguiente</button></div></section>
      {admin && <>
        <OperationForm title="Crear cuenta para sucursal" fields={[{ name: 'nombre', label: 'Nombre de cuenta', maxLength: 100 }, { name: 'tipo', label: 'Tipo de cuenta', options: ['efectivo', 'banco', 'interna'].map((v) => ({ value: v, label: v })) }, { name: 'sucursalId', label: 'Sucursal', options: data.branches.map(option) }]} submit={(b) => post('/cuentas', b)} onSaved={refresh} />
        <OperationForm title="Transferir entre cuentas" fields={[{ name: 'cuentaId', label: 'Cuenta de origen', options: accounts }, { name: 'cuentaDestinoId', label: 'Cuenta de destino', options: accounts }, money('monto', 'Importe a transferir', '0.01'), { name: 'concepto', label: 'Concepto' }]} submit={(b) => post('/finanzas/operaciones', { ...b, tipo: 'transferencia' })} onSaved={refresh} />
        <OperationForm title="Ajustar saldo de cuenta" fields={[{ name: 'cuentaId', label: 'Cuenta a ajustar', options: accounts }, money('monto', 'Saldo final deseado'), { name: 'concepto', label: 'Motivo del ajuste' }]} submit={(b) => post('/finanzas/operaciones', { ...b, tipo: 'ajuste' })} onSaved={refresh} />
        <OperationForm title="Guardar estado de cuenta mensual" fields={[{ name: 'cuentaId', label: 'Cuenta del estado mensual', options: accounts }, { name: 'periodo', label: 'Mes terminado', type: 'month' }]} submit={(b) => post('/finanzas/estados', b)} onSaved={refresh} />
        <div className="flex gap-4 text-sm"><button disabled={statementPage <= 1} onClick={() => setStatementPage(statementPage - 1)}>Estados anteriores: página previa</button><span>Página {statementPage}</span><button disabled={data.statements.length < 20} onClick={() => setStatementPage(statementPage + 1)}>Más estados de cuenta</button></div>
        <section className="space-y-3 rounded-xl border bg-white p-5"><h2 className="font-semibold">Estados de cuenta guardados</h2>{data.statements.map((s) => <details key={s.id} className="rounded border p-3"><summary>{s.cuenta} · {s.periodo} · Saldo final {amount(s.saldo_final)}</summary><p className="my-3 text-sm">Inicial {amount(s.saldo_inicial)} · Ingresos {amount(s.ingresos)} · Egresos {amount(s.egresos)}</p><DataTable rows={s.detalle} columns={[{ key: 'fecha', label: 'Fecha', render: (v) => new Date(v).toLocaleString('es-MX') }, { key: 'concepto', label: 'Concepto' }, { key: 'delta', label: 'Movimiento', render: amount }]} /></details>)}{!data.statements.length && <p className="text-sm">No hay cierres mensuales guardados.</p>}</section>
      </>}
      {['administrador', 'recepcion'].includes(user.rol) && <><p className="text-sm text-slate-600">Corte a ciegas: cuenta tu efectivo y vouchers sin consultar los importes esperados. Los resultados finales solo los revisa el administrador.</p><OperationForm title="Registrar corte de caja" fields={[money('fondoInicial', 'Fondo inicial'), money('vouchers', 'Total de vouchers de tarjeta'), { name: 'denominaciones', label: 'Cantidad de billetes y monedas', type: 'counts' }]} submit={(b) => post('/finanzas/cortes', b)} onSaved={refresh} /></>}
      {admin && <section className="space-y-3 rounded-xl border bg-white p-5"><h2 className="font-semibold">Resultados de cortes</h2><DataTable rows={data.cuts} columns={[{ key: 'usuario', label: 'Responsable' }, { key: 'hasta', label: 'Fecha', render: (v) => new Date(v).toLocaleString('es-MX') }, { key: 'efectivo_declarado', label: 'Efectivo contado', render: amount }, { key: 'efectivo_esperado', label: 'Efectivo esperado', render: amount }, { key: 'diferencia_efectivo', label: 'Diferencia de efectivo', render: amount }, { key: 'diferencia_vouchers', label: 'Diferencia de vouchers', render: amount }]} /></section>}
      {admin && <div className="flex gap-4 text-sm"><button disabled={cutPage <= 1} onClick={() => setCutPage(cutPage - 1)}>Cortes: página previa</button><span>Página {cutPage}</span><button disabled={data.cuts.length < 20} onClick={() => setCutPage(cutPage + 1)}>Más cortes</button></div>}
    </>}
  </div></AppShell>;
}
