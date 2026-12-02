const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const validarUUIDParam = (paramName = "id") => (req, res, next) => {
  const valor = req.params[paramName];
  if (!valor || !UUID_REGEX.test(valor)) {
    return res.status(400).json({
      success: false,
      error: `El parámetro '${paramName}' no tiene un formato UUID válido.`,
    });
  }
  next();
};

export const obtenerPaginacion = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};
