import { randomUUID } from 'node:crypto';
import { AppDataSource as db } from '../config/db.js';
import { PagoSchema } from '../entities/Laboratorio.js';
import { identifier, units, decimal, bounded, fail } from '../utils/operation.js';

async function studyScope(manager, id, user, lock = false) {
  const [study] = await manager.query('SELECT * FROM laboratorio.estudios WHERE id=$1' + (lock ? ' FOR UPDATE' : ''), [id]);
  if (!study) throw fail(404, 'Estudio no encontrado.');
  const [patient] = await manager.query('SELECT sucursal_id,concat_ws(\' \',nombres,apellidos) AS nombre FROM laboratorio.pacientes WHERE id=$1', [study.paciente_id]);
  if (user.rol !== 'administrador' && patient.sucursal_id !== user.sucursalId) throw fail(403, 'El estudio pertenece a otra sucursal.');
  return { ...study, sucursalId: patient.sucursal_id, paciente: patient.nombre };
}
export async function paymentAccounts(req, res, next) {
  try {
    const branch = req.query.estudioId ? (await studyScope(db, identifier(req.query.estudioId), req.user)).sucursalId : req.user.rol === 'administrador' ? null : req.user.sucursalId;
    res.json(await db.query("SELECT id,nombre,tipo FROM laboratorio.cuentas WHERE estatus='activo' AND ($1::uuid IS NULL OR sucursal_id=$1) ORDER BY nombre", [branch]));
  } catch (error) { next(error); }
}
export async function crearPago(req, res, next) {
  try {
    const b = req.body || {}, estudioId = identifier(b.estudioId || b.estudio_id), cuentaId = identifier(b.cuentaId), solicitudId = identifier(b.solicitudId || randomUUID());
    const method = b.metodoPago || b.metodo_pago, value = units(b.monto), received = units(b.montoRecibido ?? b.monto);
    if (b.esAbono !== undefined && typeof b.esAbono !== 'boolean') throw fail(400, 'El tipo de cobro no es válido.');
    if (method !== 'efectivo' && received !== value) throw fail(400, 'Los pagos sin efectivo deben registrar el importe exacto.');
    if (value <= 0n || received < value || !['efectivo', 'tarjeta', 'transferencia'].includes(method)) throw fail(400, 'Revisa el importe y método de pago.');
    const payment = await db.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['caja:' + req.user.id]);
      const [actor] = await manager.query("SELECT id FROM laboratorio.usuarios WHERE id=$1 AND estatus='activo' AND rol IN('administrador','recepcion') FOR SHARE", [req.user.id]);
      if (!actor) throw fail(403, 'La cuenta no puede registrar pagos.');
      const study = await studyScope(manager, estudioId, req.user, true);
      const repo = manager.getRepository(PagoSchema), previous = await repo.findOneBy({ solicitudId });
      if (previous) {
        if (previous.estudioId !== estudioId || previous.cuentaId !== cuentaId || previous.usuarioId !== req.user.id || previous.metodoPago !== method || units(previous.monto) !== value || units(previous.montoRecibido) !== received) throw fail(409, 'La solicitud ya corresponde a otro pago.');
        return previous;
      }
      if (study.estado === 'cancelado') throw fail(409, 'El estudio está cancelado.');
      const [sum] = await manager.query("SELECT COALESCE(sum(monto),0)::text AS total FROM laboratorio.pagos WHERE estudio_id=$1 AND estado='pagado'", [estudioId]);
      const remaining = units(study.costo_registrado) - units(sum.total);
      if (remaining <= 0n) throw fail(409, 'Este estudio ya tiene un pago registrado.');
      if (value > remaining || (!b.esAbono && value !== remaining)) throw fail(400, 'El importe debe coincidir con el saldo pendiente; selecciona abono para un pago parcial.');
      const [account] = await manager.query('SELECT * FROM laboratorio.cuentas WHERE id=$1 FOR UPDATE', [cuentaId]);
      if (!account || account.estatus !== 'activo' || account.sucursal_id !== study.sucursalId) throw fail(400, 'Selecciona una cuenta activa de la sucursal del paciente.');
      if ((method === 'efectivo') !== (account.tipo === 'efectivo')) throw fail(400, 'El método de pago debe corresponder al tipo de cuenta.');
      const before = units(account.saldo), after = bounded(before + value);
      const saved = await repo.save(repo.create({ estudioId, cuentaId, solicitudId, fecha: new Date(), usuarioId: req.user.id, monto: decimal(value), montoRecibido: decimal(received), cambioDevuelto: decimal(received - value), metodoPago: method, estado: 'pagado' }));
      await manager.query("INSERT INTO laboratorio.movimientos_financieros(cuenta_id,pago_id,usuario_id,tipo,concepto,monto,monto_inicial,monto_ajuste,monto_final) VALUES($1,$2,$3,'ingreso','Cobro de estudio',$4,$5,$4,$6)", [cuentaId, saved.id, req.user.id, decimal(value), decimal(before), decimal(after)]);
      await manager.query('UPDATE laboratorio.cuentas SET saldo=$2,updated_at=now() WHERE id=$1', [cuentaId, decimal(after)]);
      return saved;
    });
    res.status(201).json({ mensaje: 'Pago registrado.', datos: payment });
  } catch (error) { next(error); }
}
export async function obtenerPagos(req, res, next) {
  try {
    res.json(await db.query(`SELECT g.id,g.estudio_id AS "estudioId",g.monto,g.monto_recibido AS "montoRecibido",g.cambio_devuelto AS "cambioDevuelto",g.metodo_pago AS "metodoPago",g.estado,g.fecha,
      trim(concat_ws(' ',p.nombres,p.apellidos)) AS paciente FROM laboratorio.pagos g JOIN laboratorio.estudios e ON e.id=g.estudio_id JOIN laboratorio.pacientes p ON p.id=e.paciente_id
      WHERE ($1::uuid IS NULL OR p.sucursal_id=$1) ORDER BY g.fecha DESC,g.id DESC`, [req.user.rol === 'administrador' ? null : req.user.sucursalId]));
  } catch (error) { next(error); }
}
export async function consultarCobro(req, res, next) {
  try {
    const study = await studyScope(db, identifier(req.params.id), req.user);
    const [service] = await db.query('SELECT nombre FROM laboratorio.servicios WHERE id=$1', [study.servicio_id]);
    const [sum] = await db.query("SELECT COALESCE(sum(monto),0)::text AS total FROM laboratorio.pagos WHERE estudio_id=$1 AND estado='pagado'", [study.id]);
    const saldo = units(study.costo_registrado) - units(sum.total);
    const pago = saldo <= 0n ? await db.getRepository(PagoSchema).findOne({ where: { estudioId: study.id, estado: 'pagado' }, order: { fecha: 'DESC' } }) : null;
    res.json({ estudioId: study.id, paciente: study.paciente, servicio: service.nombre, importe: decimal(saldo > 0n ? saldo : units(study.costo_registrado)), costoTotal: study.costo_registrado, pagado: sum.total, saldo: decimal(saldo), estado: study.estado, pago });
  } catch (error) { next(error); }
}
