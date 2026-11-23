import { Router } from 'express';
import { getSucursales, getSucursal, createSucursal, updateSucursal } from '../controllers/sucursal.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { autorizarRoles } from '../middlewares/autorizarRoles.js';

const router = Router();
router.use(authenticate);

router.get('/', getSucursales);
router.get('/:id', getSucursal);
router.post('/', autorizarRoles('administrador'), createSucursal);
router.put('/:id', autorizarRoles('administrador'), updateSucursal);

export default router;
