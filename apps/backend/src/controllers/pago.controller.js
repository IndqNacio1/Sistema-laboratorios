import { AppDataSource } from '../config/db.js';
import { PagoSchema, EstudioPacienteSchema, PacienteSchema, ServicioSchema } from '../entities/Laboratorio.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const money = (value) => typeof value === 'string' || typeof value === 'number' ? /^\d{1,10}(\.\d{1,2})?$/.test(String(value)) : false;
const cents = (value) => {
  const [integer, fraction = ''] = String(value).split('.');
  return BigInt(integer) * 100n + BigInt(fraction.padEnd(2, '0'));
};
const amount = (value) => (value / 100n).toString() + '.' + (value % 100n).toString().padStart(2, '0');
const fail = (status, message) => Object.assign(new Error(message), { status });

export async function crearPago(req, res, next) {
  const { monto } = req.body || {};
  const estudioId = req.body?.estudioId || req.body?.estudio_id;
  const metodoPago = req.body?.metodoPago || req.body?.metodo_pago;
  const recibido = req.body?.montoRecibido ?? monto;
  if (typeof estudioId !== 'string' || !uuid.test(estudioId) || !money(monto) || cents(monto) <= 0n
    || !money(recibido) || cents(recibido) < cents(monto)
    || !['efectivo', 'tarjeta', 'transferencia', 'mixto'].includes(metodoPago)) {
    return res.status(400).json({ message: 'Revisa folio, importe, monto recibido y método de pago.' });
  }
  try {
    const payment = await AppDataSource.transaction(async (manager) => {
      const study = await manager.getRepository(EstudioPacienteSchema).findOne({ where: { id: estudioId }, lock: { mode: 'pessimistic_write' } });
      if (!study) throw fail(404, 'No se encontró el estudio.');
      if (study.estado === 'cancelado') throw fail(409, 'El estudio está cancelado.');
      const patient = await manager.getRepository(PacienteSchema).findOne({ where: { id: study.pacienteId }, lock: { mode: 'pessimistic_read' } });
      if (req.user.rol !== 'administrador' && patient.sucursalId !== req.user.sucursalId) throw fail(403, 'El estudio pertenece a otra sucursal.');
      const service = await manager.getRepository(ServicioSchema).findOneOrFail({ where: { id: study.servicioId }, lock: { mode: 'pessimistic_read' } });
      if (cents(monto) !== cents(service.precio)) throw fail(400, 'El importe debe coincidir con el costo del servicio.');
      const repo = manager.getRepository(PagoSchema);
      if (await repo.findOneBy({ estudioId })) throw fail(409, 'Este estudio ya tiene un pago registrado.');
      return repo.save(repo.create({ estudioId, usuarioId: req.user.id, monto: amount(cents(monto)), montoRecibido: amount(cents(recibido)),
        cambioDevuelto: amount(cents(recibido) - cents(monto)), metodoPago, estado: 'pagado' }));
    });
    res.status(201).json({ mensaje: 'Pago registrado.', datos: payment });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'Este estudio ya tiene un pago registrado.' });
    next(error);
  }
}

export async function obtenerPagos(req, res, next) {
  try {
    const query = AppDataSource.getRepository(PagoSchema).createQueryBuilder('pago')
      .innerJoin(EstudioPacienteSchema, 'estudio', 'estudio.id = pago.estudioId')
      .innerJoin(PacienteSchema, 'paciente', 'paciente.id = estudio.pacienteId');
    if (req.user.rol !== 'administrador') query.where('paciente.sucursalId = :branch', { branch: req.user.sucursalId });
    query.select('pago.id', 'id');
    for (const field of ['estudioId', 'monto', 'montoRecibido', 'cambioDevuelto', 'metodoPago', 'estado', 'fecha']) query.addSelect('pago.' + field, field);
    query.addSelect("trim(concat_ws(' ', paciente.nombre, paciente.apellidos))", 'paciente');
    res.json(await query.orderBy('pago.fecha', 'DESC').getRawMany());
  } catch (error) { next(error); }
}

export async function consultarCobro(req, res, next) {
  if (!uuid.test(req.params.id)) return res.status(400).json({ message: 'Escribe un folio de estudio válido.' });
  try {
    const study = await AppDataSource.getRepository(EstudioPacienteSchema).findOneBy({ id: req.params.id });
    if (!study) return res.status(404).json({ message: 'No se encontró el estudio.' });
    const patient = await AppDataSource.getRepository(PacienteSchema).findOneByOrFail({ id: study.pacienteId });
    if (req.user.rol !== 'administrador' && patient.sucursalId !== req.user.sucursalId) return res.status(403).json({ message: 'El estudio pertenece a otra sucursal.' });
    const service = await AppDataSource.getRepository(ServicioSchema).findOneByOrFail({ id: study.servicioId });
    const pago = await AppDataSource.getRepository(PagoSchema).findOneBy({ estudioId: study.id });
    res.json({ estudioId: study.id, paciente: [patient.nombre, patient.apellidos].join(' '), servicio: service.nombre,
      importe: pago?.monto || service.precio, estado: study.estado, pago });
  } catch (error) { next(error); }
}
