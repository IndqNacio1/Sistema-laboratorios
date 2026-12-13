import { Router } from 'express';
import { getEstudios, createEstudio, getServicio, updateServicio } from '../controllers/estudio.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { autorizarRoles } from '../middlewares/autorizarRoles.js';
import upload from '../middlewares/uploadHandler.js';
import { authorizeStudy, subirResultadoEstudio } from '../controllers/resultado.controller.js';
import { getMaterials, setMaterials } from '../controllers/material.controller.js';

const router = Router();
router.use(authenticate);

router.get('/', getEstudios);
router.post('/', autorizarRoles('administrador'), createEstudio);
router.get('/:id', getServicio);
router.get('/:id/materiales', getMaterials);
router.put('/:id/materiales', autorizarRoles('administrador'), setMaterials);
router.put('/:id', autorizarRoles('administrador'), updateServicio);
router.post('/:id/upload', autorizarRoles('administrador', 'operativo'), authorizeStudy, upload.single('documento'), subirResultadoEstudio);

export default router;
