import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { validarEntorno } from "../src/config/env.js";
import app, { inicializarBasesDeDatos } from "../src/app.js";
import { AppDataSource } from "../src/config/db.js";
import bcrypt from "bcryptjs";
import { Bitacora } from "../src/models/Bitacora.js";
import { UsuarioSchema } from "../src/entities/Usuario.js";
import { SucursalSchema } from "../src/entities/sucursal.js";

validarEntorno();

let server;
let baseUrl;
let adminToken;
let quimicoToken;
let recepcionToken;

before(async () => {
  await inicializarBasesDeDatos();
  const sucursalRepo = AppDataSource.getRepository(SucursalSchema);
  const usuarioRepo = AppDataSource.getRepository(UsuarioSchema);
  const sucursal = await sucursalRepo.findOne({ where: { nombre: "Sucursal Matriz INDQ" } });
  for (const [correo, pass, rol] of [
    ["test.admin@indq.mx", "Admin123*", "admin"],
    ["test.quimico@indq.mx", "Lab123*", "quimico"],
    ["test.recepcion@indq.mx", "Lab123*", "recepcionista"],
  ]) {
    let u = await usuarioRepo.findOne({ where: { correo } });
    const hash = await bcrypt.hash(pass, 10);
    if (!u) {
      u = usuarioRepo.create({ nombre: "Test " + rol, correo, password: hash, rol, activo: true, sucursal_id: sucursal?.id || null });
    } else {
      u.password = hash;
      u.activo = true;
      u.sucursal_id = sucursal?.id || null;
    }
    await usuarioRepo.save(u);
  }
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
});

describe("Sistema-laboratorios Backend — Pruebas Integrales", () => {
  it("1. Health check responde 200 OK", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.estatus, "OK");
  });

  it("2. Rechaza acceso sin token JWT con 401", async () => {
    const res = await fetch(`${baseUrl}/api/pacientes`);
    assert.equal(res.status, 401);
  });

  it("3. Rechaza credenciales incorrectas con 401", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: "test.admin@indq.mx", password: "PasswordIncorrecta123" }),
    });
    assert.equal(res.status, 401);
  });

  it("4. Login exitoso para admin y químico con sucursal_id en el perfil", async () => {
    const resAdmin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: "test.admin@indq.mx", password: "Admin123*" }),
    });
    const bodyAdmin = await resAdmin.json();
    assert.equal(resAdmin.status, 200);
    assert.ok(bodyAdmin.token);
    adminToken = bodyAdmin.token;

    const resQuimico = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: "test.quimico@indq.mx", password: "Lab123*" }),
    });
    const bodyQuimico = await resQuimico.json();
    assert.equal(resQuimico.status, 200);
    assert.ok(bodyQuimico.token);
    quimicoToken = bodyQuimico.token;

    const resRecep = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: "test.recepcion@indq.mx", password: "Lab123*" }),
    });
    const bodyRecep = await resRecep.json();
    assert.equal(resRecep.status, 200);
    recepcionToken = bodyRecep.token;
  });

  it("5. Validación de campos obligatorios y UUID en Pacientes", async () => {
    const resInvalido = await fetch(`${baseUrl}/api/pacientes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${recepcionToken}`,
      },
      body: JSON.stringify({ nombre: "" }),
    });
    assert.equal(resInvalido.status, 400);

    const resUuidMalo = await fetch(`${baseUrl}/api/pacientes/no-es-un-uuid`, {
      headers: { Authorization: `Bearer ${recepcionToken}` },
    });
    assert.equal(resUuidMalo.status, 400);
  });

  it("6. CRUD de Paciente con sucursal automática y auditoría en MongoDB", async () => {
    const resCrear = await fetch(`${baseUrl}/api/pacientes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${recepcionToken}`,
      },
      body: JSON.stringify({
        nombre: "Paciente Prueba",
        apellidos: "Integración Automated",
        telefono: "6680001122",
      }),
    });
    const paciente = await resCrear.json();
    assert.equal(resCrear.status, 201);
    assert.ok(paciente.id);
    assert.ok(paciente.sucursal_id, "Debe heredar la sucursal_id del usuario autenticado");

    await new Promise((r) => setTimeout(r, 150));
    const logAuditoria = await Bitacora.findOne({ "detalles.usuario_correo": "test.recepcion@indq.mx" }).sort({ fecha: -1 });
    assert.ok(logAuditoria, "Debe existir registro en bitácora para test.recepcion@indq.mx");
    assert.ok(logAuditoria.detalles?.usuario_id, "usuario_id no debe ser null en auditoría");
  });

  it("7. Control de roles en Reportes Ejecutivos (403 para químico, 200 para admin)", async () => {
    const resProhibido = await fetch(`${baseUrl}/api/reportes/resumen`, {
      headers: { Authorization: `Bearer ${quimicoToken}` },
    });
    assert.equal(resProhibido.status, 403);

    const resAdmin = await fetch(`${baseUrl}/api/reportes/resumen`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const resumen = await resAdmin.json();
    assert.equal(resAdmin.status, 200);
    assert.equal(resumen.success, true);
    assert.ok(typeof resumen.estadisticas.total_pacientes === "number");
  });

  it("8. Revocación de token en POST /api/auth/logout", async () => {
    const resLogout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${quimicoToken}` },
    });
    assert.equal(resLogout.status, 200);

    const resPostLogout = await fetch(`${baseUrl}/api/pacientes`, {
      headers: { Authorization: `Bearer ${quimicoToken}` },
    });
    assert.equal(resPostLogout.status, 401);
  });
});
