import mongoose from 'mongoose';
import { validarEntorno } from './config/env.js';
import app, { inicializarBasesDeDatos } from './app.js';
import { AppDataSource } from './config/db.js';

validarEntorno();

const PORT = process.env.PORT || 3000;
let server;

const iniciarServidor = async () => {
  try {
    await inicializarBasesDeDatos();
    server = app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en el puerto ${PORT}`);
    });
  } catch (error) {
    console.error('FATAL: No se pudo iniciar el servidor:', error);
    process.exit(1);
  }
};

const apagadoControlado = async (senal) => {
  console.log(`\nRecibida señal ${senal}. Cerrando servidor y conexiones...`);
  if (server) {
    server.close();
  }
  try {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
    console.log('Conexiones cerradas correctamente.');
    process.exit(0);
  } catch (error) {
    console.error('Error durante el cierre controlado:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => apagadoControlado('SIGINT'));
process.on('SIGTERM', () => apagadoControlado('SIGTERM'));

iniciarServidor();
