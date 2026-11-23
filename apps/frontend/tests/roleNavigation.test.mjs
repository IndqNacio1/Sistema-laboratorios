import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canAccessRoute, getHomePath } from '../src/routes/appRoutes.js';
import { getLoginDestination } from '../src/services/authService.js';

test('recepción y operativo tienen inicios y módulos acordes con su trabajo', () => {
  assert.equal(getHomePath('recepcion'), '/pacientes');
  assert.equal(getHomePath('operativo'), '/solicitudes-estudios/listado');
  assert.equal(canAccessRoute('recepcion', '/inventario'), false);
  assert.equal(canAccessRoute('operativo', '/inventario'), true);
  assert.equal(canAccessRoute('recepcion', '/usuarios'), false);
  assert.equal(canAccessRoute('operativo', '/crear-cuenta'), false);
  assert.equal(canAccessRoute('paciente', '/pacientes'), false);
});

test('supervisión consulta usuarios pero no abre administración de sucursales ni alta de estudios', () => {
  assert.equal(canAccessRoute('supervisor', '/usuarios'), true);
  assert.equal(canAccessRoute('supervisor', '/sucursales'), false);
  assert.equal(canAccessRoute('supervisor', '/solicitudes-estudios'), false);
  assert.equal(canAccessRoute('supervisor', '/solicitudes-estudios/listado'), true);
  assert.equal(canAccessRoute('administrador', '/sucursales'), true);
});

test('login rechaza destinos ajenos al rol y externos sin perder destinos válidos', () => {
  assert.equal(getLoginDestination('?next=%2Fusuarios', 'recepcion'), '/pacientes');
  assert.equal(getLoginDestination('?next=%2Finventario', 'operativo'), '/inventario');
  assert.equal(getLoginDestination('?next=https://example.com', 'administrador'), '/dashboard');
  assert.equal(getLoginDestination('?next=%2Festudios', 'supervisor'), '/estudios');
});
