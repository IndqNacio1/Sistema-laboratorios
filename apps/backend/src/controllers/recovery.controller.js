import { randomBytes, createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AppDataSource as db } from '../config/db.js';
import { sendRecoveryCode } from '../services/email.service.js';
import { fail } from '../utils/operation.js';
const hash = (value) => createHash('sha256').update(value).digest('hex');
export async function requestRecovery(req, res, next) {
  try {
    const email = req.body?.correo;
    if (typeof email !== 'string' || email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw fail(400, 'Escribe un correo válido.');
    if (process.env.SMTP_TEST_MODE !== 'true' && (!process.env.SMTP_HOST || !process.env.SMTP_FROM)) throw fail(503, 'El envío de correo no está configurado. Contacta al administrador.');
    const code = randomBytes(32).toString('hex');
    const recipient = await db.transaction(async (m) => {
      const [user] = await m.query("SELECT u.id,u.correo FROM laboratorio.usuarios u JOIN laboratorio.sucursales s ON s.id=u.sucursal_id WHERE lower(u.correo)=lower($1) AND u.estatus='activo' AND s.estatus='activo' AND (s.expires_at IS NULL OR s.expires_at>now()) FOR UPDATE OF u", [email.trim()]);
      if (!user) return null;
      await m.query('DELETE FROM laboratorio.recuperaciones_cuenta WHERE usuario_id=$1', [user.id]);
      await m.query("INSERT INTO laboratorio.recuperaciones_cuenta(token_hash,usuario_id,expires_at) VALUES($1,$2,now()+INTERVAL '20 minutes')", [hash(code), user.id]);
      return user.correo;
    });
    if (recipient) await sendRecoveryCode(recipient, code);
    res.json({ mensaje: 'Si la cuenta está activa, recibirás un código válido durante 20 minutos.' });
  } catch (error) { next(error); }
}
export async function resetPassword(req, res, next) {
  try {
    const { codigo, password } = req.body || {};
    if (typeof codigo !== 'string' || !/^[a-f0-9]{64}$/.test(codigo) || typeof password !== 'string' || password.trim().length < 8 || Buffer.byteLength(password) > 72) throw fail(400, 'Revisa el código y la contraseña (8 caracteres como mínimo).');
    const passwordHash = await bcrypt.hash(password, 12);
    await db.transaction(async (m) => {
      const [candidate] = await m.query('SELECT usuario_id FROM laboratorio.recuperaciones_cuenta WHERE token_hash=$1', [hash(codigo)]);
      if (!candidate) throw fail(400, 'El código no es válido o ha expirado.');
      const [user] = await m.query("SELECT u.id FROM laboratorio.usuarios u JOIN laboratorio.sucursales s ON s.id=u.sucursal_id WHERE u.id=$1 AND u.estatus='activo' AND s.estatus='activo' AND (s.expires_at IS NULL OR s.expires_at>now()) FOR UPDATE OF u", [candidate.usuario_id]);
      const [token] = await m.query('SELECT * FROM laboratorio.recuperaciones_cuenta WHERE token_hash=$1 AND usado_at IS NULL AND expires_at>now() FOR UPDATE', [hash(codigo)]);
      if (!user || !token) throw fail(400, 'El código no es válido o ha expirado.');
      await m.query('UPDATE laboratorio.usuarios SET contrasena_hash=$2,sesion_version=sesion_version+1,updated_at=now() WHERE id=$1', [user.id, passwordHash]);
      await m.query('UPDATE laboratorio.recuperaciones_cuenta SET usado_at=now() WHERE usuario_id=$1', [user.id]);
    });
    res.json({ mensaje: 'Contraseña actualizada. Inicia sesión nuevamente.' });
  } catch (error) { next(error); }
}
