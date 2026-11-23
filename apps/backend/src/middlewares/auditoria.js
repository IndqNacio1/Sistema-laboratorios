import { Bitacora } from '../models/Bitacora.js';

export const registrarAuditoria = (modulo) => (req, res, next) => {
  res.once('finish', () => {
    if (!req.user || res.statusCode >= 400 || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return;
    if (Bitacora.db.readyState !== 1) return;
    Bitacora.create({
      usuario: req.user.id, sucursalId: req.user.sucursalId,
      accion: req.method, modulo,
      detalles: { recursoId: req.params.id || null, codigo: res.statusCode },
    }).catch(() => console.warn('No se pudo registrar un evento de auditoría.'));
  });
  next();
};
