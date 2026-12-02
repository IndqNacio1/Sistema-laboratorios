const { existsSync } = require('node:fs');
const { mkdir, readFile, rename, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { randomBytes } = require('node:crypto');
const dotenv = require('dotenv');

const defaults = { DB_HOST: 'localhost', DB_PORT: '5432', DB_NAME: 'laboratorio_db', DB_USER: 'postgres', DB_PASSWORD: '', MONGO_URI: '' };
const keys = [...Object.keys(defaults), 'JWT_SECRET', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_TEST_MODE'];

async function readSettings(directory, developmentFile) {
  const file = join(directory, 'config.json');
  if (existsSync(file)) return { ...defaults, ...JSON.parse(await readFile(file, 'utf8')) };
  if (developmentFile && existsSync(developmentFile)) {
    const source = dotenv.parse(await readFile(developmentFile));
    const settings = { ...defaults };
    for (const key of keys) if (source[key] !== undefined) settings[key] = source[key];
    await saveSettings(directory, settings);
    return settings;
  }
  return null;
}

function validateSettings(values, previous = {}) {
  const settings = { ...defaults, ...previous };
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER']) {
    if (typeof values[key] !== 'string' || !values[key].trim() || /[\r\n]/.test(values[key]) || values[key].length > 255) throw new Error('Revisa los datos de conexión a PostgreSQL.');
    settings[key] = values[key].trim();
  }
  if (!/^\d+$/.test(settings.DB_PORT) || Number(settings.DB_PORT) < 1 || Number(settings.DB_PORT) > 65535) throw new Error('El puerto debe estar entre 1 y 65535.');
  if (typeof values.DB_PASSWORD !== 'string' || values.DB_PASSWORD.length > 1024) throw new Error('La contraseña de PostgreSQL no es válida.');
  if (values.DB_PASSWORD) settings.DB_PASSWORD = values.DB_PASSWORD;
  if (!values.mongoEnabled) settings.MONGO_URI = '';
  else if (values.MONGO_URI) {
    if (typeof values.MONGO_URI !== 'string' || !/^mongodb(\+srv)?:\/\//.test(values.MONGO_URI) || values.MONGO_URI.length > 4096) throw new Error('Revisa la conexión de MongoDB.');
    settings.MONGO_URI = values.MONGO_URI;
  } else if (!settings.MONGO_URI) throw new Error('Escribe la conexión de MongoDB o desactiva esa opción.');
  return settings;
}

async function saveSettings(directory, settings) {
  await mkdir(directory, { recursive: true });
  const filtered = {};
  for (const key of keys) if (settings[key] !== undefined) filtered[key] = settings[key];
  filtered.JWT_SECRET ||= randomBytes(48).toString('hex');
  const temporary = join(directory, 'config.json.tmp');
  await writeFile(temporary, JSON.stringify(filtered, null, 2), { mode: 0o600 });
  await rename(temporary, join(directory, 'config.json'));
  settings.JWT_SECRET = filtered.JWT_SECRET;
}

function publicSettings(settings = defaults) {
  const { DB_HOST, DB_PORT, DB_NAME, DB_USER } = settings;
  return { DB_HOST, DB_PORT, DB_NAME, DB_USER, hasPassword: Boolean(settings.DB_PASSWORD), mongoEnabled: Boolean(settings.MONGO_URI) };
}

module.exports = { defaults, keys, readSettings, validateSettings, saveSettings, publicSettings };
