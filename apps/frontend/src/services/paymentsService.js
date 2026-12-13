import { requestJson } from './apiClient.js';

export const getPayments = (signal) => requestJson('/pagos', { signal });
export const getPaymentStudy = (id) => requestJson('/pagos/estudio/' + encodeURIComponent(id));

export function moneyCents(value) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(String(value))) return null;
  const [integer, fraction = ''] = String(value).split('.');
  return BigInt(integer) * 100n + BigInt(fraction.padEnd(2, '0'));
}

export function paymentChange(total, received) {
  const amount = moneyCents(total), cash = moneyCents(received);
  if (amount === null || cash === null || cash < amount) return null;
  const change = cash - amount;
  return (change / 100n).toString() + '.' + (change % 100n).toString().padStart(2, '0');
}

export async function registerPayment(study, method, received, options = {}) {
  const monto = options.monto || study.importe;
  const montoRecibido = method === 'efectivo' ? received : monto;
  if (paymentChange(monto, montoRecibido) === null) throw new Error('El monto recibido debe cubrir el importe del estudio.');
  const result = await requestJson('/pagos', { method: 'POST', body: {
    estudioId: study.estudioId, monto, metodoPago: method, montoRecibido, ...options,
  } });
  if (!result?.datos?.id) throw new Error('Consulta el folio para confirmar el pago antes de volver a intentarlo.');
  return result.datos;
}
