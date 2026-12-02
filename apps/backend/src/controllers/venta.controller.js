import { AppDataSource } from '../config/db.js';
import { VentaSchema } from '../entities/Venta.js';
import { pagination, listResponse } from '../utils/pagination.js';

export const getVentas = async (req, res) => {
    try {
        const ventaRepository = AppDataSource.getRepository(VentaSchema);
        const paging = pagination(req.query);
        await listResponse(res, ventaRepository.createQueryBuilder('venta').orderBy('venta.created_at', 'DESC').addOrderBy('venta.id', 'DESC'), paging);
    } catch (error) {
        res.status(error.status || 500).json({ message: error.status ? error.message : 'Error al obtener las ventas' });
    }
};

export const createVenta = async (req, res) => {
    const { total, estado = 'pagado' } = req.body || {};
    if (!['string', 'number'].includes(typeof total) || !/^\d{1,8}(\.\d{1,2})?$/.test(String(total))
        || !['pagado', 'pendiente', 'cancelado'].includes(estado)) return res.status(400).json({ message: 'Revisa el importe y estado de la venta.' });
    try {
        const ventaRepository = AppDataSource.getRepository(VentaSchema);
        const nuevaVenta = ventaRepository.create({ total: String(total), estado });
        const resultado = await ventaRepository.save(nuevaVenta);
        res.status(201).json(resultado);
    } catch (error) {
        res.status(500).json({ message: "Error al registrar la venta" });
    }
};
