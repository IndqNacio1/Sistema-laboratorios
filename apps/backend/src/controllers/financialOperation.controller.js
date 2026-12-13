import { AppDataSource as db } from '../config/db.js';
import { identifier, text, units, decimal, bounded, fail } from '../utils/operation.js';
import { pageNumber } from '../utils/queryFilters.js';

export async function financialOperation(req, res, next) {
  try {
    const b = req.body || {}, id = identifier(b.solicitudId), from = identifier(b.cuentaId), concept = text(b.concepto);
    if (!['ajuste', 'transferencia'].includes(b.tipo)) throw fail(400, 'Selecciona ajuste o transferencia.');
    const destination = b.tipo === 'transferencia' ? identifier(b.cuentaDestinoId) : null, value = units(b.monto);
    if (destination === from || (destination && value <= 0n)) throw fail(400, 'Revisa las cuentas e importe.');
    const result = await db.transaction(async (m) => {
      const accounts = await m.query('SELECT * FROM laboratorio.cuentas WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE', [destination ? [from, destination] : [from]]);
      const account = accounts.find((a) => a.id === from), target = accounts.find((a) => a.id === destination);
      if (!account || account.estatus !== 'activo' || (destination && (!target || target.estatus !== 'activo'))) throw fail(400, 'Selecciona cuentas activas.');
      const [previous] = await m.query('SELECT * FROM laboratorio.movimientos_financieros WHERE id=$1', [id]);
      if (previous) {
        if (previous.usuario_id !== req.user.id || previous.tipo !== b.tipo || previous.concepto !== concept || (previous.cuenta_id || previous.cuenta_origen_id) !== from || previous.cuenta_destino_id !== destination || units(b.tipo === 'ajuste' ? previous.monto_final : previous.monto, 2, true) !== value) throw fail(409, 'La solicitud ya corresponde a otra operación.');
        return previous;
      }
      const before = units(account.saldo), after = bounded(destination ? before - value : value), delta = after - before;
      const destinationBefore = target ? units(target.saldo) : null, destinationAfter = target ? bounded(destinationBefore + value) : null;
      const [movement] = await m.query(`INSERT INTO laboratorio.movimientos_financieros(id,cuenta_id,cuenta_origen_id,cuenta_destino_id,usuario_id,tipo,concepto,monto,monto_inicial,monto_ajuste,monto_final,saldo_destino_inicial,saldo_destino_final)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`, [id, destination ? null : from, destination ? from : null, destination, req.user.id, b.tipo, concept, decimal(delta < 0n ? -delta : delta), decimal(before), decimal(delta), decimal(after), target ? decimal(destinationBefore) : null, target ? decimal(destinationAfter) : null]);
      await m.query('UPDATE laboratorio.cuentas SET saldo=$2,updated_at=now() WHERE id=$1', [from, decimal(after)]);
      if (target) await m.query('UPDATE laboratorio.cuentas SET saldo=$2,updated_at=now() WHERE id=$1', [destination, decimal(destinationAfter)]);
      return movement;
    });
    res.json(result);
  } catch (error) { next(error); }
}
export async function debts(req, res, next) {
  try {
    const page = pageNumber(req.query.page), branch = req.user.rol === 'administrador' ? null : req.user.sucursalId;
    const rows = await db.query(`SELECT e.id,concat_ws(' ',p.nombres,p.apellidos) AS paciente,s.nombre AS servicio,e.costo_registrado,
      (e.costo_registrado-COALESCE(sum(g.monto) FILTER(WHERE g.estado='pagado'),0))::text AS saldo,e.fecha,count(*) OVER()::int AS total
      FROM laboratorio.estudios e JOIN laboratorio.pacientes p ON p.id=e.paciente_id JOIN laboratorio.servicios s ON s.id=e.servicio_id LEFT JOIN laboratorio.pagos g ON g.estudio_id=e.id
      WHERE e.estado<>'cancelado' AND ($1::uuid IS NULL OR p.sucursal_id=$1) GROUP BY e.id,p.id,s.id
      HAVING e.costo_registrado>COALESCE(sum(g.monto) FILTER(WHERE g.estado='pagado'),0) ORDER BY e.fecha,e.id LIMIT 20 OFFSET $2`, [branch, (page - 1) * 20]);
    res.json({ items: rows, total: rows[0]?.total || 0, page, limit: 20 });
  } catch (error) { next(error); }
}
export async function createStatement(req, res, next) {
  try {
    const accountId = identifier(req.body?.cuentaId), period = req.body?.periodo;
    const current = new Date().toISOString().slice(0, 7);
    if (typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || period >= current) throw fail(400, 'Selecciona un mes terminado.');
    const result = await db.transaction(async (m) => {
      const [account] = await m.query('SELECT * FROM laboratorio.cuentas WHERE id=$1 FOR UPDATE', [accountId]);
      if (!account) throw fail(404, 'Cuenta no encontrada.');
      const [previous] = await m.query('SELECT * FROM laboratorio.estados_cuenta WHERE cuenta_id=$1 AND periodo=$2', [accountId, period]);
      if (previous) return previous;
      const moves = await m.query(`SELECT *,CASE WHEN cuenta_destino_id=$1 THEN monto ELSE monto_ajuste END AS delta FROM laboratorio.movimientos_financieros WHERE $1 IN(cuenta_id,cuenta_origen_id,cuenta_destino_id) AND fecha < $2::date + INTERVAL '1 month' ORDER BY fecha,id`, [accountId, period + '-01']);
      let opening = units(account.saldo_base, 2, true), income = 0n, expense = 0n;
      const detail = [];
      for (const row of moves) {
        const delta = units(row.delta, 2, true);
        if (new Date(row.fecha).toISOString().slice(0, 7) < period) opening += delta;
        else { if (delta >= 0n) income += delta; else expense -= delta; detail.push(row); }
      }
      const [statement] = await m.query('INSERT INTO laboratorio.estados_cuenta(cuenta_id,periodo,usuario_id,saldo_inicial,ingresos,egresos,saldo_final,detalle) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb) RETURNING *', [accountId, period, req.user.id, decimal(opening), decimal(income), decimal(expense), decimal(opening + income - expense), JSON.stringify(detail)]);
      return statement;
    });
    res.json(result);
  } catch (error) { next(error); }
}
export async function listStatements(req, res, next) {
  try {
    const page = pageNumber(req.query.page);
    const rows = await db.query('SELECT e.*,c.nombre AS cuenta FROM laboratorio.estados_cuenta e JOIN laboratorio.cuentas c ON c.id=e.cuenta_id ORDER BY e.periodo DESC,e.id LIMIT 20 OFFSET $1', [(page - 1) * 20]);
    res.json(rows);
  } catch (error) { next(error); }
}
const denominations = ['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '0.50'];
export async function createCashClose(req, res, next) {
  try {
    const b = req.body || {}, id = identifier(b.solicitudId), opening = units(b.fondoInicial), vouchers = units(b.vouchers), counts = b.denominaciones;
    if (!counts || typeof counts !== 'object' || Array.isArray(counts) || Object.keys(counts).some((v) => !denominations.includes(v))) throw fail(400, 'Revisa las denominaciones.');
    let cash = 0n;
    for (const value of denominations) { const count = counts[value] ?? 0; if (!Number.isInteger(count) || count < 0 || count > 1000000) throw fail(400, 'Las cantidades de billetes y monedas deben ser enteras.'); cash += units(value) * BigInt(count); }
    bounded(cash); bounded(opening); bounded(vouchers);
    const row = await db.transaction(async (m) => {
      await m.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['caja:' + req.user.id]);
      const [previous] = await m.query('SELECT * FROM laboratorio.cortes_caja WHERE id=$1', [id]);
      if (previous) {
        const sameCounts = denominations.every((v) => (previous.denominaciones[v] || 0) === (counts[v] || 0));
        if (previous.usuario_id !== req.user.id || !sameCounts || units(previous.fondo_inicial) !== opening || units(previous.vouchers_declarados) !== vouchers) throw fail(409, 'La solicitud corresponde a otro corte.');
        return previous;
      }
      const [range] = await m.query("SELECT COALESCE(max(hasta),(SELECT min(fecha)::timestamptz FROM laboratorio.pagos WHERE usuario_id=$1),date_trunc('day',now())) AS desde,clock_timestamp() AS hasta FROM laboratorio.cortes_caja WHERE usuario_id=$1", [req.user.id]);
      const [sum] = await m.query("SELECT COALESCE(sum(monto) FILTER(WHERE metodo_pago='efectivo'),0)::text AS efectivo,COALESCE(sum(monto) FILTER(WHERE metodo_pago='tarjeta'),0)::text AS tarjeta FROM laboratorio.pagos WHERE usuario_id=$1 AND estado='pagado' AND fecha>=$2 AND fecha<$3", [req.user.id, range.desde, range.hasta]);
      const expected = bounded(opening + units(sum.efectivo)), expectedVouchers = units(sum.tarjeta);
      const [saved] = await m.query('INSERT INTO laboratorio.cortes_caja(id,usuario_id,sucursal_id,desde,hasta,fondo_inicial,denominaciones,efectivo_declarado,vouchers_declarados,efectivo_esperado,vouchers_esperados,diferencia_efectivo,diferencia_vouchers) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,$13) RETURNING *', [id, req.user.id, req.user.sucursalId, range.desde, range.hasta, decimal(opening), JSON.stringify(counts), decimal(cash), decimal(vouchers), decimal(expected), decimal(expectedVouchers), decimal(cash - expected), decimal(vouchers - expectedVouchers)]);
      return saved;
    });
    res.status(201).json(req.user.rol === 'administrador' ? row : { id: row.id, hasta: row.hasta, mensaje: 'Corte registrado. El administrador revisará el resultado.' });
  } catch (error) { next(error); }
}
export async function listCashCloses(req, res, next) {
  try { const page = pageNumber(req.query.page); res.json(await db.query('SELECT c.*,u.nombres AS usuario FROM laboratorio.cortes_caja c JOIN laboratorio.usuarios u ON u.id=c.usuario_id ORDER BY hasta DESC,c.id LIMIT 20 OFFSET $1', [(page - 1) * 20])); }
  catch (error) { next(error); }
}
