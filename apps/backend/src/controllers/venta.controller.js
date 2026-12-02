import { AppDataSource } from "../config/db.js";
import { VentaSchema } from "../entities/Venta.js";
import { aplicarFiltroSucursal, resolverSucursalEscritura } from "../utils/sucursalScope.js";
import { obtenerPaginacion } from "../middlewares/validacion.middleware.js";

export const getVentas = async (req, res, next) => {
  try {
    const { page, limit, skip } = obtenerPaginacion(req.query);
    const where = aplicarFiltroSucursal(req, {
      ...(req.query.estado_pago ? { estado_pago: req.query.estado_pago.trim() } : {}),
    });

    const ventaRepository = AppDataSource.getRepository(VentaSchema);
    const [ventas, total] = await ventaRepository.findAndCount({
      where,
      skip,
      take: limit,
      order: { created_at: "DESC" },
    });

    res.status(200).json({
      success: true,
      data: ventas,
      meta: {
        totalItems: total,
        itemCount: ventas.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createVenta = async (req, res, next) => {
  try {
    const { paciente_id, usuario_id, total, estado_pago } = req.body;

    if (total === undefined || isNaN(Number(total)) || Number(total) < 0) {
      return res.status(400).json({
        success: false,
        error: "El campo total es obligatorio y debe ser un número mayor o igual a 0.",
      });
    }

    const actor = req.usuario || req.user;
    const ventaRepository = AppDataSource.getRepository(VentaSchema);
    const nuevaVenta = ventaRepository.create({
      paciente_id: paciente_id || null,
      usuario_id: usuario_id || actor?.id || null,
      sucursal_id: resolverSucursalEscritura(req),
      total: Number(total),
      estado_pago: estado_pago?.trim() || "pagado",
    });

    const resultado = await ventaRepository.save(nuevaVenta);
    res.status(201).json(resultado);
  } catch (error) {
    next(error);
  }
};
