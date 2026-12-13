import { AppDataSource as db } from '../config/db.js';
import { identifier, text, fail } from '../utils/operation.js';
export async function listEquipment(req, res, next) {
  try { res.json(await db.query('SELECT e.*,s.nombre AS sucursal FROM laboratorio.equipos_medicos e JOIN laboratorio.sucursales s ON s.id=e.sucursal_id WHERE ($1::uuid IS NULL OR e.sucursal_id=$1) ORDER BY e.nombre,e.id', [req.user.rol === 'administrador' ? null : req.user.sucursalId])); }
  catch (error) { next(error); }
}
export async function saveEquipment(req, res, next) {
  try {
    const b = req.body || {}, name = text(b.nombre, 150), brand = text(b.marca, 100), model = text(b.modelo, 100), branch = identifier(b.sucursalId || req.user.sucursalId);
    if (!['activo', 'inactivo'].includes(b.estatus || 'activo') || (b.serie != null && (typeof b.serie !== 'string' || b.serie.length > 100)) || (b.observaciones != null && (typeof b.observaciones !== 'string' || b.observaciones.length > 2000))) throw fail(400, 'Revisa los datos del equipo.');
    const values = [branch, name, brand, model, b.serie || null, b.observaciones || null, b.estatus || 'activo'];
    const [activeBranch] = await db.query("SELECT id FROM laboratorio.sucursales WHERE id=$1 AND estatus='activo' AND (expires_at IS NULL OR expires_at>now())", [branch]);
    if (!activeBranch) throw fail(400, 'Selecciona una sucursal activa.');
    const rows = req.params.id ? await db.query('UPDATE laboratorio.equipos_medicos SET sucursal_id=$1,nombre=$2,marca=$3,modelo=$4,serie=$5,observaciones=$6,estatus=$7,updated_at=now() WHERE id=$8 RETURNING *', [...values, identifier(req.params.id)]) : await db.query('INSERT INTO laboratorio.equipos_medicos(sucursal_id,nombre,marca,modelo,serie,observaciones,estatus) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *', values);
    if (!rows.length) throw fail(404, 'Equipo no encontrado.');
    res.status(req.params.id ? 200 : 201).json(rows[0]);
  } catch (error) { next(error); }
}
