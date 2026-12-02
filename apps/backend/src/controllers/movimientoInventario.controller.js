import { AppDataSource } from '../config/db.js';
import { MovimientoInventarioSchema, ProductoSchema, UsuarioSchema } from '../entities/Laboratorio.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const movementTypes = ['entrada', 'salida'];
const historyTypes = [...movementTypes, 'ajuste'];
const pageSize = 25;
const maxUnits = 999999999999;

function isDate(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const toUnits = (quantity) => Math.round(Number(quantity) * 1000);
const fail = (status, message) => Object.assign(new Error(message), { status });

export async function listMovimientos(req, res) {
  const { productoId = '', tipo = '', desde = '', hasta = '', page = '1' } = req.query;
  if (typeof productoId !== 'string' || (productoId && !uuid.test(productoId))
    || typeof tipo !== 'string' || (tipo && !historyTypes.includes(tipo))
    || typeof desde !== 'string' || (desde && !isDate(desde))
    || typeof hasta !== 'string' || (hasta && !isDate(hasta))
    || (desde && hasta && desde > hasta)
    || typeof page !== 'string' || !/^[1-9]\d{0,5}$/.test(page)) {
    return res.status(400).json({ message: 'Revisa los filtros de movimientos.' });
  }

  try {
    const query = AppDataSource.getRepository(MovimientoInventarioSchema).createQueryBuilder('m')
      .innerJoin(ProductoSchema, 'p', 'p.id = m.productoId')
      .innerJoin(UsuarioSchema, 'u', 'u.id = m.usuarioId')
      .select('m.id', 'id').addSelect('m.tipo', 'tipo').addSelect('m.cantidad', 'cantidad')
      .addSelect('m.fecha', 'fecha').addSelect('m.motivo', 'motivo')
      .addSelect('p.articulo', 'insumo').addSelect('p.unidad_medida', 'unidad')
      .addSelect("trim(concat_ws(' ', u.nombre, u.apellidos))", 'responsable');
    if (productoId) query.andWhere('m.productoId = :productoId', { productoId });
    if (tipo) query.andWhere('m.tipo = :tipo', { tipo });
    if (desde) query.andWhere('m.fecha >= CAST(:desde AS date)', { desde });
    if (hasta) query.andWhere("m.fecha < CAST(:hasta AS date) + interval '1 day'", { hasta });
    const items = await query.orderBy('m.fecha', 'DESC').addOrderBy('m.id', 'DESC')
      .offset((Number(page) - 1) * pageSize).limit(pageSize + 1).getRawMany();
    res.json({ items: items.slice(0, pageSize), hasMore: items.length > pageSize });
  } catch {
    res.status(500).json({ message: 'No se pudo consultar el historial de movimientos.' });
  }
}

export async function createMovimiento(req, res) {
  const { solicitudId, productoId, tipo, cantidad, motivo } = req.body || {};
  const quantity = typeof cantidad === 'number' || typeof cantidad === 'string' ? String(cantidad) : '';
  if (typeof solicitudId !== 'string' || !uuid.test(solicitudId)
    || typeof productoId !== 'string' || !uuid.test(productoId)
    || !movementTypes.includes(tipo)
    || !/^\d{1,9}(\.\d{1,3})?$/.test(quantity) || toUnits(quantity) <= 0
    || typeof motivo !== 'string' || !motivo.trim() || motivo.trim().length > 500) {
    return res.status(400).json({ message: 'Selecciona un insumo, indica una cantidad positiva de hasta tres decimales y escribe el motivo.' });
  }
  const units = toUnits(quantity);
  try {
    const result = await AppDataSource.transaction(async (manager) => {
      const products = manager.getRepository(ProductoSchema);
      const movements = manager.getRepository(MovimientoInventarioSchema);
      const product = await products.findOne({
        where: { id: productoId }, lock: { mode: 'pessimistic_write' },
      });
      if (!product) throw fail(404, 'No se encontró el insumo.');

      const previous = await movements.findOneBy({ id: solicitudId });
      if (previous) {
        if (previous.usuarioId !== req.user.id || previous.productoId !== product.id
          || previous.tipo !== tipo || toUnits(previous.cantidad) !== units || previous.motivo !== motivo.trim()) {
          throw fail(409, 'El identificador ya corresponde a otro movimiento.');
        }
        return { movimiento: previous, stock: product.cantidad, repeated: true };
      }

      if (product.estatus !== 'activo') throw fail(409, 'El insumo está inactivo.');
      const remaining = toUnits(product.cantidad) + (tipo === 'entrada' ? units : -units);
      if (remaining < 0) throw fail(409, 'La salida supera las existencias disponibles.');
      if (remaining > maxUnits) throw fail(409, 'La entrada supera el máximo de existencias.');
      const stock = (remaining / 1000).toFixed(3);
      await products.update(product.id, { cantidad: stock });
      await movements.insert({
        id: solicitudId, productoId: product.id, usuarioId: req.user.id,
        tipo, cantidad: (units / 1000).toFixed(3), motivo: motivo.trim(),
      });
      const movimiento = await movements.findOneByOrFail({ id: solicitudId });
      return { movimiento, stock, repeated: false };
    });
    res.status(result.repeated ? 200 : 201).json(result);
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'El identificador ya corresponde a otro movimiento.' });
    res.status(error.status || 500).json({ message: error.status ? error.message : 'No se pudo registrar el movimiento.' });
  }
}
