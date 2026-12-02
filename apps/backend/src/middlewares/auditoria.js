import { Bitacora } from '../models/Bitacora.js';

export const registrarAuditoria = (modulo) => (req, res, next) => {
  res.once('finish', () => {
    const readReport = req.method === 'GET' && modulo === 'Reportes Financieros';
    if (!req.user || res.statusCode < 200 || res.statusCode >= 300 || (!readReport && !['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method))) return;
    if (Bitacora.db.readyState !== 1) return;
    Bitacora.create({
      usuario: req.user.id, sucursalId: req.user.sucursalId,
      accion: req.method, modulo,
      detalles: { recursoId: req.params.id || null, codigo: res.statusCode,
        ...(req.originalUrl ? { ruta: req.originalUrl.split('?')[0] } : {}) },
    }).catch(() => console.warn('No se pudo registrar un evento de auditoría.'));
  });
  next();
};
