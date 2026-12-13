import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once, EventEmitter } from 'node:events';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { AppDataSource as db } from '../src/config/db.js';
import { Bitacora } from '../src/models/Bitacora.js';
import { registrarAuditoria } from '../src/middlewares/auditoria.js';
import { SucursalSchema, UsuarioSchema, PacienteSchema, ServicioSchema, EstudioPacienteSchema, PagoSchema, CuentaSchema, MovimientoFinancieroSchema } from '../src/entities/Laboratorio.js';

test('integración PR 9: resultados PDF, pagos, reportes y permisos', async (t) => {
  await db.initialize();
  await mkdir(resolve('tmp'), { recursive: true });
  const directory = await mkdtemp(resolve('tmp/pr9-results-'));
  const oldDirectory = process.env.RESULTS_DIR;
  const oldMode = process.env.SMTP_TEST_MODE;
  process.env.RESULTS_DIR = directory;
  process.env.SMTP_TEST_MODE = 'true';
  const a = randomUUID(), b = randomUUID(), admin = randomUUID(), operative = randomUUID(), reception = randomUUID(), supervisor = randomUUID();
  const patientA = randomUUID(), patientB = randomUUID(), service = randomUUID(), studyA = randomUUID(), studyB = randomUUID();
  const token = (id) => jwt.sign({ id, rol: 'administrador' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const request = (path, { id = operative, ...options } = {}) => fetch(base + path, {
    ...options, headers: { ...options.headers, ...(id ? { Authorization: 'Bearer ' + token(id) } : {}) },
  });
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
  const upload = (study, id = operative, content = pdf, type = 'application/pdf') => {
    const form = new FormData();
    form.append('documento', new Blob([content], { type }), 'resultado.pdf');
    return request('/solicitudes-estudios/' + study + '/upload', { id, method: 'POST', body: form });
  };
  const payment = (study = studyA) => ({
    method: 'POST', id: reception, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estudio_id: study, cuentaId: a, monto: '150.50', montoRecibido: '200.00', metodo_pago: 'efectivo', usuarioId: admin }),
  });
  try {
    await db.getRepository(SucursalSchema).insert([a, b].map((id) => ({ id, nombre: 'PR9 ' + id, direccion: 'Prueba' })));
    await db.getRepository(CuentaSchema).insert({ id: a, sucursalId: a, nombre: 'Caja PR9 ' + a, tipo: 'efectivo', saldo: '0' });
    await db.getRepository(UsuarioSchema).insert([
      { id: admin, rol: 'administrador' }, { id: operative, rol: 'operativo' }, { id: reception, rol: 'recepcion' }, { id: supervisor, rol: 'supervisor' },
    ].map((user) => ({ ...user, sucursalId: a, nombre: 'Prueba PR9', correo: user.id + '@example.test', password: 'hash-fixture' })));
    await db.getRepository(PacienteSchema).insert([{ id: patientA, sucursalId: a }, { id: patientB, sucursalId: b }].map((patient) => ({ ...patient, nombre: 'Paciente', apellidos: 'Temporal', correo: 'paciente@example.test' })));
    await db.getRepository(ServicioSchema).insert({ id: service, nombre: 'Servicio temporal', precio: '150.50' });
    await db.getRepository(EstudioPacienteSchema).insert([{ id: studyA, pacienteId: patientA }, { id: studyB, pacienteId: patientB }].map((study) => ({ ...study, servicioId: service, usuarioId: admin })));

    await t.test('autenticación y sucursal se verifican contra los datos actuales', async () => {
      for (const path of ['/pacientes', '/servicios', '/sucursales', '/pagos', '/reportes/resumen']) assert.equal((await request(path, { id: null })).status, 401);
      const patients = await (await request('/pacientes')).json();
      assert.ok(patients.every((patient) => patient.sucursalId === a));
      assert.equal((await request('/pacientes/' + patientB)).status, 403);
      assert.equal((await request('/sucursales/' + b)).status, 403);
      assert.equal((await upload(studyA, reception)).status, 403);
      assert.equal((await upload(studyB)).status, 403);
      assert.deepEqual(await readdir(directory), []);
    });
    await t.test('rechaza formato, firma y tamaño inválidos sin guardar archivos', async () => {
      assert.equal((await upload(studyA, operative, Buffer.from('texto'), 'text/plain')).status, 400);
      assert.equal((await upload(studyA, operative, Buffer.from('texto'))).status, 400);
      assert.equal((await upload(studyA, operative, Buffer.alloc(5 * 1024 * 1024 + 1))).status, 413);
      assert.deepEqual(await readdir(directory), []);
    });
    await t.test('vincula el PDF al estudio clínico y prueba la notificación en memoria', async () => {
      const response = await upload(studyA);
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.estado, 'completado');
      assert.equal(body.resultadoSubidoPor, operative);
      assert.equal(body.notificacion, 'prueba');
      const stored = await db.getRepository(EstudioPacienteSchema).findOneByOrFail({ id: studyA });
      assert.deepEqual(await readFile(resolve(directory, stored.rutaPdf)), pdf);
      const download = await request('/solicitudes-estudios/' + studyA + '/resultado');
      assert.equal(download.status, 200);
      assert.deepEqual(Buffer.from(await download.arrayBuffer()), pdf);
      assert.equal((await request('/solicitudes-estudios/' + studyB + '/resultado')).status, 403);
      assert.equal((await upload(studyA)).status, 200);
      assert.equal((await readdir(directory)).length, 1);
      await db.getRepository(EstudioPacienteSchema).update(studyB, { estado: 'cancelado' });
      assert.equal((await upload(studyB, admin)).status, 409);
      assert.equal((await readdir(directory)).length, 1);
    });
    await t.test('registra un solo pago concurrente, cambio exacto y usuario real', async () => {
      assert.equal((await request('/pagos', { ...payment(studyB), id: admin })).status, 409);
      const responses = await Promise.all([request('/pagos', payment()), request('/pagos', payment())]);
      assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409]);
      const saved = await db.getRepository(PagoSchema).findOneByOrFail({ estudioId: studyA });
      assert.equal(saved.usuarioId, reception);
      assert.equal(saved.cambioDevuelto, '49.50');
      assert.equal(saved.estado, 'pagado');
      const lookup = await request('/pagos/estudio/' + studyA, { id: reception });
      assert.equal(lookup.status, 200);
      const details = await lookup.json();
      assert.equal(details.pago.id, saved.id);
      assert.equal(details.importe, '150.50');
      assert.equal((await request('/pagos', { ...payment(), id: operative })).status, 403);
    });
    await t.test('reportes usan estudios clínicos, pagos reales y ámbito de sucursal', async () => {
      const response = await request('/reportes/resumen', { id: supervisor });
      assert.equal(response.status, 200);
      const report = (await response.json()).estadisticas;
      assert.equal(report.total_estudios_realizados, 1);
      assert.equal(report.estudios_pendientes, 0);
      assert.equal(report.ingresos_totales_mxn, '150.50');
      assert.equal((await request('/reportes/resumen', { id: reception })).status, 403);
      if (Bitacora.db.readyState !== 1) assert.equal((await request('/reportes/bitacora', { id: admin })).status, 503);
    });
    await t.test('auditoría omite credenciales y datos clínicos', async () => {
      const descriptor = Object.getOwnPropertyDescriptor(Bitacora.db, 'readyState');
      const originalCreate = Bitacora.create;
      let captured;
      try {
        Object.defineProperty(Bitacora.db, 'readyState', { value: 1, configurable: true });
        Bitacora.create = async (record) => { captured = record; };
        const response = new EventEmitter();
        response.statusCode = 201;
        registrarAuditoria('Usuarios')({ user: { id: admin, sucursalId: a }, method: 'POST', params: {}, body: { password: 'secreto', resultado: 'privado' } }, response, () => {});
        response.emit('finish');
        assert.equal(captured.usuario, admin);
        assert.deepEqual(captured.detalles, { recursoId: null, codigo: 201 });
      } finally {
        Bitacora.create = originalCreate;
        if (descriptor) Object.defineProperty(Bitacora.db, 'readyState', descriptor);
        else delete Bitacora.db.readyState;
      }
    });
  } finally {
    await db.getRepository(MovimientoFinancieroSchema).delete({ cuentaId: a });
    await db.getRepository(PagoSchema).delete({ estudioId: studyA });
    await db.getRepository(CuentaSchema).delete(a);
    await db.getRepository(EstudioPacienteSchema).delete([studyA, studyB]);
    await db.getRepository(PacienteSchema).delete([patientA, patientB]);
    await db.getRepository(ServicioSchema).delete(service);
    await db.getRepository(UsuarioSchema).delete([admin, operative, reception, supervisor]);
    await db.getRepository(SucursalSchema).delete([a, b]);
    await new Promise((resolve) => server.close(resolve));
    await db.destroy();
    if (!directory.startsWith(resolve('tmp') + sep)) throw new Error('Directorio temporal fuera del workspace');
    await rm(directory, { recursive: true, force: true });
    if (oldDirectory === undefined) delete process.env.RESULTS_DIR; else process.env.RESULTS_DIR = oldDirectory;
    if (oldMode === undefined) delete process.env.SMTP_TEST_MODE; else process.env.SMTP_TEST_MODE = oldMode;
  }
});
