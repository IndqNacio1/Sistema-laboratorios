import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { AppDataSource } from '../src/config/db.js';
import { MovimientoInventarioSchema, ProductoSchema, SucursalSchema, UsuarioSchema } from '../src/entities/Laboratorio.js';

test('movimientos de inventario con permisos, historial y existencias en PostgreSQL', async (t) => {
  await AppDataSource.initialize();
  const products = AppDataSource.getRepository(ProductoSchema);
  const movements = AppDataSource.getRepository(MovimientoInventarioSchema);
  const users = AppDataSource.getRepository(UsuarioSchema);
  const branches = AppDataSource.getRepository(SucursalSchema);
  const productoId = randomUUID();
  const supervisorId = randomUUID();
  const operativeId = randomUUID();
  const branchId = randomUUID();
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api/inventarios';
  const token = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const send = (path = '', body, id = supervisorId) => fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(id ? { Authorization: 'Bearer ' + token(id) } : {}) },
    body: JSON.stringify(body),
  });
  const entry = { solicitudId: randomUUID(), productoId, tipo: 'entrada', cantidad: '0.250', motivo: 'Recepción de material' };
  try {
    await branches.insert({ id: branchId, nombre: 'Inventario ' + branchId, direccion: 'Temporal' });
    await users.insert([
      { id: supervisorId, nombre: 'Supervisor', apellidos: 'Temporal', rol: 'supervisor' },
      { id: operativeId, nombre: 'Operativo', rol: 'operativo' },
    ].map((user) => ({ ...user, sucursalId: branchId, correo: user.id + '@example.test', password: 'hash-fixture' })));
    await products.insert({ id: productoId, articulo: 'Insumo de prueba', unidad_medida: 'mL', cantidad: '1.000', stockMinimo: '0' });

    await t.test('operativo consulta existencias y la gestión requiere autorización', async () => {
      assert.equal((await send('/movimientos', undefined, null)).status, 401);
      assert.equal((await send('/movimientos', entry, operativeId)).status, 403);
      assert.equal((await send('/movimientos', undefined, operativeId)).status, 403);
      assert.equal((await send('', undefined, operativeId)).status, 200);
      assert.equal((await send('', { articulo: '  ', unidad_medida: 'piezas', stockMinimo: 1 })).status, 400);
      assert.equal((await send('', { articulo: 'No se registra', unidad_medida: 'piezas', stockMinimo: -1 })).status, 400);
    });
    await t.test('una entrada actualiza las existencias y el reintento conserva un solo registro', async () => {
      const responses = await Promise.all([send('/movimientos', entry), send('/movimientos', entry)]);
      assert.deepEqual(responses.map((response) => response.status).sort(), [200, 201]);
      assert.equal((await products.findOneByOrFail({ id: productoId })).cantidad, '1.250');
      assert.equal(await movements.countBy({ productoId }), 1);
      assert.equal((await movements.findOneByOrFail({ id: entry.solicitudId })).usuarioId, supervisorId);
      assert.equal((await send('/movimientos', { ...entry, cantidad: '0.500' })).status, 409);
    });
    await t.test('dos salidas simultáneas no pueden dejar existencias negativas', async () => {
      const output = { ...entry, tipo: 'salida', cantidad: '1.000', motivo: 'Uso en laboratorio' };
      const responses = await Promise.all([
        send('/movimientos', { ...output, solicitudId: randomUUID() }),
        send('/movimientos', { ...output, solicitudId: randomUUID() }),
      ]);
      assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409]);
      assert.equal((await products.findOneByOrFail({ id: productoId })).cantidad, '0.250');
      assert.equal(await movements.countBy({ productoId }), 2);
    });
    await t.test('combina filtros por insumo, tipo y fecha y muestra el responsable', async () => {
      const [{ fecha }] = await AppDataSource.query(
        'SELECT fecha::date::text AS fecha FROM laboratorio.movimientos_inventario WHERE id = $1', [entry.solicitudId],
      );
      const response = await send('/movimientos?productoId=' + productoId + '&tipo=entrada&desde=' + fecha + '&hasta=' + fecha);
      assert.equal(response.status, 200);
      const data = await response.json();
      assert.equal(data.items.length, 1);
      assert.equal(data.items[0].id, entry.solicitudId);
      assert.equal(data.items[0].cantidad, '0.250');
      assert.equal(data.items[0].responsable, 'Supervisor Temporal');
      assert.equal((await send('/movimientos?desde=2026-02-30')).status, 400);
      assert.equal((await send('/movimientos?desde=2026-11-12&hasta=2026-11-11')).status, 400);
    });
  } finally {
    await movements.delete({ productoId });
    await products.delete(productoId);
    await users.delete([supervisorId, operativeId]);
    await branches.delete(branchId);
    await new Promise((resolve) => server.close(resolve));
    await AppDataSource.destroy();
  }
});
