import { Router } from 'express';
import { getPacientes, getPaciente, createPaciente, updatePaciente, patientHistory } from '../controllers/paciente.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { autorizarRoles } from '../middlewares/autorizarRoles.js';
import { patientScope } from '../middlewares/patientScope.js';

const router = Router();
router.use(authenticate);

router.get('/', patientScope, getPacientes);
router.post('/', autorizarRoles('administrador', 'supervisor', 'recepcion'), patientScope, createPaciente);
router.get('/:id', patientScope, getPaciente);
router.get('/:id/historial', patientScope, patientHistory);
router.put('/:id', autorizarRoles('administrador', 'supervisor', 'recepcion'), patientScope, updatePaciente);

export default router;
