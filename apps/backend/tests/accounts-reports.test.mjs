import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { AppDataSource as db } from '../src/config/db.js';
import { Bitacora } from '../src/models/Bitacora.js';
import { SucursalSchema, UsuarioSchema, CuentaSchema, MovimientoFinancieroSchema, PacienteSchema, ServicioSchema, EstudioPacienteSchema, PagoSchema } from '../src/entities/Laboratorio.js';

test('cuentas, filtros de resultados y reportes con permisos reales', async (t) => {
  await db.initialize();
  const branch = randomUUID(), other = randomUUID(), admin = randomUUID(), supervisor = randomUUID(), reception = randomUUID();
  const patient = randomUUID(), service = randomUUID(), study = randomUUID(), payment = randomUUID();
  let account;
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const request = (path, { user = admin, body, ...options } = {}) => fetch(base + path, { ...options,
    headers: { ...(user ? { Authorization: 'Bearer ' + jwt.sign({ id: user }, process.env.JWT_SECRET, { expiresIn: '5m' }) } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  try {
    await db.getRepository(SucursalSchema).insert([branch, other].map((id) => ({ id, nombre: 'Diciembre ' + id, direccion: 'Temporal' })));
    await db.getRepository(UsuarioSchema).insert([{ id: admin, rol: 'administrador' }, { id: supervisor, rol: 'supervisor' }, { id: reception, rol: 'recepcion' }].map((v) => ({ ...v, sucursalId: branch, nombre: 'Temporal', correo: v.id + '@example.test', password: 'fixture' })));
    await db.getRepository(PacienteSchema).insert({ id: patient, sucursalId: branch, nombre: 'Paciente', apellidos: 'temporal' });
    await db.getRepository(ServicioSchema).insert({ id: service, nombre: 'Servicio temporal', precio: '100.00' });
    await db.getRepository(EstudioPacienteSchema).insert({ id: study, pacienteId: patient, servicioId: service, usuarioId: admin, fecha: '2026-11-25T12:00:00', estado: 'en_proceso' });
    await db.getRepository(PagoSchema).insert({ id: payment, estudioId: study, usuarioId: admin, monto: '100.00', montoRecibido: '100.00', metodoPago: 'efectivo', estado: 'pagado', fecha: '2026-12-02T12:00:00' });
    await t.test('acceso administrativo, alta con saldo cero y nombres duplicados', async () => {
      assert.equal((await request('/cuentas', { user: null })).status, 401);
      for (const user of [supervisor, reception]) {
        assert.equal((await request('/cuentas', { user })).status, 403);
        assert.equal((await request('/cuentas/movimientos', { user, method: 'POST', body: {} })).status, 403);
      }
      const response = await request('/cuentas', { method: 'POST', body: { nombre: 'Cuenta ' + branch, tipo: 'efectivo', saldo: '999.00' } });
      assert.equal(response.status, 201);
      account = await response.json();
      assert.equal(account.saldo, '0.00');
      assert.equal((await request('/cuentas', { method: 'POST', body: { nombre: account.nombre.toUpperCase(), tipo: 'banco' } })).status, 409);
    });
    await t.test('movimientos exactos, reintentos y egresos concurrentes sin saldo negativo', async () => {
      const body = { cuentaId: account.id, movimientoId: randomUUID(), tipo: 'ingreso', monto: '100.10', concepto: 'Ingreso temporal' };
      assert.equal((await request('/cuentas/movimientos', { method: 'POST', body })).status, 201);
      assert.equal((await request('/cuentas/movimientos', { method: 'POST', body })).status, 200);
      assert.equal((await request('/cuentas/movimientos', { method: 'POST', body: { ...body, monto: '100.11' } })).status, 409);
      const withdraw = () => request('/cuentas/movimientos', { method: 'POST', body: { ...body, movimientoId: randomUUID(), tipo: 'egreso', monto: '80.05', concepto: 'Egreso temporal' } });
      assert.deepEqual((await Promise.all([withdraw(), withdraw()])).map((v) => v.status).sort(), [201, 409]);
      assert.equal((await db.getRepository(CuentaSchema).findOneByOrFail({ id: account.id })).saldo, '20.05');
      const history = await (await request('/cuentas/movimientos?cuentaId=' + account.id)).json();
      assert.equal(history.total, 2);
      assert.ok(history.items.every((v) => v.usuarioId === admin));
      assert.deepEqual(history.items.map((v) => v.montoFinal).sort(), ['100.10', '20.05']);
      assert.equal((await request('/cuentas/movimientos', { method: 'POST', body: { ...body, movimientoId: randomUUID(), monto: '0.001' } })).status, 400);
    });
    await t.test('fechas inclusivas y ámbitos de sucursal; cobros por fecha del pago', async () => {
      const response = await request('/reportes/resumen?desde=2026-12-02&hasta=2026-12-02&sucursalId=' + branch);
      assert.equal(response.status, 200);
      const data = await response.json();
      assert.equal(data.estadisticas.total_estudios_realizados, 0);
      assert.equal(data.estadisticas.ingresos_totales_mxn, '100.00');
      const studies = await (await request('/reportes/resumen?desde=2026-11-25&hasta=2026-11-25&sucursalId=' + branch)).json();
      assert.equal(studies.estadisticas.estudios_pendientes, 1);
      assert.equal((await request('/reportes/resumen?sucursalId=' + other, { user: supervisor })).status, 403);
      const branches = await (await request('/reportes/filtros', { user: supervisor })).json();
      assert.deepEqual(branches.sucursales.map((v) => v.id), [branch]);
      for (const path of ['/reportes/resumen?desde=2026-02-30', '/reportes/resumen?desde=2026-12-02&hasta=2026-12-01', '/cuentas/movimientos?page=0']) assert.equal((await request(path)).status, 400);
      const list = await (await request('/solicitudes-estudios?search=' + study + '&desde=2026-11-25&hasta=2026-11-25')).json();
      assert.equal(list.total, 1);
      assert.equal((await (await request('/solicitudes-estudios?search=' + study + '&desde=2026-11-26')).json()).total, 0);
      assert.equal((await request('/solicitudes-estudios?desde=2026-02-30')).status, 400);
    });
    await t.test('bitácora aplica filtros exactos, fecha UTC y ámbito sin operadores inyectados', async () => {
      const descriptor = Object.getOwnPropertyDescriptor(Bitacora.db, 'readyState');
      const originalFind = Bitacora.find, originalCount = Bitacora.countDocuments;
      let captured;
      try {
        Object.defineProperty(Bitacora.db, 'readyState', { configurable: true, value: 1 });
        Bitacora.find = (filter) => { captured = filter; return { sort() { return this; }, skip() { return this; }, limit() { return this; }, async lean() { return []; } }; };
        Bitacora.countDocuments = async (filter) => { assert.deepEqual(filter, captured); return 0; };
        const response = await request('/reportes/bitacora?desde=2026-12-01&hasta=2026-12-02&modulo=Usuarios&usuario=' + admin, { user: supervisor });
        assert.equal(response.status, 200);
        assert.equal(captured.sucursalId, branch);
        assert.equal(captured.usuario, admin);
        assert.equal(captured.modulo, 'Usuarios');
        assert.equal(captured.fecha.$lt.toISOString(), '2026-12-03T00:00:00.000Z');
        assert.equal((await request('/reportes/bitacora?usuario[$ne]=a')).status, 400);
        assert.equal((await request('/reportes/bitacora?page=0')).status, 400);
      } finally {
        Bitacora.find = originalFind; Bitacora.countDocuments = originalCount;
        if (descriptor) Object.defineProperty(Bitacora.db, 'readyState', descriptor); else delete Bitacora.db.readyState;
      }
    });
  } finally {
    await new Promise((done) => server.close(done));
    if (account) { await db.getRepository(MovimientoFinancieroSchema).delete({ cuentaId: account.id }); await db.getRepository(CuentaSchema).delete(account.id); }
    await db.getRepository(PagoSchema).delete(payment);
    await db.getRepository(EstudioPacienteSchema).delete(study);
    await db.getRepository(PacienteSchema).delete(patient);
    await db.getRepository(ServicioSchema).delete(service);
    for (const id of [admin, supervisor, reception]) await db.getRepository(UsuarioSchema).delete(id);
    for (const id of [branch, other]) await db.getRepository(SucursalSchema).delete(id);
    await db.destroy();
  }
});
