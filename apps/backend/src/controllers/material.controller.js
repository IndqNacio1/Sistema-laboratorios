import { AppDataSource as db } from '../config/db.js';
import { identifier, units, decimal, fail } from '../utils/operation.js';
import { consumeMaterials } from '../services/materials.service.js';

export async function getMaterials(req, res, next) {
  try {
    identifier(req.params.id);
    res.json(await db.query(`SELECT m.producto_id AS "productoId",m.cantidad_requerida AS cantidad,p.nombre,p.stock,p.unidad_medida
      FROM laboratorio.materiales_servicio m JOIN laboratorio.productos p ON p.id=m.producto_id WHERE m.servicio_id=$1 ORDER BY p.nombre`, [req.params.id]));
  } catch (error) { next(error); }
}
export async function setMaterials(req, res, next) {
  try {
    identifier(req.params.id);
    const materials = req.body?.materiales;
    if (!Array.isArray(materials) || materials.length > 100) throw fail(400, 'Revisa la lista de materiales.');
    const parsed = materials.map((m) => ({ productoId: identifier(m.productoId), quantity: units(m.cantidad, 3) }));
    if (new Set(parsed.map((m) => m.productoId)).size !== parsed.length || parsed.some((m) => m.quantity <= 0n)) throw fail(400, 'No repitas insumos y utiliza cantidades positivas.');
    await db.transaction(async (manager) => {
      const [service] = await manager.query('SELECT id FROM laboratorio.servicios WHERE id=$1 FOR UPDATE', [req.params.id]);
      if (!service) throw fail(404, 'Servicio no encontrado.');
      for (const item of [...parsed].sort((a, b) => a.productoId.localeCompare(b.productoId))) {
        const [product] = await manager.query("SELECT id FROM laboratorio.productos WHERE id=$1 AND estatus='activo' FOR SHARE", [item.productoId]);
        if (!product) throw fail(400, 'Selecciona insumos activos.');
      }
      await manager.query('DELETE FROM laboratorio.materiales_servicio WHERE servicio_id=$1', [req.params.id]);
      for (const item of parsed) await manager.query('INSERT INTO laboratorio.materiales_servicio(servicio_id,producto_id,cantidad_requerida) VALUES($1,$2,$3)', [req.params.id, item.productoId, decimal(item.quantity, 3)]);
    });
    res.json({ mensaje: 'Materiales actualizados.' });
  } catch (error) { next(error); }
}
export async function startStudy(req, res, next) {
  try {
    identifier(req.params.id);
    await db.transaction(async (manager) => {
      const [study] = await manager.query('SELECT * FROM laboratorio.estudios WHERE id=$1 FOR UPDATE', [req.params.id]);
      if (!study) throw fail(404, 'Estudio no encontrado.');
      const [patient] = await manager.query('SELECT sucursal_id FROM laboratorio.pacientes WHERE id=$1 FOR SHARE', [study.paciente_id]);
      if (req.user.rol !== 'administrador' && patient.sucursal_id !== req.user.sucursalId) throw fail(403, 'El estudio pertenece a otra sucursal.');
      if (!['pendiente', 'en_proceso'].includes(study.estado)) throw fail(409, 'El estudio no puede iniciarse.');
      await consumeMaterials(manager, study, req.user.id);
      await manager.query("UPDATE laboratorio.estudios SET estado='en_proceso',updated_at=now() WHERE id=$1", [study.id]);
    });
    res.json({ mensaje: 'Estudio en proceso. Materiales registrados.' });
  } catch (error) { next(error); }
}
