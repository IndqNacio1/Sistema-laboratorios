import { fileURLToPath } from 'node:url';
import { mkdir, access } from 'node:fs/promises';
import mongoose from 'mongoose';
import { createWebApp } from './web.js';
import { AppDataSource } from './config/db.js';
import { conectarMongoDB } from './config/mongo.js';

try {
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Falta configurar JWT_SECRET en el servidor.');
    if (!process.env.RESULTS_DIR) throw new Error('Configura RESULTS_DIR en un volumen persistente.');
    if (!process.env.MONGO_URI) throw new Error('Configura MONGO_URI para la auditoría.');
    await mkdir(process.env.RESULTS_DIR, { recursive: true });
  }
  await AppDataSource.initialize();
  await AppDataSource.query('SELECT id FROM laboratorio.sucursales LIMIT 1');
  await AppDataSource.query('SELECT ruta_pdf FROM laboratorio.estudios LIMIT 1');
  await AppDataSource.query('SELECT token_hash FROM laboratorio.sesiones_revocadas LIMIT 1');
  const mongo = await conectarMongoDB();
  if (process.env.NODE_ENV === 'production' && !mongo) throw new Error('MongoDB debe estar disponible antes de publicar el servidor.');
  const port = Number(process.env.PORT || 3000);
  const frontend = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
  const hasFrontend = await access(frontend).then(() => true).catch(() => false);
  if (process.env.NODE_ENV === 'production' && !hasFrontend) throw new Error('Falta compilar el frontend.');
  const app = createWebApp(hasFrontend ? frontend : null);
  const server = app.listen(port, '0.0.0.0', () => console.log(`Sistema disponible en puerto ${port}`));
  server.on('error', async () => { console.error('No se pudo abrir el puerto del servidor.'); await AppDataSource.destroy(); await mongoose.disconnect(); process.exitCode = 1; });
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => server.closeAllConnections(), 10000);
    server.close(async () => { clearTimeout(timeout); await AppDataSource.destroy(); await mongoose.disconnect(); });
  };
  process.once('SIGTERM', stop); process.once('SIGINT', stop);
} catch (error) {
  console.error(`No se pudo iniciar el backend: ${error.message}`);
  if (AppDataSource.isInitialized) await AppDataSource.destroy();
  await mongoose.disconnect();
  process.exitCode = 1;
}
