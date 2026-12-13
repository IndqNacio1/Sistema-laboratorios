import { badRequest, uuid } from './queryFilters.js';
export const fail = (status, message) => Object.assign(new Error(message), { status });
export function units(value, precision = 2, signed = false) {
  if (!['string', 'number'].includes(typeof value) || !(new RegExp('^' + (signed ? '-?' : '') + '\\d{1,' + (12 - precision) + '}(\\.\\d{1,' + precision + '})?$')).test(String(value))) throw badRequest('El importe o cantidad no es válido.');
  const negative = String(value).startsWith('-');
  const [integer, fraction = ''] = String(value).replace('-', '').split('.');
  const result = BigInt(integer) * (10n ** BigInt(precision)) + BigInt(fraction.padEnd(precision, '0'));
  return negative ? -result : result;
}
export function decimal(value, precision = 2) {
  const base = 10n ** BigInt(precision), positive = value < 0n ? -value : value;
  return (value < 0n ? '-' : '') + positive / base + '.' + (positive % base).toString().padStart(precision, '0');
}
export function identifier(value) { if (typeof value !== 'string' || !uuid.test(value)) throw badRequest('El identificador no es válido.'); return value; }
export function text(value, max = 500) { if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw badRequest('Revisa los campos obligatorios.'); return value.trim(); }
export function bounded(value) { if (value < 0n || value > 999999999999n) throw fail(409, 'Saldo o existencia fuera del rango permitido.'); return value; }
