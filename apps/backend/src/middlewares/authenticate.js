import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/db.js';
import { UsuarioSchema, SucursalSchema } from '../entities/Laboratorio.js';
import { sessionRevoked } from '../services/session.service.js';

export async function authenticate(req, res, next) {
  const header = req.get('authorization');
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ message: 'Inicia sesion para continuar.' });
  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!Number.isFinite(payload.exp)) throw new Error('Token sin vencimiento');
    if (typeof payload.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.id)) throw new Error('Token no valido');
  } catch {
    return res.status(401).json({ message: 'La sesion no es valida o ha expirado.' });
  }
  try {
    if (await sessionRevoked(header.slice(7))) return res.status(401).json({ message: 'La sesión fue cerrada. Inicia sesión nuevamente.' });
    const user = await AppDataSource.getRepository(UsuarioSchema).findOneBy({ id: payload.id });
    if (!user || user.estatus !== 'activo') return res.status(401).json({ message: 'La cuenta no esta disponible.' });
    if ((payload.sv ?? 0) !== user.sesionVersion) return res.status(401).json({ message: 'Inicia sesión con tu contraseña actual.' });
    const branch = await AppDataSource.getRepository(SucursalSchema).findOneBy({ id: user.sucursalId });
    if (!branch || branch.estatus !== 'activo' || (branch.expiresAt && new Date(branch.expiresAt) <= new Date())) {
      return res.status(403).json({ message: 'Tu sucursal no está disponible.' });
    }
    req.user = user;
    req.sessionToken = header.slice(7);
    req.sessionExpires = payload.exp;
    next();
  } catch {
    res.status(503).json({ message: 'No se pudo verificar la sesion.' });
  }
}
