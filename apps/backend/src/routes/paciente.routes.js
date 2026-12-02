import { Router } from "express";
import {
  getPacientes,
  getPacienteById,
  createPaciente,
  updatePaciente,
} from "../controllers/paciente.controller.js";
import { verificarToken } from "../middlewares/auth.middleware.js";
import { autorizarRoles } from "../middlewares/autorizarRoles.js";
import { registrarAuditoria } from "../middlewares/auditoria.js";
import { validarUUIDParam } from "../middlewares/validacion.middleware.js";

const router = Router();

router.get("/", verificarToken, getPacientes);
router.get("/:id", verificarToken, validarUUIDParam("id"), getPacienteById);
router.post(
  "/",
  verificarToken,
  autorizarRoles("admin", "administrador", "recepcionista"),
  registrarAuditoria("Pacientes"),
  createPaciente
);
router.put(
  "/:id",
  verificarToken,
  validarUUIDParam("id"),
  autorizarRoles("admin", "administrador", "recepcionista"),
  registrarAuditoria("Pacientes"),
  updatePaciente
);

export default router;
