export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : error.status || error.statusCode || 500;
  res.status(status).json({ message: status === 500 ? 'No se pudo completar la operación.' : error.message });
}
