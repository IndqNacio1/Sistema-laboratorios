import { createHash } from 'node:crypto';
import { AppDataSource } from '../config/db.js';

export const tokenHash = (token) => createHash('sha256').update(token).digest('hex');

export async function sessionRevoked(token) {
  const result = await AppDataSource.query('SELECT 1 FROM laboratorio.sesiones_revocadas WHERE token_hash = $1 AND expires_at > now()', [tokenHash(token)]);
  return result.length > 0;
}

export async function revokeSession(token, exp) {
  await AppDataSource.transaction(async (manager) => {
    await manager.query('DELETE FROM laboratorio.sesiones_revocadas WHERE expires_at <= now()');
    await manager.query('INSERT INTO laboratorio.sesiones_revocadas(token_hash, expires_at) VALUES ($1, to_timestamp($2)) ON CONFLICT DO NOTHING', [tokenHash(token), exp]);
  });
}
