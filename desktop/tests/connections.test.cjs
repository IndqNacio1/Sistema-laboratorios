const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { checkConnections } = require('../connections.cjs');
test('conexión remota verifica salud y rechaza errores o redirecciones', async () => {
  let response = { estatus: 'OK', baseDeDatos: 'conectada' }, status = 200;
  const server = http.createServer((req, res) => { assert.equal(req.url, '/api/health'); res.writeHead(status, { 'Content-Type': 'application/json', ...(status === 302 ? { Location: '/api/health' } : {}) }); res.end(JSON.stringify(response)); });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const settings = { CONNECTION_MODE: 'remote', SERVER_URL: 'http://127.0.0.1:' + server.address().port };
  try {
    assert.equal((await checkConnections(settings)).servidor.ok, true);
    response = { estatus: 'ERROR' }; assert.equal((await checkConnections(settings)).servidor.ok, false);
    response = { estatus: 'OK', baseDeDatos: 'conectada' }; status = 503; assert.equal((await checkConnections(settings)).servidor.ok, false);
    status = 302; assert.equal((await checkConnections(settings)).servidor.ok, false);
  } finally { server.closeAllConnections(); await new Promise(done => server.close(done)); }
});
