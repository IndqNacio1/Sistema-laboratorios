import { DataSource } from 'typeorm';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { laboratorioEntities } from '../entities/Laboratorio.js';
import { VentaSchema } from '../entities/Venta.js';
import { postgresConnection } from './postgres.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const connection = postgresConnection();
export const AppDataSource = new DataSource({
  type: 'postgres',
  ...(connection.connectionString ? { url: connection.connectionString } : { host: connection.host, port: connection.port,
    username: connection.user, password: connection.password, database: connection.database }),
  ...(connection.ssl ? { ssl: connection.ssl } : {}),
  synchronize: false,
  logging: false,
  entities: [...laboratorioEntities, VentaSchema],
});
