import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { paymentChange, registerPayment } from '../src/services/paymentsService.js';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test('cambio monetario exacto y rechazo de cantidades inválidas', () => {
  assert.equal(paymentChange('150.50', '200'), '49.50');
  assert.equal(paymentChange('0.10', '0.30'), '0.20');
  assert.equal(paymentChange('100', '99.99'), null);
  for (const value of ['', '-1', '100.001', 'abc']) assert.equal(paymentChange('100', value), null);
});

test('tarjeta registra el importe exacto y una respuesta incompleta no confirma el pago', async () => {
  globalThis.fetch = async (_, options) => {
    assert.deepEqual(JSON.parse(options.body), { estudioId: 'estudio', monto: '100.00', metodoPago: 'tarjeta', montoRecibido: '100.00' });
    return Response.json({ datos: { id: 'pago' } }, { status: 201 });
  };
  assert.equal((await registerPayment({ estudioId: 'estudio', importe: '100.00' }, 'tarjeta', '200')).id, 'pago');
  globalThis.fetch = async () => Response.json({});
  await assert.rejects(registerPayment({ estudioId: 'estudio', importe: '100' }, 'efectivo', '100'), /confirmar/);
});
