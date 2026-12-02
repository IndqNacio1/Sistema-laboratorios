import { Router } from "express";
import { obtenerResumenGeneral, obtenerBitacora, obtenerFiltros } from "../controllers/reporte.controller.js";
import { verificarToken } from "../middlewares/auth.middleware.js";
import { autorizarRoles } from "../middlewares/autorizarRoles.js";
import { registrarAuditoria } from "../middlewares/auditoria.js";

const router = Router();

router.get("/resumen", verificarToken, autorizarRoles("administrador", "supervisor"), registrarAuditoria('Reportes Financieros'), obtenerResumenGeneral);
router.get("/filtros", verificarToken, autorizarRoles("administrador", "supervisor"), obtenerFiltros);
router.get("/bitacora", verificarToken, autorizarRoles("administrador", "supervisor"), obtenerBitacora);
router.get('/auditoria', verificarToken, autorizarRoles('administrador', 'supervisor'), obtenerBitacora);

export default router;
