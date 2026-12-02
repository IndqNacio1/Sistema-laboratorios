const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR ${req.method} ${req.originalUrl}]:`, err);

  // Errores de llave duplicada en PostgreSQL (ej. correo único)
  if (err?.code === "23505" || err?.driverError?.code === "23505") {
    return res.status(409).json({
      success: false,
      error: "Ya existe un registro con los datos únicos proporcionados.",
    });
  }

  // Errores de llave foránea en PostgreSQL
  if (err?.code === "23503" || err?.driverError?.code === "23503") {
    return res.status(400).json({
      success: false,
      error: "La referencia relacionada no existe o no es válida.",
    });
  }

  // Errores de tipo de dato inválido (UUID mal formado en consulta)
  if (err?.code === "22P02" || err?.driverError?.code === "22P02") {
    return res.status(400).json({
      success: false,
      error: "Formato de identificador o parámetro inválido.",
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500
      ? "Error interno del servidor. Intenta nuevamente más tarde."
      : err.message || "Solicitud inválida.";

  return res.status(statusCode).json({
    success: false,
    error: message,
  });
};

export default errorHandler;
