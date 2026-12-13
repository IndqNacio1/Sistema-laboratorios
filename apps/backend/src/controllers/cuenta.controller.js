import { AppDataSource } from '../config/db.js';
import { CuentaSchema, MovimientoFinancieroSchema, UsuarioSchema, SucursalSchema } from '../entities/Laboratorio.js';
import { badRequest, dateRange, pageNumber, uuid } from '../utils/queryFilters.js';
import { identifier } from '../utils/operation.js';

const cents = (value) => {
  if (typeof value !== 'string' || !/^\d{1,10}(\.\d{1,2})?$/.test(value)) throw badRequest('Escribe un importe válido con hasta dos decimales.');
  const [whole, decimals = ''] = value.split('.');
  return BigInt(whole) * 100n + BigInt(decimals.padEnd(2, '0'));
};
const amount = (value) => (value < 0n ? '-' : '') + (value < 0n ? -value / 100n : value / 100n) + '.' + ((value < 0n ? -value : value) % 100n).toString().padStart(2, '0');
const fail = (status, message) => Object.assign(new Error(message), { status });

export async function getCuentas(req, res, next) {
  try { res.json(await AppDataSource.getRepository(CuentaSchema).find({ order: { nombre: 'ASC' } })); }
  catch (error) { next(error); }
}

export async function createCuenta(req, res, next) {
  const { nombre, tipo } = req.body || {};
  if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 100 || !['efectivo', 'banco', 'interna'].includes(tipo)) return res.status(400).json({ message: 'Revisa nombre y tipo de cuenta.' });
  try {
    const account = await AppDataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['cuenta:' + nombre.trim().toLowerCase()]);
      const repo = manager.getRepository(CuentaSchema);
      const branchId = req.body.sucursalId ? identifier(req.body.sucursalId) : req.user.sucursalId;
      const branch = await manager.getRepository(SucursalSchema).findOneBy({ id: branchId });
      if (!branch || branch.estatus !== 'activo' || (branch.expiresAt && new Date(branch.expiresAt) <= new Date())) throw fail(400, 'Selecciona una sucursal activa.');
      if (await repo.createQueryBuilder('cuenta').where('lower(cuenta.nombre) = lower(:nombre)', { nombre: nombre.trim() }).getOne()) throw fail(409, 'Ya existe una cuenta con ese nombre.');
      return repo.save(repo.create({ nombre: nombre.trim(), tipo, sucursalId: branchId, saldo: '0.00', estatus: 'activo' }));
    });
    res.status(201).json(account);
  } catch (error) { next(error); }
}

export async function getMovimientos(req, res, next) {
  try {
    const page = pageNumber(req.query.page);
    const { desde, hasta } = dateRange(req.query);
    const cuentaId = req.query.cuentaId || '';
    if (typeof cuentaId !== 'string' || (cuentaId && !uuid.test(cuentaId))) throw badRequest('Selecciona una cuenta válida.');
    const query = AppDataSource.getRepository(MovimientoFinancieroSchema).createQueryBuilder('movimiento')
      .leftJoin(CuentaSchema, 'cuenta', 'cuenta.id = COALESCE(movimiento.cuenta_id, movimiento.cuenta_origen_id)')
      .leftJoin(CuentaSchema, 'destino', 'destino.id = movimiento.cuentaDestinoId');
    if (cuentaId) query.andWhere('(movimiento.cuentaId = :cuentaId OR movimiento.cuentaOrigenId = :cuentaId OR movimiento.cuentaDestinoId = :cuentaId)', { cuentaId });
    if (desde) query.andWhere('movimiento.fecha >= CAST(:desde AS date)', { desde });
    if (hasta) query.andWhere("movimiento.fecha < CAST(:hasta AS date) + INTERVAL '1 day'", { hasta });
    const total = await query.getCount();
    query.select('movimiento.id', 'id').addSelect('cuenta.nombre', 'cuenta');
    query.addSelect('destino.nombre', 'cuentaDestino');
    for (const key of ['cuentaId', 'usuarioId', 'tipo', 'concepto', 'monto', 'montoInicial', 'montoAjuste', 'montoFinal', 'fecha']) query.addSelect('movimiento.' + key, key);
    const items = await query.orderBy('movimiento.fecha', 'DESC').addOrderBy('movimiento.id', 'DESC').offset((page - 1) * 20).limit(20).getRawMany();
    res.json({ items, total, page, limit: 20 });
  } catch (error) { next(error); }
}

export async function createMovimiento(req, res, next) {
  try {
    const { cuentaId, movimientoId, tipo, concepto, monto } = req.body || {};
    if (typeof cuentaId !== 'string' || !uuid.test(cuentaId) || typeof movimientoId !== 'string' || !uuid.test(movimientoId)
      || !['ingreso', 'egreso'].includes(tipo) || typeof concepto !== 'string' || !concepto.trim() || concepto.trim().length > 500) throw badRequest('Revisa la cuenta, el tipo y el concepto del movimiento.');
    const value = cents(monto);
    if (value <= 0n) throw badRequest('El importe debe ser mayor que cero.');
    const result = await AppDataSource.transaction(async (manager) => {
      const actor = await manager.getRepository(UsuarioSchema).findOne({ where: { id: req.user.id }, lock: { mode: 'pessimistic_read' } });
      if (actor?.rol !== 'administrador' || actor.estatus !== 'activo') throw fail(403, 'Tu cuenta no puede registrar movimientos.');
      const accounts = manager.getRepository(CuentaSchema);
      const account = await accounts.findOne({ where: { id: cuentaId }, lock: { mode: 'pessimistic_write' } });
      if (!account) throw fail(404, 'No se encontró la cuenta.');
      const movements = manager.getRepository(MovimientoFinancieroSchema);
      const previous = await movements.findOneBy({ id: movimientoId });
      if (previous) {
        if (previous.cuentaId !== cuentaId || previous.tipo !== tipo || previous.usuarioId !== actor.id || cents(previous.monto) !== value || previous.concepto !== concepto.trim()) throw fail(409, 'El identificador ya corresponde a otro movimiento.');
        return { movimiento: previous, repetido: true };
      }
      if (account.estatus !== 'activo') throw fail(409, 'La cuenta está inactiva.');
      const before = cents(account.saldo), delta = tipo === 'egreso' ? -value : value, after = before + delta;
      if (after < 0n) throw fail(409, 'La cuenta no tiene saldo suficiente.');
      if (after > 999999999999n) throw badRequest('El saldo supera el importe permitido.');
      const movement = await movements.save(movements.create({ id: movimientoId, cuentaId, usuarioId: actor.id, tipo,
        concepto: concepto.trim(), monto: amount(value), montoInicial: amount(before), montoAjuste: amount(delta), montoFinal: amount(after) }));
      account.saldo = amount(after);
      await accounts.save(account);
      return { movimiento: movement, repetido: false };
    });
    res.status(result.repetido ? 200 : 201).json(result);
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'El movimiento ya existe. Consulta el historial.' });
    next(error);
  }
}
