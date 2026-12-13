import { Router } from "express";
import { crearPago, obtenerPagos, consultarCobro, paymentAccounts } from "../controllers/pago.controller.js";
import { verificarToken } from "../middlewares/auth.middleware.js";
import { autorizarRoles } from "../middlewares/autorizarRoles.js";
import { registrarAuditoria } from "../middlewares/auditoria.js";

const router = Router();
router.get('/cuentas', verificarToken, autorizarRoles('administrador', 'recepcion'), paymentAccounts);
router.get("/estudio/:id", verificarToken, autorizarRoles("administrador", "supervisor", "recepcion"), consultarCobro);

router.post("/", verificarToken, autorizarRoles("administrador", "recepcion"), registrarAuditoria("Pagos y Finanzas"), crearPago);
router.get("/", verificarToken, autorizarRoles("administrador", "supervisor", "recepcion"), obtenerPagos);

export default router;
