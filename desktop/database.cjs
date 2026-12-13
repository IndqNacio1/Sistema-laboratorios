const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

async function prepareDatabase(root, settings, initialAdmin = {}) {
  const client = new Client({
    host: settings.DB_HOST, port: Number(settings.DB_PORT), user: settings.DB_USER,
    password: settings.DB_PASSWORD, database: settings.DB_NAME,
    connectionTimeoutMillis: 8000, statement_timeout: 15000,
  });
  try {
    await client.connect();
    await client.query("SELECT pg_advisory_lock(hashtext('laboratorio_migraciones'))");
    const [schema] = (await client.query("SELECT to_regclass('laboratorio.schema_migrations') AS tabla")).rows;
    const sql = (name) => readFile(join(root, 'apps/backend/database', name), 'utf8');
    if (!schema.tabla) {
      const [legacy] = (await client.query("SELECT to_regclass('public.usuarios') AS tabla")).rows;
      if (!legacy.tabla) await client.query(await sql('001_base_actual.sql'));
      await client.query(await sql('002_modelo_laboratorio.sql'));
    }
    const current = await client.query("SELECT version FROM laboratorio.schema_migrations WHERE version = '003_resultados_pdf'");
    if (!current.rowCount) await client.query(await sql('003_resultados_pdf.sql'));
    const sessionVersion = await client.query("SELECT version FROM laboratorio.schema_migrations WHERE version = '004_sesiones_revocadas'");
    if (!sessionVersion.rowCount) await client.query(await sql('004_sesiones_revocadas.sql'));
    const operationVersion = await client.query("SELECT version FROM laboratorio.schema_migrations WHERE version='005_operacion_completa'");
    if (!operationVersion.rowCount) await client.query(await sql('005_operacion_completa.sql'));
    const admin = await client.query("SELECT id FROM laboratorio.usuarios WHERE rol = 'administrador' AND estatus = 'activo' LIMIT 1");
    if (!admin.rowCount) {
      const { email, password } = initialAdmin;
      if (typeof email !== 'string' || email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new Error('La base está preparada. Indica correo y contraseña para crear el administrador inicial.');
      }
      const hash = await bcrypt.hash(password, 12);
      const created = await client.query(`INSERT INTO laboratorio.usuarios(nombres, apellidos, correo, contrasena_hash, rol, sucursal_id)
        SELECT 'Administrador', '', $1, $2, 'administrador', id FROM laboratorio.sucursales
        WHERE estatus = 'activo' AND (expires_at IS NULL OR expires_at > now()) ORDER BY created_at LIMIT 1`,
      [email.trim().toLowerCase(), hash]);
      if (!created.rowCount) throw new Error('Se necesita una sucursal activa para crear el administrador inicial.');
    }
  } finally { await client.end(); }
}

module.exports = { prepareDatabase };
