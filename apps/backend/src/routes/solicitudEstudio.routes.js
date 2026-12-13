import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate.js';
import { getSolicitudOptions, createSolicitud, getSolicitud, listSolicitudes } from '../controllers/solicitudEstudio.controller.js';
import { autorizarRoles } from '../middlewares/autorizarRoles.js';
import upload from '../middlewares/uploadHandler.js';
import { startStudy } from '../controllers/material.controller.js';
import { authorizeStudy, subirResultadoEstudio, descargarResultado } from '../controllers/resultado.controller.js';

const router = Router();
router.use(authenticate);
router.get('/opciones', getSolicitudOptions);
router.get('/', listSolicitudes);
router.post('/', createSolicitud);
router.get('/:id', getSolicitud);
router.post('/:id/iniciar', autorizarRoles('administrador', 'operativo'), startStudy);
router.post('/:id/upload', autorizarRoles('administrador', 'operativo'), authorizeStudy, upload.single('documento'), subirResultadoEstudio);
router.get('/:id/resultado', authorizeStudy, descargarResultado);
export default router;
