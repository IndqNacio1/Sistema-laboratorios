import { randomUUID } from 'node:crypto';
import { bounded, decimal, units, fail } from '../utils/operation.js';

export async function consumeMaterials(manager, study, userId) {
  if (study.insumos_consumidos_at || study.insumosConsumidosAt) return;
  const serviceId = study.servicio_id || study.servicioId;
  await manager.query('SELECT id FROM laboratorio.servicios WHERE id=$1 FOR SHARE', [serviceId]);
  const recipe = await manager.query('SELECT producto_id,cantidad_requerida FROM laboratorio.materiales_servicio WHERE servicio_id=$1 ORDER BY producto_id', [serviceId]);
  for (const material of recipe) {
    const [product] = await manager.query('SELECT * FROM laboratorio.productos WHERE id=$1 FOR UPDATE', [material.producto_id]);
    if (!product || product.estatus !== 'activo') throw fail(409, 'Un material del servicio no está disponible.');
    const before = units(product.stock, 3), quantity = units(material.cantidad_requerida, 3);
    if (before < quantity) throw fail(409, 'Insumos insuficientes: ' + product.nombre);
    const after = bounded(before - quantity);
    await manager.query('UPDATE laboratorio.productos SET stock=$2,updated_at=now() WHERE id=$1', [product.id, decimal(after, 3)]);
    await manager.query("INSERT INTO laboratorio.movimientos_inventario(id,producto_id,usuario_id,tipo,cantidad,motivo,estudio_id,saldo_inicial,saldo_final) VALUES($1,$2,$3,'salida',$4,'Consumo de estudio',$5,$6,$7)", [randomUUID(), product.id, userId, decimal(quantity, 3), study.id, decimal(before, 3), decimal(after, 3)]);
  }
  await manager.query('UPDATE laboratorio.estudios SET insumos_consumidos_at=now() WHERE id=$1', [study.id]);
}
