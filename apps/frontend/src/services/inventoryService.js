import { requestJson } from './apiClient.js';

export const getInventory = (signal) => requestJson('/inventarios', { signal });

export function getMovements(filters, page, signal) {
  const query = new URLSearchParams({ ...filters, page: String(page) });
  return requestJson('/inventarios/movimientos?' + query, { signal });
}

export const saveMovement = (body) => requestJson('/inventarios/movimientos', { method: 'POST', body });

export const createInventoryItem = (body) => requestJson('/inventarios', { method: 'POST', body });
