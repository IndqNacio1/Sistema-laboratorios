import pg from 'pg';
import { readFile, appendFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import dotenv from 'dotenv';
import { AppDataSource } from '../src/config/db.js';
import { postgresConnection } from '../src/config/postgres.js';

const envFile = new URL('../.env', import.meta.url);
const client = new pg.Client({
  ...postgresConnection(),
  connectionTimeoutMillis: 10000,
});

try {
  if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) throw new Error('Configura JWT_SECRET con al menos 32 caracteres en el servidor.');
  await client.connect();
  await client.query("SELECT set_config('laboratorio.target_database', current_database(), false)");
  await client.query("SELECT pg_advisory_lock(hashtext('laboratorio_migraciones'))");
  const installed = await client.query("SELECT to_regclass('laboratorio.schema_migrations') AS tabla");
  if (!installed.rows[0].tabla) {
    const legacy = await client.query("SELECT to_regclass('public.usuarios') AS tabla");
    if (!legacy.rows[0].tabla) {
      await client.query(await readFile(new URL('../database/001_base_actual.sql', import.meta.url), 'utf8'));
    }
    const sql = await readFile(new URL('../database/002_modelo_laboratorio.sql', import.meta.url), 'utf8');
    await client.query(sql);
    console.log('Modelo del laboratorio instalado y datos anteriores conservados.');
  } else {
    const version = await client.query("SELECT version FROM laboratorio.schema_migrations WHERE version = '002_modelo_laboratorio'");
    if (!version.rowCount) throw new Error('El esquema existe pero no tiene la version esperada. Revisalo antes de migrar.');
    console.log('Modelo del laboratorio ya instalado.');
  }
  const resultVersion = await client.query("SELECT version FROM laboratorio.schema_migrations WHERE version = '003_resultados_pdf'");
  if (!resultVersion.rowCount) {
    await client.query(await readFile(new URL('../database/003_resultados_pdf.sql', import.meta.url), 'utf8'));
    console.log('Soporte de resultados PDF instalado.');
  }
  const env = await readFile(envFile, 'utf8').then(dotenv.parse).catch(error => { if (error.code === 'ENOENT') return {}; throw error; });
  const sessionVersion = await client.query("SELECT version FROM laboratorio.schema_migrations WHERE version = '004_sesiones_revocadas'");
  if (!sessionVersion.rowCount) {
    await client.query(await readFile(new URL('../database/004_sesiones_revocadas.sql', import.meta.url), 'utf8'));
    console.log('Revocación persistente de sesiones instalada.');
  }
  if (!(process.env.JWT_SECRET || env.JWT_SECRET) || (process.env.JWT_SECRET || env.JWT_SECRET).length < 32) {
    if (process.env.NODE_ENV === 'production') throw new Error('Configura JWT_SECRET con al menos 32 caracteres en el servidor.');
    await appendFile(envFile, `\nJWT_SECRET=${randomBytes(48).toString('hex')}\n`);
    console.log('Se configuro JWT_SECRET en el archivo local ignorado por Git.');
  }
  const operationVersion = await client.query("SELECT version FROM laboratorio.schema_migrations WHERE version='005_operacion_completa'");
  if (!operationVersion.rowCount) { await client.query(await readFile(new URL('../database/005_operacion_completa.sql', import.meta.url), 'utf8')); console.log('Operación financiera, inventario y recuperación instalados.'); }
} catch (error) {
  console.error(`No se pudo preparar la base: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
