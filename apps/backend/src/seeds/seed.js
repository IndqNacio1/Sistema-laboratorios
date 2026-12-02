import bcrypt from "bcryptjs";
import { validarEntorno } from "../config/env.js";
import { AppDataSource } from "../config/db.js";
import { SucursalSchema } from "../entities/sucursal.js";
import { UsuarioSchema } from "../entities/Usuario.js";

validarEntorno();

export const ROLES_SISTEMA = ["admin", "administrador", "quimico", "recepcionista"];

const runSeed = async () => {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
    console.error("ABORTADO: El seed crea cuentas de desarrollo y no debe ejecutarse en producción sin --force.");
    process.exit(1);
  }

  try {
    await AppDataSource.initialize();
    const sucursalRepo = AppDataSource.getRepository(SucursalSchema);
    const usuarioRepo = AppDataSource.getRepository(UsuarioSchema);

    let sucursalMatriz = await sucursalRepo.findOne({ where: { nombre: "Sucursal Matriz INDQ" } });
    if (!sucursalMatriz) {
      sucursalMatriz = sucursalRepo.create({
        nombre: "Sucursal Matriz INDQ",
        direccion: "Blvd. Rosendo G. Castro #120, Centro, Los Mochis, Sinaloa",
        telefono: "6688123456",
        activa: true,
      });
      sucursalMatriz = await sucursalRepo.save(sucursalMatriz);
      console.log("✔ Sucursal Matriz INDQ creada (ID:", sucursalMatriz.id, ")");
    } else {
      console.log("• Sucursal Matriz INDQ ya existe (ID:", sucursalMatriz.id, ")");
    }

    const usuariosBase = [
      {
        nombre: "Administrador INDQ",
        correo: "admin@indq.mx",
        passwordPlano: "Admin123*",
        rol: "admin",
        sucursal_id: sucursalMatriz.id,
      },
      {
        nombre: "Químico Analista Matriz",
        correo: "quimico@indq.mx",
        passwordPlano: "Lab123*",
        rol: "quimico",
        sucursal_id: sucursalMatriz.id,
      },
      {
        nombre: "Recepción Matriz",
        correo: "recepcion@indq.mx",
        passwordPlano: "Lab123*",
        rol: "recepcionista",
        sucursal_id: sucursalMatriz.id,
      },
    ];

    for (const u of usuariosBase) {
      const existente = await usuarioRepo.findOne({ where: { correo: u.correo } });
      if (!existente) {
        const passwordHash = await bcrypt.hash(u.passwordPlano, 10);
        const nuevo = usuarioRepo.create({
          nombre: u.nombre,
          correo: u.correo,
          password: passwordHash,
          rol: u.rol,
          activo: true,
          sucursal_id: u.sucursal_id,
        });
        await usuarioRepo.save(nuevo);
        console.log(`✔ Usuario temporal creado: ${u.correo} [${u.rol}]`);
      } else {
        let modificado = false;
        const esHash = existente.password?.startsWith("$2b$") || existente.password?.startsWith("$2a$");
        if (!esHash) {
          existente.password = await bcrypt.hash(u.passwordPlano, 10);
          modificado = true;
        }
        if (!existente.sucursal_id) {
          existente.sucursal_id = sucursalMatriz.id;
          modificado = true;
        }
        if (modificado) {
          await usuarioRepo.save(existente);
          console.log(`• Usuario normalizado sin sobrescribir rol/clave: ${u.correo}`);
        } else {
          console.log(`• Usuario intacto: ${u.correo} [${existente.rol}]`);
        }
      }
    }

    console.log("Seed completado correctamente.");
    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error("Error ejecutando seed:", error);
    if (AppDataSource.isInitialized) await AppDataSource.destroy();
    process.exit(1);
  }
};

runSeed();
