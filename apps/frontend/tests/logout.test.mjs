import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { logout } from '../src/services/authService.js';
import { getSessionToken, setSessionToken } from '../src/services/session.js';
const originalFetch = globalThis.fetch, originalStorage = globalThis.sessionStorage;
beforeEach(() => {
  const values = new Map();
  globalThis.sessionStorage = { getItem: (k) => values.get(k), setItem: (k, v) => values.set(k, v), removeItem: (k) => values.delete(k) };
  setSessionToken('temporal');
});
afterEach(() => { globalThis.fetch = originalFetch; globalThis.sessionStorage = originalStorage; });
test('cerrar sesión llama al backend antes de eliminar el token local', async () => {
  globalThis.fetch = async (url, options) => {
    assert.ok(url.endsWith('/auth/logout'));
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Authorization, 'Bearer temporal');
    return Response.json({ mensaje: 'Sesión cerrada' });
  };
  await logout();
  assert.ok(!getSessionToken());
});
test('un fallo de red no confirma el logout; un token ya inválido se elimina', async () => {
  globalThis.fetch = async () => { throw new TypeError('red'); };
  await assert.rejects(logout(), /conectar/);
  assert.equal(getSessionToken(), 'temporal');
  globalThis.fetch = async () => Response.json({}, { status: 401 });
  await logout();
  assert.ok(!getSessionToken());
});
