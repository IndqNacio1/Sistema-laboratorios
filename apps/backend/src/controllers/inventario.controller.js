import { ILike } from "typeorm";
import { AppDataSource } from "../config/db.js";
import { InventarioSchema } from "../entities/Inventario.js";
import { aplicarFiltroSucursal, resolverSucursalEscritura } from "../utils/sucursalScope.js";
import { obtenerPaginacion } from "../middlewares/validacion.middleware.js";

export const getInventario = async (req, res, next) => {
  try {
    const { page, limit, skip } = obtenerPaginacion(req.query);
    const search = req.query.search?.trim();
    const where = aplicarFiltroSucursal(req, {
      ...(search ? { nombre_item: ILike(`%${search}%`) } : {}),
    });

    const inventarioRepository = AppDataSource.getRepository(InventarioSchema);
    const [articulos, total] = await inventarioRepository.findAndCount({
      where,
      skip,
      take: limit,
      order: { created_at: "DESC" },
    });

    res.status(200).json({
      success: true,
      data: articulos,
      meta: {
        totalItems: total,
        itemCount: articulos.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createInventario = async (req, res, next) => {
  try {
    const nombre = (req.body.nombre_item || req.body.articulo)?.trim();
    const { cantidad, unidad_medida, fecha_caducidad } = req.body;

    if (!nombre || cantidad === undefined || isNaN(Number(cantidad)) || Number(cantidad) < 0 || !unidad_medida?.trim()) {
      return res.status(400).json({
        success: false,
        error: "Los campos nombre_item, cantidad (>= 0) y unidad_medida son obligatorios.",
      });
    }

    const inventarioRepository = AppDataSource.getRepository(InventarioSchema);
    const nuevoArticulo = inventarioRepository.create({
      nombre_item: nombre,
      cantidad: parseInt(cantidad, 10),
      unidad_medida: unidad_medida.trim(),
      fecha_caducidad: fecha_caducidad || null,
      sucursal_id: resolverSucursalEscritura(req),
    });

    const resultado = await inventarioRepository.save(nuevoArticulo);
    res.status(201).json(resultado);
  } catch (error) {
    next(error);
  }
};
