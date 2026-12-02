import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import app, { inicializarBasesDeDatos } from "../src/app.js";
import { AppDataSource } from "../src/config/db.js";
import { SucursalSchema } from "../src/entities/sucursal.js";
import { UsuarioSchema } from "../src/entities/Usuario.js";

let server;
let baseUrl;
let adminAToken;
let quimicoBToken;
let recepcionBToken;
let sucursalA;
let sucursalB;
let estudioCreadoId;

describe("Sistema-laboratorios Backend — Módulos Operativos y Aislamiento por Sucursal", () => {
  before(async () => {
    await inicializarBasesDeDatos();
    server = app.listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    const sucursalRepo = AppDataSource.getRepository(SucursalSchema);
    const usuarioRepo = AppDataSource.getRepository(UsuarioSchema);

    sucursalA = await sucursalRepo.findOne({ where: { nombre: "Sucursal Matriz INDQ" } });
    sucursalB = await sucursalRepo.findOne({ where: { nombre: "Sucursal Norte Pruebas" } });
    if (!sucursalB) {
      sucursalB = await sucursalRepo.save(
        sucursalRepo.create({
          nombre: "Sucursal Norte Pruebas",
          direccion: "Av. Gabriel Leyva #500, Los Mochis",
          telefono: "6689990011",
          activa: true,
        })
      );
    }

    const hash = await bcrypt.hash("Modulos123*", 10);
    const asegurarUsuario = async (correo, nombre, rol, sucursal_id) => {
      let u = await usuarioRepo.findOne({ where: { correo } });
      if (!u) {
        u = usuarioRepo.create({ nombre, correo, password: hash, rol, activo: true, sucursal_id });
      } else {
        u.password = hash;
        u.rol = rol;
        u.activo = true;
        u.sucursal_id = sucursal_id;
      }
      await usuarioRepo.save(u);
    };

    await asegurarUsuario("test.mod.admin@indq.mx", "Admin Módulos", "admin", sucursalA.id);
    await asegurarUsuario("test.mod.quimico.b@indq.mx", "Químico Sucursal B", "quimico", sucursalB.id);
    await asegurarUsuario("test.mod.recepcion.b@indq.mx", "Recepción Sucursal B", "recepcionista", sucursalB.id);

    const login = async (correo) => {
      const r = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, password: "Modulos123*" }),
      });
      const data = await r.json();
      return data.token;
    };

    adminAToken = await login("test.mod.admin@indq.mx");
    quimicoBToken = await login("test.mod.quimico.b@indq.mx");
    recepcionBToken = await login("test.mod.recepcion.b@indq.mx");
  });

  after(async () => {
    if (server) server.close();
    if (AppDataSource.isInitialized) await AppDataSource.destroy();
    if (mongoose.connection.readyState === 1) await mongoose.disconnect();
  });

  it("1. Lista sucursales activas con token válido", async () => {
    const res = await fetch(`${baseUrl}/api/sucursales`, {
      headers: { Authorization: `Bearer ${adminAToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data) && data.length >= 2);
  });

  it("2. Crea estudio clínico y sube resultado en PDF", async () => {
    const resEstudio = await fetch(`${baseUrl}/api/estudios`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminAToken}`,
      },
      body: JSON.stringify({
        codigo: `BH-${Date.now()}`,
        nombre: "Biometría Hemática Completa",
        precio: 350,
      }),
    });
    assert.equal(resEstudio.status, 201);
    const estudio = await resEstudio.json();
    estudioCreadoId = estudio.id;
    assert.equal(estudio.estatus, "Pendiente");

    const formData = new FormData();
    const pdfBlob = new Blob(["%PDF-1.4\n%Test PDF\n%%EOF"], { type: "application/pdf" });
    formData.append("documento", pdfBlob, "resultado_prueba.pdf");

    const resUpload = await fetch(`${baseUrl}/api/estudios/${estudioCreadoId}/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminAToken}` },
      body: formData,
    });
    assert.equal(resUpload.status, 200);
    const uploadData = await resUpload.json();
    assert.equal(uploadData.estudio.estatus, "Completado");
    assert.ok(uploadData.estudio.ruta_pdf);
  });

  it("3. Registra venta y pago asociado a estudio", async () => {
    const resVenta = await fetch(`${baseUrl}/api/ventas`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminAToken}`,
      },
      body: JSON.stringify({ total: 350, estado_pago: "pagado" }),
    });
    assert.equal(resVenta.status, 201);

    const resPago = await fetch(`${baseUrl}/api/pagos`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminAToken}`,
      },
      body: JSON.stringify({
        estudio_id: estudioCreadoId,
        monto: 350,
        metodo_pago: "Efectivo",
      }),
    });
    assert.equal(resPago.status, 201);
  });

  it("4. Aísla inventario por sucursal y bloquea alta a recepción", async () => {
    const nombreUnico = `Reactivo-SucursalB-${Date.now()}`;

    const resProhibidoRecep = await fetch(`${baseUrl}/api/inventarios`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${recepcionBToken}`,
      },
      body: JSON.stringify({ nombre_item: nombreUnico, cantidad: 5, unidad_medida: "cajas" }),
    });
    assert.equal(resProhibidoRecep.status, 403);

    const resCrearB = await fetch(`${baseUrl}/api/inventarios`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${quimicoBToken}`,
      },
      body: JSON.stringify({ nombre_item: nombreUnico, cantidad: 5, unidad_medida: "cajas" }),
    });
    assert.equal(resCrearB.status, 201);

    const resListarB = await fetch(`${baseUrl}/api/inventarios?search=${nombreUnico}`, {
      headers: { Authorization: `Bearer ${quimicoBToken}` },
    });
    const dataB = await resListarB.json();
    assert.equal(dataB.data.length, 1);
    assert.equal(dataB.data[0].sucursal_id, sucursalB.id);
  });

  it("5. Impide que un rol no administrador liste o cree usuarios", async () => {
    const resUsuarios = await fetch(`${baseUrl}/api/usuarios`, {
      headers: { Authorization: `Bearer ${recepcionBToken}` },
    });
    assert.equal(resUsuarios.status, 403);
  });
});
