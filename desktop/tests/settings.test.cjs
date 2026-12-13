const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, readFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { defaults, validateSettings, saveSettings, readSettings, publicSettings } = require('../settings.cjs');

test('modo remoto almacena solo el servidor y rechaza conexiones inseguras', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'laboratorio-remoto-'));
  try {
    const settings = validateSettings({ CONNECTION_MODE: 'remote', SERVER_URL: 'https://laboratorio.example.test/' }, { DB_PASSWORD: 'privado', JWT_SECRET: 'privado' });
    assert.deepEqual(settings, { CONNECTION_MODE: 'remote', SERVER_URL: 'https://laboratorio.example.test' });
    await saveSettings(directory, settings);
    const stored = JSON.parse(await readFile(join(directory, 'config.json'), 'utf8'));
    assert.deepEqual(stored, settings);
    for (const SERVER_URL of ['http://example.test', 'https://user:pass@example.test', 'https://example.test/api', 'https://example.test/?token=secret', 'file:///tmp/test', 'https://example.test/#login']) assert.throws(() => validateSettings({ CONNECTION_MODE: 'remote', SERVER_URL }));
    assert.equal(validateSettings({ CONNECTION_MODE: 'remote', SERVER_URL: 'http://127.0.0.1:1234' }).SERVER_URL, 'http://127.0.0.1:1234');
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('instalador preconfigurado abre el servidor sin requerir datos de bases', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'laboratorio-deployment-'));
  try {
    const deployment = join(directory, 'deployment.json');
    await require('node:fs/promises').writeFile(deployment, JSON.stringify({ SERVER_URL: 'https://laboratorio.example.test' }));
    const settings = await readSettings(join(directory, 'profile'), undefined, deployment);
    assert.deepEqual(settings, { CONNECTION_MODE: 'remote', SERVER_URL: 'https://laboratorio.example.test' });
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('conserva contraseñas con caracteres especiales y excluye secretos de la pantalla', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'laboratorio-settings-'));
  try {
    const settings = validateSettings({ ...defaults, DB_PASSWORD: 'prueba # espacios " \\ $', mongoEnabled: true, MONGO_URI: 'mongodb://localhost:27017/auditoria' });
    await saveSettings(directory, { ...settings, adminPassword: 'no guardar', extra: 'no guardar' });
    const saved = await readSettings(directory);
    assert.equal(saved.DB_PASSWORD, settings.DB_PASSWORD);
    assert.equal(saved.JWT_SECRET.length, 96);
    const file = await readFile(join(directory, 'config.json'), 'utf8');
    assert.ok(!file.includes('no guardar'));
    const visible = publicSettings(saved);
    assert.equal(visible.hasPassword, true);
    assert.equal(visible.mongoEnabled, true);
    for (const key of ['DB_PASSWORD', 'JWT_SECRET', 'MONGO_URI']) assert.ok(!(key in visible));
    const changed = validateSettings({ ...defaults, DB_PASSWORD: '', mongoEnabled: false }, saved);
    assert.equal(changed.DB_PASSWORD, settings.DB_PASSWORD);
    assert.equal(changed.MONGO_URI, '');
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('rechaza puertos y conexiones no válidas antes de guardar', () => {
  for (const DB_PORT of ['0', '65536', '5432x']) assert.throws(() => validateSettings({ ...defaults, DB_PORT }));
  assert.throws(() => validateSettings({ ...defaults, mongoEnabled: true, MONGO_URI: 'https://ejemplo.test' }));
  assert.throws(() => validateSettings({ ...defaults, DB_HOST: 'localhost\notro' }));
});

test('SMTP conserva la clave, oculta secretos y permite desactivar el correo', () => {
  const values = { ...defaults, smtpEnabled: true, SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587', SMTP_USER: 'usuario', SMTP_FROM: 'laboratorio@example.test', SMTP_PASS: '' };
  const settings = validateSettings(values, { SMTP_PASS: 'secreto' });
  assert.equal(settings.SMTP_PASS, 'secreto');
  assert.equal(settings.SMTP_TEST_MODE, 'false');
  const visible = publicSettings(settings);
  assert.equal(visible.smtpEnabled, true);
  assert.equal(visible.hasSmtpPassword, true);
  assert.ok(!('SMTP_PASS' in visible));
  assert.throws(() => validateSettings({ ...values, SMTP_PORT: '70000' }));
  assert.throws(() => validateSettings({ ...values, SMTP_FROM: 'otro\r\nremitente' }));
  assert.equal(validateSettings({ ...defaults, smtpEnabled: false }, settings).SMTP_PASS, '');
});
