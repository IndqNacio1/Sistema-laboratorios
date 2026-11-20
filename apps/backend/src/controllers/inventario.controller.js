import { AppDataSource } from '../config/db.js';
import { InventarioSchema } from '../entities/Inventario.js';

export const getInventario = async (req, res) => {
    try {
        const inventarioRepository = AppDataSource.getRepository(InventarioSchema);
        const articulos = await inventarioRepository.find();
        res.json(articulos);
    } catch (error) {
        res.status(500).json({ message: "Error al obtener el inventario" });
    }
};

export const createInventario = async (req, res) => {
    const { articulo, unidad_medida, cantidad = '0', stockMinimo = '0', codigoBarras, clave, foto, estatus = 'activo' } = req.body || {};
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
