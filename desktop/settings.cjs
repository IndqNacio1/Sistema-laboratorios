const { existsSync } = require('node:fs');
const { mkdir, readFile, rename, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { randomBytes } = require('node:crypto');
const dotenv = require('dotenv');

const defaults = { CONNECTION_MODE: 'local', SERVER_URL: '', DB_HOST: 'localhost', DB_PORT: '5432', DB_NAME: 'laboratorio_db', DB_USER: 'postgres', DB_PASSWORD: '', MONGO_URI: '' };
const keys = [...Object.keys(defaults), 'JWT_SECRET', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_TEST_MODE'];

function serverUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Escribe la dirección HTTPS del servidor.'); }
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash || !['', '/'].includes(url.pathname)) throw new Error('Usa la dirección HTTPS del servidor, sin usuario, contraseña ni rutas adicionales.');
  return url.origin;
}

async function readSettings(directory, developmentFile, deploymentFile) {
  const file = join(directory, 'config.json');
  if (existsSync(file)) return { ...defaults, ...JSON.parse(await readFile(file, 'utf8')) };
  if (deploymentFile && existsSync(deploymentFile)) {
    const deployment = JSON.parse(await readFile(deploymentFile, 'utf8'));
    if (deployment.SERVER_URL) return { CONNECTION_MODE: 'remote', SERVER_URL: serverUrl(deployment.SERVER_URL) };
  }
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
  const mode = values.CONNECTION_MODE || previous.CONNECTION_MODE || 'local';
  if (mode === 'remote') return { CONNECTION_MODE: 'remote', SERVER_URL: serverUrl(values.SERVER_URL || previous.SERVER_URL) };
  if (mode !== 'local') throw new Error('Selecciona una conexión válida.');
  const settings = { ...defaults, ...previous };
  settings.CONNECTION_MODE = 'local'; settings.SERVER_URL = '';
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
  if (values.smtpEnabled !== undefined) {
    if (!values.smtpEnabled) {
      for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'SMTP_TEST_MODE']) settings[key] = '';
    } else {
      for (const key of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_FROM']) {
        const value = values[key] ?? '';
        if (typeof value !== 'string' || value.length > 255 || /[\r\n]/.test(value)) throw new Error('Revisa los datos del servidor de correo.');
        settings[key] = value.trim();
      }
      if (!settings.SMTP_HOST || !/^[1-9]\d{0,4}$/.test(settings.SMTP_PORT) || Number(settings.SMTP_PORT) > 65535
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.SMTP_FROM)) throw new Error('Indica servidor, puerto y correo remitente válidos.');
      if (typeof values.SMTP_PASS !== 'string' || values.SMTP_PASS.length > 1024) throw new Error('Revisa la contraseña del correo.');
      if (values.SMTP_PASS) settings.SMTP_PASS = values.SMTP_PASS;
      settings.SMTP_TEST_MODE = 'false';
    }
  }
  return settings;
}

async function saveSettings(directory, settings) {
  await mkdir(directory, { recursive: true });
  const filtered = {};
  for (const key of keys) if (settings[key] !== undefined) filtered[key] = settings[key];
  if (filtered.CONNECTION_MODE !== 'remote') filtered.JWT_SECRET ||= randomBytes(48).toString('hex');
  const temporary = join(directory, 'config.json.tmp');
  await writeFile(temporary, JSON.stringify(filtered, null, 2), { mode: 0o600 });
  await rename(temporary, join(directory, 'config.json'));
  if (filtered.JWT_SECRET) settings.JWT_SECRET = filtered.JWT_SECRET;
}

function publicSettings(settings = defaults) {
  settings = { ...defaults, ...settings };
  const { DB_HOST, DB_PORT, DB_NAME, DB_USER } = settings;
  return { CONNECTION_MODE: settings.CONNECTION_MODE || 'local', SERVER_URL: settings.SERVER_URL || '', DB_HOST, DB_PORT, DB_NAME, DB_USER, hasPassword: Boolean(settings.DB_PASSWORD), mongoEnabled: Boolean(settings.MONGO_URI),
    smtpEnabled: Boolean(settings.SMTP_HOST), SMTP_HOST: settings.SMTP_HOST || '', SMTP_PORT: settings.SMTP_PORT || '587',
    SMTP_USER: settings.SMTP_USER || '', SMTP_FROM: settings.SMTP_FROM || '', hasSmtpPassword: Boolean(settings.SMTP_PASS) };
}

module.exports = { defaults, keys, readSettings, validateSettings, saveSettings, publicSettings, serverUrl };
