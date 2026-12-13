import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { AppDataSource as db } from '../src/config/db.js';
import { Bitacora } from '../src/models/Bitacora.js';
import { SucursalSchema, UsuarioSchema, PacienteSchema } from '../src/entities/Laboratorio.js';

test('auditoría persistida en MongoDB real, permisos, filtros y privacidad', { skip: !process.env.TEST_MONGO_URI }, async () => {
  const databaseName = 'laboratorio_pruebas_' + randomUUID().replaceAll('-', '');
  const branch = randomUUID(), foreignBranch = randomUUID(), admin = randomUUID(), supervisor = randomUUID();
  let server, patientId;
  try {
    await db.initialize();
    await mongoose.connect(process.env.TEST_MONGO_URI, { dbName: databaseName, serverSelectionTimeoutMS: 5000 });
    await Bitacora.init();
    await db.getRepository(SucursalSchema).insert([branch, foreignBranch].map((id) => ({ id, nombre: 'Auditoría ' + id, direccion: 'Temporal' })));
    await db.getRepository(UsuarioSchema).insert([{ id: admin, rol: 'administrador' }, { id: supervisor, rol: 'supervisor' }].map((v) => ({ ...v, sucursalId: branch, nombre: 'Temporal', correo: v.id + '@example.test', password: 'fixture' })));
    server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port + '/api';
    const request = (path, user, options = {}) => fetch(base + path, { ...options, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + jwt.sign({ id: user }, process.env.JWT_SECRET, { expiresIn: '5m' }) } });
    const response = await request('/pacientes', admin, { method: 'POST', body: JSON.stringify({ nombre: 'Paciente', apellidos: 'Auditoría', sucursalId: branch, password: 'dato-que-no-debe-registrarse' }) });
    assert.equal(response.status, 201);
    patientId = (await response.json()).id;
    for (let i = 0; i < 30 && !await Bitacora.exists({ usuario: admin, modulo: 'Pacientes' }); i++) await new Promise((done) => setTimeout(done, 100));
    const record = await Bitacora.findOne({ usuario: admin, modulo: 'Pacientes' }).lean();
    assert.ok(record); assert.equal(record.accion, 'POST'); assert.equal(record.sucursalId, branch);
    assert.ok(!JSON.stringify(record).includes('dato-que-no-debe-registrarse'));
    assert.ok(!JSON.stringify(record).includes('apellidos'));
    await Bitacora.create({ usuario: randomUUID(), sucursalId: foreignBranch, modulo: 'Pacientes', accion: 'POST', detalles: { codigo: 201 } });
    const result = await request('/reportes/bitacora?modulo=Pacientes', supervisor);
    const data = await result.json(); assert.equal(result.status, 200); assert.equal(data.total, 1);
    assert.ok(data.items.every((v) => v.sucursalId === branch));
    const health = await request('/reportes/estado', admin); assert.equal((await health.json()).mongo, true);
    assert.equal((await request('/reportes/estado', supervisor)).status, 403);
  } finally {
    if (server) await new Promise((done) => server.close(done));
    if (db.isInitialized) {
      if (patientId) await db.getRepository(PacienteSchema).delete(patientId);
      await db.getRepository(UsuarioSchema).delete([admin, supervisor]);
      await db.getRepository(SucursalSchema).delete([branch, foreignBranch]);
      await db.destroy();
    }
    if (mongoose.connection.readyState === 1) {
      if (!/^laboratorio_pruebas_[a-f0-9]{32}$/.test(databaseName) || mongoose.connection.name !== databaseName) throw new Error('Base de prueba inesperada');
      await mongoose.connection.dropDatabase();
    }
    await mongoose.disconnect();
  }
});
