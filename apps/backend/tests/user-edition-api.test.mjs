import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { AppDataSource } from '../src/config/db.js';
import { UsuarioSchema, SucursalSchema } from '../src/entities/Laboratorio.js';

test('edición de usuarios, concurrencia y bloqueo de cuentas inactivas', async (t) => {
  await AppDataSource.initialize();
  const users = AppDataSource.getRepository(UsuarioSchema);
  const branches = AppDataSource.getRepository(SucursalSchema);
  const adminId = randomUUID(), targetId = randomUUID(), branchId = randomUUID(), destinationId = randomUUID();
  const hash = 'hash-de-prueba-sin-cambios';
  const token = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const update = (body, actor = adminId) => fetch(base + '/usuarios/' + targetId, {
    method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token(actor) },
    body: JSON.stringify(body),
  });
  const form = async () => JSON.parse(JSON.stringify(await users.findOneByOrFail({ id: targetId })));
  try {
    await branches.insert([branchId, destinationId].map((id) => ({ id, nombre: 'Edición ' + id, direccion: 'Prueba temporal' })));
    await users.insert([
      { id: adminId, rol: 'administrador', nombre: 'Administrador' },
      { id: targetId, rol: 'recepcion', nombre: 'Usuario' },
    ].map((user) => ({ ...user, sucursalId: branchId, correo: user.id + '@example.test', password: hash })));

    await t.test('solo administrador edita y conserva contraseña e identidad', async () => {
      const old = await form();
      assert.equal((await update(old, targetId)).status, 403);
      const response = await update({ ...old, nombre: 'Nombre editado', apellidos: 'Prueba', rol: 'operativo', sucursalId: destinationId, password: 'ignorado' });
      assert.equal(response.status, 200);
      const saved = await response.json();
      assert.equal(saved.id, targetId);
      assert.equal(saved.sucursalId, destinationId);
      assert.equal(saved.rol, 'operativo');
      assert.equal(saved.password, undefined);
      const [{ contrasena_hash }] = await AppDataSource.query('SELECT contrasena_hash FROM laboratorio.usuarios WHERE id = $1', [targetId]);
      assert.equal(contrasena_hash, hash);
      assert.equal((await update(old)).status, 409);
    });
    await t.test('rechaza correo duplicado y sucursal de destino inactiva', async () => {
      const current = await form();
      assert.equal((await update({ ...current, correo: adminId + '@example.test' })).status, 409);
      await branches.update(branchId, { estatus: 'inactivo' });
      assert.equal((await update({ ...current, sucursalId: branchId })).status, 403);
      await branches.update(branchId, { estatus: 'activo' });
      await branches.update(destinationId, { estatus: 'inactivo' });
      await users.update(targetId, { sucursalId: branchId });
      assert.equal((await update({ ...await form(), sucursalId: destinationId })).status, 400);
      await branches.update(destinationId, { estatus: 'activo' });
    });
    await t.test('desactivar invalida una sesión emitida y activar permite volver a consultar', async () => {
      const auth = token(targetId);
      const response = await update({ ...await form(), estatus: 'inactivo' });
      assert.equal(response.status, 200);
      const me = () => fetch(base + '/auth/me', { headers: { Authorization: 'Bearer ' + auth } });
      assert.equal((await me()).status, 401);
      assert.equal((await update({ ...await form(), estatus: 'activo' })).status, 200);
      assert.equal((await me()).status, 200);
      assert.equal(await users.countBy({ id: targetId }), 1);
    });
  } finally {
    await users.delete([adminId, targetId]);
    await branches.delete([branchId, destinationId]);
    await new Promise((resolve) => server.close(resolve));
    await AppDataSource.destroy();
  }
});
