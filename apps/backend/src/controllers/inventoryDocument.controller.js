import { randomUUID } from 'node:crypto';
import { AppDataSource as db } from '../config/db.js';
import { identifier, text, units, decimal, bounded, fail } from '../utils/operation.js';
import { pageNumber } from '../utils/queryFilters.js';

export async function updateProduct(req, res, next) {
  try {
    const id = identifier(req.params.id), b = req.body || {};
    if (b.cantidad !== undefined || b.stock !== undefined) throw fail(400, 'Las existencias solo se cambian mediante movimientos.');
    const name = text(b.articulo, 150), unit = text(b.unidad_medida, 50), minimum = units(b.stockMinimo, 3);
    if (!['activo', 'inactivo'].includes(b.estatus)) throw fail(400, 'Estado no válido.');
    for (const value of [b.codigoBarras, b.clave]) if (value != null && (typeof value !== 'string' || value.length > 100)) throw fail(400, 'Código o clave no válido.');
    const [row] = await db.query('UPDATE laboratorio.productos SET nombre=$2,unidad_medida=$3,stock_minimo=$4,estatus=$5,codigo_barras=$6,clave=$7,updated_at=now() WHERE id=$1 RETURNING *', [id, name, unit, decimal(minimum, 3), b.estatus, b.codigoBarras || null, b.clave || null]);
    if (!row) throw fail(404, 'Insumo no encontrado.');
    res.json(row);
  } catch (error) { next(error); }
}
export async function createStockDocument(req, res, next) {
  try {
    const b = req.body || {}, id = identifier(b.solicitudId), concept = text(b.concepto);
    if (!['compra', 'inicial'].includes(b.tipo) || !Array.isArray(b.items) || !b.items.length || b.items.length > 100) throw fail(400, 'Agrega entre uno y cien insumos.');
    const items = b.items.map((v) => ({ productoId: identifier(v.productoId), cantidad: decimal(units(v.cantidad, 3), 3) })).sort((a, z) => a.productoId.localeCompare(z.productoId));
    if (new Set(items.map((v) => v.productoId)).size !== items.length || (b.tipo === 'compra' && items.some((v) => units(v.cantidad, 3) <= 0n))) throw fail(400, 'No repitas insumos y utiliza cantidades válidas.');
    const result = await db.transaction(async (m) => {
      await m.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['stockdoc:' + id]);
      const [previous] = await m.query('SELECT * FROM laboratorio.documentos_inventario WHERE id=$1', [id]);
      if (previous) {
        if (previous.usuario_id !== req.user.id || previous.tipo !== b.tipo || previous.concepto !== concept || JSON.stringify(previous.detalles.map(({ productoId, cantidad }) => ({ productoId, cantidad }))) !== JSON.stringify(items)) throw fail(409, 'La solicitud corresponde a otro documento.');
        return previous;
      }
      const details = [];
      for (const item of items) {
        const [product] = await m.query('SELECT * FROM laboratorio.productos WHERE id=$1 FOR UPDATE', [item.productoId]);
        if (!product || product.estatus !== 'activo') throw fail(400, 'Selecciona insumos activos.');
        if (b.tipo === 'inicial') {
          const [used] = await m.query('SELECT 1 FROM laboratorio.movimientos_inventario WHERE producto_id=$1 LIMIT 1', [product.id]);
          if (used || units(product.stock, 3) !== 0n) throw fail(409, 'El inventario inicial requiere insumos sin movimientos y con existencia cero.');
        }
        const before = units(product.stock, 3), quantity = units(item.cantidad, 3), after = bounded(b.tipo === 'compra' ? before + quantity : quantity);
        details.push({ ...item, nombre: product.nombre, anterior: decimal(before, 3), final: decimal(after, 3) });
      }
      const [saved] = await m.query('INSERT INTO laboratorio.documentos_inventario(id,tipo,concepto,usuario_id,detalles) VALUES($1,$2,$3,$4,$5::jsonb) RETURNING *', [id, b.tipo, concept, req.user.id, JSON.stringify(details)]);
      for (const item of details) {
        await m.query('UPDATE laboratorio.productos SET stock=$2,updated_at=now() WHERE id=$1', [item.productoId, item.final]);
        await m.query('INSERT INTO laboratorio.movimientos_inventario(id,producto_id,usuario_id,tipo,cantidad,motivo,documento_id,saldo_inicial,saldo_final) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)', [randomUUID(), item.productoId, req.user.id, b.tipo === 'compra' ? 'entrada' : 'ajuste', item.cantidad, concept, id, item.anterior, item.final]);
      }
      return saved;
    });
    res.status(201).json(result);
  } catch (error) { next(error); }
}
export async function cancelPurchase(req, res, next) {
  try {
    const id = identifier(req.params.id);
    const result = await db.transaction(async (m) => {
      const [document] = await m.query('SELECT * FROM laboratorio.documentos_inventario WHERE id=$1 FOR UPDATE', [id]);
      if (!document) throw fail(404, 'Compra no encontrada.');
      if (document.tipo !== 'compra') throw fail(409, 'Un inventario inicial no se modifica ni se cancela.');
      if (document.estado === 'cancelado') return document;
      for (const item of document.detalles) {
        const [product] = await m.query('SELECT * FROM laboratorio.productos WHERE id=$1 FOR UPDATE', [item.productoId]);
        const before = units(product.stock, 3), quantity = units(item.cantidad, 3);
        if (before < quantity) throw fail(409, 'No puede revertirse la compra: parte del insumo ya fue utilizada.');
        const after = before - quantity;
        await m.query('UPDATE laboratorio.productos SET stock=$2,updated_at=now() WHERE id=$1', [product.id, decimal(after, 3)]);
        await m.query("INSERT INTO laboratorio.movimientos_inventario(id,producto_id,usuario_id,tipo,cantidad,motivo,documento_id,saldo_inicial,saldo_final) VALUES($1,$2,$3,'salida',$4,'Cancelación de compra',$5,$6,$7)", [randomUUID(), product.id, req.user.id, item.cantidad, id, decimal(before, 3), decimal(after, 3)]);
      }
      const [saved] = await m.query("UPDATE laboratorio.documentos_inventario SET estado='cancelado',cancelado_at=now() WHERE id=$1 RETURNING *", [id]);
      return saved;
    });
    res.json(result);
  } catch (error) { next(error); }
}
export async function listStockDocuments(req, res, next) {
  try { const page = pageNumber(req.query.page); res.json(await db.query('SELECT * FROM laboratorio.documentos_inventario ORDER BY created_at DESC,id LIMIT 20 OFFSET $1', [(page - 1) * 20])); }
  catch (error) { next(error); }
}
export async function adjustStock(req, res, next) {
  try {
    const b = req.body || {}, id = identifier(b.solicitudId), productId = identifier(b.productoId), target = units(b.existencia, 3), concept = text(b.motivo);
    const result = await db.transaction(async (m) => {
      const [product] = await m.query('SELECT * FROM laboratorio.productos WHERE id=$1 FOR UPDATE', [productId]);
      if (!product || product.estatus !== 'activo') throw fail(400, 'Selecciona un insumo activo.');
      const [previous] = await m.query('SELECT * FROM laboratorio.movimientos_inventario WHERE id=$1', [id]);
      if (previous) {
        if (previous.usuario_id !== req.user.id || previous.producto_id !== productId || previous.tipo !== 'ajuste' || units(previous.saldo_final, 3) !== target || previous.motivo !== concept) throw fail(409, 'La solicitud corresponde a otro ajuste.');
        return previous;
      }
      const before = units(product.stock, 3), after = bounded(target);
      await m.query('UPDATE laboratorio.productos SET stock=$2,updated_at=now() WHERE id=$1', [productId, decimal(after, 3)]);
      const [saved] = await m.query("INSERT INTO laboratorio.movimientos_inventario(id,producto_id,usuario_id,tipo,cantidad,motivo,saldo_inicial,saldo_final) VALUES($1,$2,$3,'ajuste',$4,$5,$6,$7) RETURNING *", [id, productId, req.user.id, decimal(after - before, 3), concept, decimal(before, 3), decimal(after, 3)]);
      return saved;
    });
    res.json(result);
  } catch (error) { next(error); }
}
