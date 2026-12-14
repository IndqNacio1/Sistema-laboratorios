import assert from 'node:assert/strict';
import { beforeEach, afterEach, test } from 'node:test';
import { getLocationSnapshot, navigate, shouldNavigate, subscribeNavigation } from '../src/services/navigation.js';

const originalWindow = globalThis.window;
let events, entries;
const link = (href, attrs = {}) => ({ getAttribute: name => name === 'href' ? href : attrs[name] || null, hasAttribute: name => Object.hasOwn(attrs, name), relList: { contains: value => attrs.rel === value } });
beforeEach(() => {
  events = new EventTarget(); entries = [];
  globalThis.window = { location: new URL('https://laboratorio.example.test/dashboard'),
    history: Object.fromEntries(['pushState', 'replaceState'].map(method => [method, (_, __, path) => { entries.push([method, path]); window.location = new URL(path, window.location); }])),
    addEventListener: (...args) => events.addEventListener(...args), removeEventListener: (...args) => events.removeEventListener(...args), dispatchEvent: event => events.dispatchEvent(event) };
});
afterEach(() => { globalThis.window = originalWindow; });

test('navegación conserva consulta e historial sin recargar el documento', () => {
  let changed = 0; const unsubscribe = subscribeNavigation(() => changed++);
  navigate('/cobros?folio=estudio');
  assert.equal(getLocationSnapshot(), '/cobros?folio=estudio');
  assert.deepEqual(entries, [['pushState', '/cobros?folio=estudio']]);
  navigate('/cobros?folio=estudio'); assert.equal(changed, 1);
  navigate('/login', { replace: true }); assert.deepEqual(entries[1], ['replaceState', '/login']);
  events.dispatchEvent(new Event('popstate')); assert.equal(changed, 3);
  unsubscribe(); events.dispatchEvent(new Event('popstate')); assert.equal(changed, 3);
  assert.throws(() => navigate('https://externo.example.test/pacientes'));
});

test('enlaces internos respetan descargas, anclas, botones y nuevas pestañas', () => {
  const plain = { button: 0 };
  assert.equal(shouldNavigate(plain, link('/pacientes')), true);
  assert.equal(shouldNavigate(plain, link('/solicitudes-estudios/listado?estado=pendiente')), true);
  for (const event of [{ button: 1 }, { button: 0, ctrlKey: true }, { button: 0, metaKey: true }, { button: 0, shiftKey: true }, { button: 0, altKey: true }, { button: 0, defaultPrevented: true }]) assert.equal(shouldNavigate(event, link('/pacientes')), false);
  for (const anchor of [link('#contenido'), link('/dashboard#contenido'), link('/pacientes', { target: '_blank' }), link('/pacientes', { download: '' }), link('/pacientes', { rel: 'external' }), link('/api/resultados.pdf'), link('https://externo.example.test/pacientes'), link('mailto:soporte@example.test'), link('blob:https://laboratorio.example.test/123')]) assert.equal(shouldNavigate(plain, anchor), false);
});
