import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../src/config/db.js';
import { SucursalSchema, UsuarioSchema } from '../src/entities/Laboratorio.js';

export async function createAdminSession() {
  const branchId = randomUUID(), userId = randomUUID();
  await AppDataSource.getRepository(SucursalSchema).insert({ id: branchId, nombre: 'Sesión temporal ' + branchId, direccion: 'Pruebas' });
  await AppDataSource.getRepository(UsuarioSchema).insert({ id: userId, sucursalId: branchId, nombre: 'Admin temporal', correo: userId + '@example.test', password: 'hash-temporal', rol: 'administrador' });
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return {
    fetch: (url, options = {}) => fetch(url, { ...options, headers: { ...options.headers, Authorization: 'Bearer ' + token } }),
    remove: async () => {
      await AppDataSource.getRepository(UsuarioSchema).delete(userId);
      await AppDataSource.getRepository(SucursalSchema).delete(branchId);
    },
  };
}
