import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCsv } from '../src/services/exportService.js';

test('CSV conserva acentos, comas y saltos; neutraliza fórmulas de celdas', () => {
  const csv = createCsv(['Nombre', 'Detalle'], [['Julio, "César"', 'Línea 1\nLínea 2'], [' =HYPERLINK("x")', '@SUM(1)']]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"Julio, ""César"""'));
  assert.ok(csv.includes('"Línea 1\nLínea 2"'));
  assert.ok(csv.includes('"\' =HYPERLINK(""x"")"'));
  assert.ok(csv.includes('"\'@SUM(1)"'));
});
