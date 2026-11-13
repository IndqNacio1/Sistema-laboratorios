import { Router } from 'express';
import { getInventario, createInventario } from '../controllers/inventario.controller.js';
import { createMovimiento, listMovimientos } from '../controllers/movimientoInventario.controller.js';
import { authenticate } from '../middlewares/authenticate.js';

const router = Router();

const canManage = (req) => ['administrador', 'supervisor'].includes(req.user.rol);
const manage = (req, res, next) => {
  if (canManage(req)) return next();
  res.status(403).json({ message: 'Tu cuenta no puede gestionar inventario.' });
};

router.use(authenticate);
router.get('/', (req, res, next) => {
  if (canManage(req) || req.user.rol === 'operativo') return next();
  res.status(403).json({ message: 'Tu cuenta no puede consultar inventario.' });
}, getInventario);
router.post('/', manage, createInventario);
router.get('/movimientos', manage, listMovimientos);
router.post('/movimientos', manage, createMovimiento);

export default router;
