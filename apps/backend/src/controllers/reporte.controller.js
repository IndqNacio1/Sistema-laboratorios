import { AppDataSource } from '../config/db.js';
import { Bitacora } from '../models/Bitacora.js';
import { SucursalSchema } from '../entities/Laboratorio.js';
import { badRequest, dateRange, pageNumber, uuid } from '../utils/queryFilters.js';

export async function obtenerFiltros(req, res, next) {
  try {
    const branches = await AppDataSource.getRepository(SucursalSchema).find({
      ...(req.user.rol !== 'administrador' ? { where: { id: req.user.sucursalId } } : {}), order: { nombre: 'ASC' },
      select: { id: true, nombre: true },
    });
    res.json({ sucursales: branches });
  } catch (error) { next(error); }
}

export async function obtenerResumenGeneral(req, res, next) {
  try {
    const { desde, hasta } = dateRange(req.query);
    const requested = req.query.sucursalId || '';
    if (typeof requested !== 'string' || (requested && !uuid.test(requested))) throw badRequest('La sucursal no es válida.');
    if (req.user.rol !== 'administrador' && requested && requested !== req.user.sucursalId) return res.status(403).json({ message: 'No puedes consultar otra sucursal.' });
    const branch = req.user.rol === 'administrador' ? requested || null : req.user.sucursalId;
    const [data] = await AppDataSource.query(
      `SELECT count(*)::int AS total_estudios_realizados,
        count(*) FILTER (WHERE e.estado IN ('pendiente', 'en_proceso'))::int AS estudios_pendientes,
        count(*) FILTER (WHERE e.estado = 'completado')::int AS estudios_completados
        FROM laboratorio.estudios e JOIN laboratorio.pacientes c ON c.id = e.paciente_id
        WHERE ($1::uuid IS NULL OR c.sucursal_id = $1)
        AND ($2::date IS NULL OR e.fecha >= $2::date)
        AND ($3::date IS NULL OR e.fecha < $3::date + INTERVAL '1 day')`, [branch, desde, hasta],
    );
    const [payments] = await AppDataSource.query(`SELECT COALESCE(sum(p.monto), 0)::text AS ingresos_totales_mxn,
      count(*)::int AS pagos_recibidos FROM laboratorio.pagos p JOIN laboratorio.estudios e ON e.id = p.estudio_id
      JOIN laboratorio.pacientes c ON c.id = e.paciente_id WHERE p.estado = 'pagado'
      AND ($1::uuid IS NULL OR c.sucursal_id = $1) AND ($2::date IS NULL OR p.fecha >= $2::date)
      AND ($3::date IS NULL OR p.fecha < $3::date + INTERVAL '1 day')`, [branch, desde, hasta]);
    const [patients] = await AppDataSource.query(`SELECT count(*)::int AS total_pacientes FROM laboratorio.pacientes
      WHERE ($1::uuid IS NULL OR sucursal_id = $1) AND ($2::date IS NULL OR created_at >= $2::date)
      AND ($3::date IS NULL OR created_at < $3::date + INTERVAL '1 day')`, [branch, desde, hasta]);
    let stock = { alertas_stock_bajo: null }, supplies = [];
    if (req.user.rol === 'administrador') {
      [stock] = await AppDataSource.query("SELECT count(*)::int AS alertas_stock_bajo FROM laboratorio.productos WHERE estatus = 'activo' AND stock <= stock_minimo");
      supplies = await AppDataSource.query("SELECT id, nombre, stock::text, stock_minimo::text FROM laboratorio.productos WHERE estatus = 'activo' AND stock <= stock_minimo ORDER BY nombre, id LIMIT 20");
    }
    res.json({ fecha_generacion: new Date(), filtros: { desde, hasta, sucursalId: branch },
      estadisticas: { ...data, ...payments, ...patients, ...stock }, insumos_por_resurtir: supplies });
  } catch (error) { next(error); }
}

export async function obtenerBitacora(req, res, next) {
  if (Bitacora.db.readyState !== 1) return res.status(503).json({ message: 'MongoDB no está disponible para consultar la bitácora.' });
  try {
    const page = pageNumber(req.query.page);
    const { desde, hasta } = dateRange(req.query);
    const filter = req.user.rol === 'administrador' ? {} : { sucursalId: req.user.sucursalId };
    for (const key of ['usuario', 'modulo']) {
      const value = req.query[key] ?? '';
      if (typeof value !== 'string' || value.length > 100 || (key === 'usuario' && value && !uuid.test(value))) throw badRequest('Los filtros de bitácora no son válidos.');
      if (value.trim()) filter[key] = value.trim();
    }
    if (desde || hasta) {
      filter.fecha = {};
      if (desde) filter.fecha.$gte = new Date(desde + 'T00:00:00.000Z');
      if (hasta) filter.fecha.$lt = new Date(Date.parse(hasta + 'T00:00:00.000Z') + 86400000);
    }
    const items = await Bitacora.find(filter).sort({ fecha: -1, _id: -1 }).skip((page - 1) * 50).limit(50).lean();
    const total = await Bitacora.countDocuments(filter);
    res.json({ items, page, total, limit: 50 });
  } catch (error) { next(error); }
}
