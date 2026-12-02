export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const code = error.code || error.driverError?.code;
  const databaseErrors = {
    '23505': [409, 'Ya existe un registro con esos datos únicos.'],
    '23503': [400, 'La referencia relacionada no existe o sigue en uso.'],
    '22P02': [400, 'El identificador o parámetro no tiene un formato válido.'],
    '23514': [400, 'Los datos no cumplen las reglas del registro.'],
    '22001': [400, 'Uno de los campos supera la longitud permitida.'],
  };
  if (databaseErrors[code]) {
    const [status, message] = databaseErrors[code];
    return res.status(status).json({ message });
  }
  const status = code === 'LIMIT_FILE_SIZE' ? 413 : error.status || error.statusCode || 500;
  res.status(status).json({ message: status >= 500 ? 'No se pudo completar la operación.' : error.message });
}
