import { AppDataSource } from '../config/db.js';
import { Bitacora } from '../models/Bitacora.js';

export async function obtenerResumenGeneral(req, res, next) {
  try {
    const branch = req.user.rol === 'administrador' ? null : req.user.sucursalId;
    const [data] = await AppDataSource.query(
      `SELECT count(*)::int AS total_estudios_realizados,
        count(*) FILTER (WHERE e.estado = 'pendiente')::int AS estudios_pendientes,
        COALESCE(sum(p.monto) FILTER (WHERE p.estado = 'pagado'), 0)::text AS ingresos_totales_mxn
        FROM laboratorio.estudios e JOIN laboratorio.pacientes c ON c.id = e.paciente_id
        LEFT JOIN laboratorio.pagos p ON p.estudio_id = e.id
        WHERE ($1::uuid IS NULL OR c.sucursal_id = $1)`, [branch],
    );
    res.json({ fecha_generacion: new Date(), estadisticas: data });
  } catch (error) { next(error); }
}

export async function obtenerBitacora(req, res, next) {
  if (Bitacora.db.readyState !== 1) return res.status(503).json({ message: 'MongoDB no está disponible para consultar la bitácora.' });
  try {
    const page = req.query.page || '1';
    if (typeof page !== 'string' || !/^[1-9]\d{0,5}$/.test(page)) return res.status(400).json({ message: 'La página no es válida.' });
    const filter = req.user.rol === 'administrador' ? {} : { sucursalId: req.user.sucursalId };
    const items = await Bitacora.find(filter).sort({ fecha: -1, _id: -1 }).skip((Number(page) - 1) * 50).limit(50).lean();
    res.json({ items, page: Number(page) });
  } catch (error) { next(error); }
}
