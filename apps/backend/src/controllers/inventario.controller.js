import { AppDataSource } from '../config/db.js';
import { InventarioSchema } from '../entities/Inventario.js';
import { pagination, searchTerm, listResponse } from '../utils/pagination.js';
import { badRequest } from '../utils/queryFilters.js';

export const getInventario = async (req, res) => {
    try {
        const inventarioRepository = AppDataSource.getRepository(InventarioSchema);
        const paging = pagination(req.query), search = searchTerm(req.query);
        if (req.query.estatus && !['activo', 'inactivo'].includes(req.query.estatus)) throw badRequest('El estado no es válido.');
        if (req.query.stockBajo !== undefined && !['true', 'false'].includes(req.query.stockBajo)) throw badRequest('El filtro de stock no es válido.');
        const query = inventarioRepository.createQueryBuilder('producto');
        if (search) query.andWhere("strpos(lower(concat_ws(' ', producto.articulo, producto.clave, producto.codigoBarras)), lower(:search)) > 0", { search });
        if (req.query.estatus) query.andWhere('producto.estatus = :estatus', { estatus: req.query.estatus });
        if (req.query.stockBajo === 'true') query.andWhere('producto.cantidad <= producto.stockMinimo');
        query.orderBy('producto.articulo', 'ASC').addOrderBy('producto.id', 'ASC');
        await listResponse(res, query, paging);
    } catch (error) {
        res.status(error.status || 500).json({ message: error.status ? error.message : 'Error al obtener el inventario' });
    }
};

export const createInventario = async (req, res) => {
    const { articulo, unidad_medida, cantidad = '0', stockMinimo = '0', codigoBarras, clave, foto, estatus = 'activo' } = req.body || {};
    if (Number(cantidad) !== 0) return res.status(400).json({ message: 'Registra las existencias mediante inventario inicial, compras o movimientos.' });
    const validQuantity = (value) => ['string', 'number'].includes(typeof value) && /^\d{1,9}(\.\d{1,3})?$/.test(String(value));
    if (typeof articulo !== 'string' || !articulo.trim() || articulo.trim().length > 150
        || typeof unidad_medida !== 'string' || !unidad_medida.trim() || unidad_medida.trim().length > 50
        || !validQuantity(cantidad) || !validQuantity(stockMinimo)
        || !['activo', 'inactivo'].includes(estatus)
        || [codigoBarras, clave].some((value) => value != null && (typeof value !== 'string' || value.length > 100))
        || (foto != null && typeof foto !== 'string')) {
        return res.status(400).json({ message: 'Revisa el nombre, unidad de medida y cantidades del insumo.' });
    }
    try {
        const inventarioRepository = AppDataSource.getRepository(InventarioSchema);
        const nuevoArticulo = inventarioRepository.create({
            articulo: articulo.trim(), unidad_medida: unidad_medida.trim(), cantidad, stockMinimo,
            codigoBarras: codigoBarras?.trim() || null, clave: clave?.trim() || null, foto, estatus,
        });
        const resultado = await inventarioRepository.save(nuevoArticulo);
        res.status(201).json(resultado);
    } catch (error) {
        if (error.code === '23505') return res.status(409).json({ message: 'El código de barras o la clave ya están registrados.' });
        res.status(500).json({ message: "Error al agregar al inventario" });
    }
};
