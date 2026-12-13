import express from 'express';
import cors from 'cors';
import { AppDataSource } from './config/db.js';
import usuarioRoutes from './routes/usuario.routes.js';
import pacienteRoutes from './routes/paciente.routes.js';
import estudioRoutes from './routes/estudio.routes.js';
import inventarioRoutes from './routes/inventario.routes.js';
import ventaRoutes from './routes/venta.routes.js';
import authRoutes from './routes/auth.routes.js';
import sucursalRoutes from './routes/sucursal.routes.js';
import solicitudRoutes from './routes/solicitudEstudio.routes.js';
import pagoRoutes from './routes/pago.routes.js';
import reporteRoutes from './routes/reporte.routes.js';
import cuentaRoutes from './routes/cuenta.routes.js';
import financialOperationRoutes from './routes/financialOperation.routes.js';
import equipmentRoutes from './routes/equipment.routes.js';
import { registrarAuditoria } from './middlewares/auditoria.js';
import errorHandler from './middlewares/errorHandler.js';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

const app = express();

// Middlewares
app.use(cors((req, callback) => {
  const origins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4200').split(',').map((value) => value.trim());
  const origin = req.get('origin');
  const sameOrigin = origin === req.protocol + '://' + req.get('host');
  if (origin && !sameOrigin && !origins.includes(origin)) return callback(Object.assign(new Error('Origen no autorizado.'), { status: 403 }));
  callback(null, { origin: origin || false, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] });
}));
app.use(express.json({ limit: '1mb' }));

// Ruta de prueba
app.get('/api/health', async (req, res) => {
  try {
    await AppDataSource.query('SELECT 1');
    if (process.env.NODE_ENV === 'production' && mongoose.connection.readyState !== 1) return res.status(503).json({ estatus: 'ERROR', baseDeDatos: 'conectada', auditoria: 'no disponible' });
    res.json({ estatus: 'OK', baseDeDatos: 'conectada' });
  } catch {
    res.status(503).json({ estatus: 'ERROR', baseDeDatos: 'no disponible' });
  }
});
app.use('/api/usuarios', registrarAuditoria('Usuarios'), usuarioRoutes);
app.use('/api/pacientes', registrarAuditoria('Pacientes'), pacienteRoutes);
app.use('/api/sucursales', registrarAuditoria('Sucursales'), sucursalRoutes);
app.use('/api/solicitudes-estudios', registrarAuditoria('Resultados clínicos'), solicitudRoutes);
app.use('/api/estudios', registrarAuditoria('Servicios'), estudioRoutes);
app.use('/api/servicios', registrarAuditoria('Servicios'), estudioRoutes);
app.use('/api/inventarios', registrarAuditoria('Inventario'), inventarioRoutes);
app.use('/api/ventas', ventaRoutes);
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { message: 'Demasiados intentos. Intenta nuevamente en 15 minutos.' } }));
app.use('/api/auth', registrarAuditoria('Sesiones'), authRoutes);
app.use('/api/pagos', registrarAuditoria('Cobros'), pagoRoutes);
app.use('/api/cuentas', registrarAuditoria('Cuentas financieras'), cuentaRoutes);
app.use('/api/finanzas', registrarAuditoria('Finanzas'), financialOperationRoutes);
app.use('/api/equipos', registrarAuditoria('Equipo médico'), equipmentRoutes);
app.use('/api/reportes', reporteRoutes);
app.use(errorHandler);

export default app;
