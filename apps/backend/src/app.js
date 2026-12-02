import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { AppDataSource } from './config/db.js';
import usuarioRoutes from './routes/usuario.routes.js';
import pacienteRoutes from './routes/paciente.routes.js';
import estudioRoutes from './routes/estudio.routes.js';
import inventarioRoutes from './routes/inventario.routes.js';
import ventaRoutes from './routes/venta.routes.js';
import authRoutes from './routes/auth.routes.js';
import errorHandler from './middlewares/errorHandler.js';
import sucursalRoutes from './routes/sucursal.routes.js';
import { conectarMongoDB } from './config/mongo.js';
import { verificarToken } from './middlewares/auth.middleware.js';
import pagoRoutes from './routes/pago.routes.js';
import reporteRoutes from './routes/reporte.routes.js';

const app = express();

// ==========================================
// 1. MIDDLEWARES GLOBALES
// ==========================================
const origenesPermitidos = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
  : ['http://localhost:4200', 'http://localhost:5173'];

app.use(cors({
  origin: origenesPermitidos,
  methods: 'GET,POST,PUT,DELETE',
  credentials: true,
}));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Demasiadas peticiones desde esta IP, intenta de nuevo en 15 minutos.' },
});
app.use(apiLimiter);

// Límite estricto de payload JSON (1 MB)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// ==========================================
// 2. RUTAS
// ==========================================
app.get('/api/health', (req, res) => {
  res.status(200).json({
    estatus: 'OK',
    mensaje: 'El servidor del laboratorio está corriendo perfectamente',
    tiempo: new Date(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/usuarios', verificarToken, usuarioRoutes);
app.use('/api/pacientes', verificarToken, pacienteRoutes);
app.use('/api/estudios', verificarToken, estudioRoutes);
app.use('/api/inventarios', verificarToken, inventarioRoutes);
app.use('/api/ventas', verificarToken, ventaRoutes);
app.use('/api/sucursales', verificarToken, sucursalRoutes);
app.use('/api/pagos', verificarToken, pagoRoutes);
app.use('/api/reportes', verificarToken, reporteRoutes);

// ==========================================
// 3. MANEJADOR DE ERRORES
// ==========================================
app.use(errorHandler);

// ==========================================
// 4. INICIALIZACIÓN DE BASES DE DATOS
// ==========================================
export const inicializarBasesDeDatos = async () => {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
    console.log('¡Conexión a la base de datos PostgreSQL exitosa!');
  }
  await conectarMongoDB();
};

export default app;
