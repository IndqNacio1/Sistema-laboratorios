import jwt from "jsonwebtoken";

// Lista negra en memoria (token -> timestamp de expiración) con limpieza automática
const tokensRevocados = new Map();

export const revocarToken = (token, expSeconds) => {
  const expMs = expSeconds ? expSeconds * 1000 : Date.now() + 8 * 60 * 60 * 1000;
  tokensRevocados.set(token, expMs);
};

setInterval(() => {
  const ahora = Date.now();
  for (const [token, expMs] of tokensRevocados.entries()) {
    if (expMs <= ahora) tokensRevocados.delete(token);
  }
}, 15 * 60 * 1000).unref();

export const verificarToken = (req, res, next) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("FATAL: JWT_SECRET no está configurado en .env");
    return res.status(500).json({ error: "Error de configuración de seguridad en el servidor." });
  }

  const authHeader = req.headers["authorization"];
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token de acceso no proporcionado o formato Bearer inválido." });
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "Token vacío." });
  }

  if (tokensRevocados.has(token)) {
    return res.status(401).json({ error: "La sesión ha sido cerrada. Inicia sesión nuevamente." });
  }

  try {
    const decodificado = jwt.verify(token, secret);
    req.usuario = decodificado;
    req.user = decodificado;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Token inválido o expirado." });
  }
};