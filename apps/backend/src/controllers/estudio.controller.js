import fs from "fs";
import { ILike } from "typeorm";
import { AppDataSource } from "../config/db.js";
import { EstudioSchema } from "../entities/Estudio.js";
import { aplicarFiltroSucursal, resolverSucursalEscritura } from "../utils/sucursalScope.js";
import { obtenerPaginacion } from "../middlewares/validacion.middleware.js";

export const getEstudios = async (req, res, next) => {
  try {
    const { page, limit, skip } = obtenerPaginacion(req.query);
    const { estatus, search } = req.query;
    const baseScope = aplicarFiltroSucursal(req, {
      ...(estatus ? { estatus: estatus.trim() } : {}),
    });

    const where = search?.trim()
      ? [
          { ...baseScope, nombre: ILike(`%${search.trim()}%`) },
          { ...baseScope, codigo: ILike(`%${search.trim()}%`) },
        ]
      : baseScope;

    const estudioRepository = AppDataSource.getRepository(EstudioSchema);
    const [estudios, total] = await estudioRepository.findAndCount({
      where,
      skip,
      take: limit,
      order: { created_at: "DESC" },
    });

    res.status(200).json({
      success: true,
      data: estudios,
      meta: {
        totalItems: total,
        itemCount: estudios.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getEstudioById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const where = aplicarFiltroSucursal(req, { id });
    const estudioRepository = AppDataSource.getRepository(EstudioSchema);
    const estudio = await estudioRepository.findOne({ where });

    if (!estudio) {
      return res.status(404).json({ success: false, error: "Estudio no encontrado." });
    }

    res.status(200).json({ success: true, data: estudio });
  } catch (error) {
    next(error);
  }
};

export const createEstudio = async (req, res, next) => {
  try {
    const { codigo, nombre, descripcion, precio } = req.body;

    if (!nombre?.trim() || precio === undefined || isNaN(Number(precio)) || Number(precio) < 0) {
      return res.status(400).json({
        success: false,
        error: "Los campos nombre y precio (numérico >= 0) son obligatorios.",
      });
    }

    const estudioRepository = AppDataSource.getRepository(EstudioSchema);
    const nuevoEstudio = estudioRepository.create({
      codigo: codigo?.trim() || `EST-${Date.now()}`,
      nombre: nombre.trim(),
      descripcion: descripcion?.trim() || null,
      precio: Number(precio),
      estatus: "Pendiente",
      sucursal_id: resolverSucursalEscritura(req),
    });

    const resultado = await estudioRepository.save(nuevoEstudio);
    res.status(201).json(resultado);
  } catch (error) {
    next(error);
  }
};

export const subirResultadoEstudio = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({ success: false, error: "No se subió ningún archivo PDF." });
    }

    const where = aplicarFiltroSucursal(req, { id });
    const estudioRepository = AppDataSource.getRepository(EstudioSchema);
    const estudio = await estudioRepository.findOne({ where });

    if (!estudio) {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({ success: false, error: "El estudio indicado no existe o no pertenece a tu sucursal." });
    }

    estudio.ruta_pdf = req.file.path;
    estudio.estatus = "Completado";

    const actualizado = await estudioRepository.save(estudio);

    res.status(200).json({
      success: true,
      message: "Archivo subido y vinculado correctamente al expediente",
      estudio: actualizado,
      archivo: {
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
      },
    });
  } catch (error) {
    next(error);
  }
};
