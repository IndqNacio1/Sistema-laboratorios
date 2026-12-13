import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { postgresConnection } from '../src/config/postgres.js';
import { createWebApp } from '../src/web.js';

test('conexión cloud usa DATABASE_URL y conserva validación TLS', () => {
  const value = postgresConnection({ DATABASE_URL: 'postgresql://user:password@postgres.railway.internal:5432/railway', DATABASE_SSL: 'true', DB_HOST: 'ignorado' });
  assert.equal(value.connectionString, 'postgresql://user:password@postgres.railway.internal:5432/railway');
  assert.deepEqual(value.ssl, { rejectUnauthorized: true });
  assert.ok(!('host' in value));
  assert.throws(() => postgresConnection({ DATABASE_URL: 'https://example.test' }));
  assert.equal(postgresConnection({ DB_HOST: '127.0.0.1', DB_NAME: 'local' }).database, 'local');
});

test('servidor web entrega rutas del frontend, protege archivos y distingue API inexistente', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'laboratorio-web-'));
  let server;
  try {
    await writeFile(join(directory, 'index.html'), '<html><body>Laboratorio</body></html>');
    await writeFile(join(directory, '.env'), 'SECRETO_NO_PUBLICAR');
    server = createWebApp(directory).listen(0, '127.0.0.1'); await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const page = await fetch(base + '/pacientes');
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Laboratorio/);
    assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
    const api = await fetch(base + '/api/no-existe');
    assert.equal(api.status, 404); assert.equal((await api.json()).message, 'Ruta no disponible.');
    assert.ok(!(await (await fetch(base + '/.env')).text()).includes('SECRETO_NO_PUBLICAR'));
  } finally { if (server) { server.closeAllConnections(); await new Promise(done => server.close(done)); } await rm(directory, { recursive: true, force: true }); }
});
