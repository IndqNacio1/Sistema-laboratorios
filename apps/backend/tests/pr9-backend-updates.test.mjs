import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { AppDataSource as db } from '../src/config/db.js';
import { tokenHash } from '../src/services/session.service.js';
import { SucursalSchema, UsuarioSchema, PacienteSchema, ServicioSchema, ProductoSchema } from '../src/entities/Laboratorio.js';
import errorHandler from '../src/middlewares/errorHandler.js';

test('integración selectiva PR 9: logout persistente, paginación y seguridad', async (t) => {
  await db.initialize();
  const branch = randomUUID(), other = randomUUID(), user = randomUUID(), password = randomUUID();
  const patients = [randomUUID(), randomUUID(), randomUUID()], service = randomUUID(), product = randomUUID();
  const email = user + '@example.test';
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const token = jwt.sign({ id: user }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const issued = [];
  const request = (path, { auth = token, body, ...options } = {}) => fetch(base + '/api' + path, { ...options,
    headers: { ...(auth ? { Authorization: 'Bearer ' + auth } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  try {
    await db.getRepository(SucursalSchema).insert([branch, other].map((id) => ({ id, nombre: 'PR9 nuevo ' + id, direccion: 'Temporal' })));
    await db.getRepository(UsuarioSchema).insert({ id: user, sucursalId: branch, rol: 'supervisor', nombre: 'Temporal', correo: email, password: await bcrypt.hash(password, 10) });
    await db.getRepository(PacienteSchema).insert(patients.map((id, index) => ({ id, sucursalId: index === 2 ? other : branch, nombre: branch, apellidos: 'Paciente ' + index })));
    await db.getRepository(ServicioSchema).insert({ id: service, nombre: branch, precio: '1.00' });
    await db.getRepository(ProductoSchema).insert({ id: product, articulo: branch, unidad_medida: 'ml', cantidad: '0.001', stockMinimo: '0.002' });
    await t.test('listados conservan el contrato anterior y entregan solo la página solicitada', async () => {
      const legacy = await (await request('/pacientes?search=' + branch)).json();
      assert.equal(legacy.length, 2);
      const page1 = await (await request('/pacientes?page=1&limit=1&search=' + branch)).json();
      const page2 = await (await request('/pacientes?page=2&limit=1&search=' + branch)).json();
      assert.equal(page1.total, 2); assert.equal(page1.items.length, 1);
      assert.notEqual(page1.items[0].id, page2.items[0].id);
      assert.ok([...page1.items, ...page2.items].every((v) => v.sucursalId === branch));
      assert.equal((await request('/pacientes?page=1&sucursalId=' + other)).status, 403);
      for (const path of ['/servicios', '/inventarios']) {
        const response = await (await request(path + '?page=1&limit=1&search=' + branch)).json();
        assert.equal(response.total, 1); assert.equal(response.items.length, 1);
        assert.equal((await request(path + '?limit=101')).status, 400);
        assert.equal((await request(path + '?page=1x')).status, 400);
        assert.equal((await request(path + '?search[$ne]=x')).status, 400);
      }
      const inventory = await (await request('/inventarios?page=1&stockBajo=true&search=' + branch)).json();
      assert.equal(inventory.items[0].cantidad, '0.001');
      const report = await (await request('/reportes/resumen')).json();
      assert.equal(report.estadisticas.total_pacientes, 2);
      assert.equal(report.estadisticas.alertas_stock_bajo, null);
      assert.deepEqual(report.insumos_por_resurtir, []);
    });
    await t.test('CORS admite el frontend y Electron; rechaza orígenes ajenos y JSON excesivo', async () => {
      for (const origin of ['http://localhost:5173', base]) {
        const response = await request('/health', { headers: { Origin: origin } });
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('access-control-allow-origin'), origin);
      }
      assert.equal((await request('/health', { headers: { Origin: 'https://ajeno.example.test' } })).status, 403);
      const tooBig = await request('/auth/login', { method: 'POST', body: { correo: email, password: 'a'.repeat(1024 * 1024 + 100) } });
      assert.equal(tooBig.status, 413);
    });
    await t.test('dos logins son distintos y cerrar uno sobrevive a reiniciar el pool', async () => {
      for (let i = 0; i < 2; i++) {
        const response = await request('/auth/login', { method: 'POST', body: { correo: email, password } });
        assert.equal(response.status, 200);
        issued.push((await response.json()).token);
      }
      assert.notEqual(issued[0], issued[1]);
      assert.equal((await request('/auth/logout', { method: 'POST', auth: issued[0] })).status, 200);
      await db.destroy(); await db.initialize();
      assert.equal((await request('/auth/me', { auth: issued[0] })).status, 401);
      assert.equal((await request('/auth/me', { auth: issued[1] })).status, 200);
      const [record] = await db.query('SELECT token_hash FROM laboratorio.sesiones_revocadas WHERE token_hash = $1', [tokenHash(issued[0])]);
      assert.equal(record.token_hash, tokenHash(issued[0]));
      assert.equal(record.token_hash.length, 64);
      assert.equal((await request('/auth/logout', { method: 'POST', auth: null })).status, 401);
    });
  } finally {
    await new Promise((done) => server.close(done));
    for (const value of issued) await db.query('DELETE FROM laboratorio.sesiones_revocadas WHERE token_hash = $1', [tokenHash(value)]);
    await db.getRepository(ProductoSchema).delete(product);
    await db.getRepository(ServicioSchema).delete(service);
    await db.getRepository(PacienteSchema).delete(patients);
    await db.getRepository(UsuarioSchema).delete(user);
    await db.getRepository(SucursalSchema).delete([branch, other]);
    await db.destroy();
  }
});

test('errores de PostgreSQL no exponen SQL, datos ni credenciales', () => {
  for (const [code, expected] of [['23505', 409], ['23503', 400], ['22P02', 400], ['23514', 400], ['22001', 400]]) {
    let status, data;
    const res = { status(value) { status = value; return this; }, json(value) { data = value; } };
    errorHandler({ driverError: { code }, message: 'SQL secreto' }, {}, res, () => {});
    assert.equal(status, expected);
    assert.ok(!JSON.stringify(data).includes('secreto'));
  }
});
