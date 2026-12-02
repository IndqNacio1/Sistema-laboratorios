import { badRequest, pageNumber } from './queryFilters.js';

export function pagination(query) {
  if (query.page === undefined && query.limit === undefined) return null;
  const page = pageNumber(query.page);
  const limit = query.limit ?? '20';
  if (typeof limit !== 'string' || !/^[1-9]\d{0,2}$/.test(limit) || Number(limit) > 100) throw badRequest('El límite debe estar entre 1 y 100.');
  return { page, limit: Number(limit), skip: (page - 1) * Number(limit) };
}

export function searchTerm(query) {
  const value = query.search ?? '';
  if (typeof value !== 'string' || value.length > 100) throw badRequest('La búsqueda admite hasta 100 caracteres.');
  return value.trim();
}

export async function listResponse(res, query, paging) {
  if (!paging) return res.json(await query.getMany());
  const [items, total] = await query.skip(paging.skip).take(paging.limit).getManyAndCount();
  return res.json({ items, total, page: paging.page, limit: paging.limit });
}
