import bcrypt from 'bcryptjs';
import { AppDataSource as db } from '../src/config/db.js';
try {
  await db.initialize();
  await db.transaction(async manager => {
    await manager.query("SELECT pg_advisory_xact_lock(hashtext('laboratorio_admin_inicial'))");
    if ((await manager.query("SELECT id FROM laboratorio.usuarios WHERE rol='administrador' AND estatus='activo' LIMIT 1")).length) return;
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase(), password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (!email || email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 12 || Buffer.byteLength(password) > 72) throw new Error('Configura BOOTSTRAP_ADMIN_EMAIL y una contraseña inicial de 12 caracteres o más.');
    const hash = await bcrypt.hash(password, 12);
    const rows = await manager.query(`INSERT INTO laboratorio.usuarios(nombres, apellidos, correo, contrasena_hash, rol, sucursal_id)
      SELECT 'Administrador', '', $1, $2, 'administrador', id FROM laboratorio.sucursales
      WHERE estatus='activo' AND (expires_at IS NULL OR expires_at > now()) ORDER BY created_at LIMIT 1 RETURNING id`, [email, hash]);
    if (!rows.length) throw new Error('Se necesita una sucursal activa.');
    console.log('Administrador inicial creado. Retira las variables BOOTSTRAP del servicio.');
  });
} catch { console.error('No se pudo preparar el administrador: revisa las variables iniciales y la conexión.'); process.exitCode = 1; }
finally { if (db.isInitialized) await db.destroy(); }
