import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../config/db.js";
import { UsuarioSchema } from "../entities/Usuario.js";
import { revocarToken } from "../middlewares/auth.middleware.js";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("FATAL: JWT_SECRET no está definido en las variables de entorno.");
  }
  return secret;
};

export const login = async (req, res) => {
  try {
    const { correo, password } = req.body;

    if (!correo || !password) {
      return res.status(400).json({ error: "Por favor ingresa correo y contraseña." });
    }

    const usuarioRepository = AppDataSource.getRepository(UsuarioSchema);
    const usuario = await usuarioRepository.findOne({
      where: { correo: correo.trim().toLowerCase() },
    });

    if (!usuario) {
      return res.status(401).json({ error: "Credenciales inválidas." });
    }

    if (usuario.activo !== true) {
      return res.status(403).json({ error: "Tu cuenta está desactivada. Contacta al administrador." });
    }

    const esHashBcrypt =
      typeof usuario.password === "string" &&
      (usuario.password.startsWith("$2b$") || usuario.password.startsWith("$2a$"));

    if (!esHashBcrypt) {
      return res.status(401).json({ error: "Credenciales inválidas o cuenta requiere restablecimiento." });
    }

    const passwordValido = await bcrypt.compare(password, usuario.password);
    if (!passwordValido) {
      return res.status(401).json({ error: "Credenciales inválidas." });
    }

    const payload = {
      id: usuario.id,
      rol: usuario.rol,
      correo: usuario.correo,
      sucursal_id: usuario.sucursal_id || null,
      ...(usuario.sucursal_id && { sucursalId: usuario.sucursal_id }),
    };

    const token = jwt.sign(payload, getJwtSecret(), { expiresIn: "8h" });

    return res.status(200).json({
      mensaje: "Inicio de sesión exitoso",
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
        activo: usuario.activo,
        sucursal_id: usuario.sucursal_id || null,
        ...(usuario.sucursal_id && { sucursalId: usuario.sucursal_id }),
      },
    });
  } catch (error) {
    console.error("Error en login:", error);
    return res.status(500).json({ error: "Error interno del servidor al iniciar sesión." });
  }
};

export const logout = async (req, res) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader?.split(" ")[1];
    if (token) {
      revocarToken(token, req.usuario?.exp);
    }
    return res.status(200).json({ mensaje: "Sesión cerrada correctamente." });
  } catch (error) {
    console.error("Error en logout:", error);
    return res.status(500).json({ error: "Error interno del servidor al cerrar sesión." });
  }
};