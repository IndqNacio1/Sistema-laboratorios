export function postgresConnection(env = process.env) {
  const ssl = env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined;
  if (env.DATABASE_URL) {
    const url = new URL(env.DATABASE_URL);
    if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('DATABASE_URL debe ser una conexión PostgreSQL.');
    return { connectionString: env.DATABASE_URL, ...(ssl ? { ssl } : {}) };
  }
  return { host: env.DB_HOST || 'localhost', port: Number(env.DB_PORT || 5432), user: env.DB_USER || 'postgres',
    password: env.DB_PASSWORD, database: env.DB_NAME || 'laboratorio_db', ...(ssl ? { ssl } : {}) };
}
