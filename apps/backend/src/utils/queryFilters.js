export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

export function dateRange(query) {
  const { desde = '', hasta = '' } = query;
  for (const value of [desde, hasta]) {
    if (typeof value !== 'string' || (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value)
      || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value))) {
      throw badRequest('Selecciona fechas válidas.');
    }
  }
  if (desde && hasta && desde > hasta) throw badRequest('La fecha inicial debe ser anterior a la final.');
  return { desde: desde || null, hasta: hasta || null };
}

export function pageNumber(value = '1') {
  if (typeof value !== 'string' || !/^[1-9]\d{0,5}$/.test(value)) throw badRequest('La página no es válida.');
  return Number(value);
}
