import app from './app.js';
import { AppDataSource } from './config/db.js';
import { conectarMongoDB } from './config/mongo.js';

try {
  await AppDataSource.initialize();
  await AppDataSource.query('SELECT id FROM laboratorio.sucursales LIMIT 1');
  await AppDataSource.query('SELECT ruta_pdf FROM laboratorio.estudios LIMIT 1');
  await AppDataSource.query('SELECT token_hash FROM laboratorio.sesiones_revocadas LIMIT 1');
  await conectarMongoDB();
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`Backend conectado a PostgreSQL en puerto ${port}`));
} catch (error) {
  console.error(`No se pudo iniciar el backend: ${error.message}`);
  if (AppDataSource.isInitialized) await AppDataSource.destroy();
  process.exitCode = 1;
}
