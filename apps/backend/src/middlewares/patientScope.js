import { AppDataSource } from '../config/db.js';
import { PacienteSchema } from '../entities/Laboratorio.js';

export async function patientScope(req, res, next) {
  if (req.user.rol === 'administrador') return next();
  try {
    if (req.params.id) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.id)) return res.status(400).json({ message: 'El identificador no es válido.' });
      const patient = await AppDataSource.getRepository(PacienteSchema).findOneBy({ id: req.params.id });
      if (!patient) return res.status(404).json({ message: 'Paciente no encontrado.' });
      if (patient.sucursalId !== req.user.sucursalId) return res.status(403).json({ message: 'El paciente pertenece a otra sucursal.' });
    }
    if (req.method === 'GET') {
      if (req.query.sucursalId && req.query.sucursalId !== req.user.sucursalId) return res.status(403).json({ message: 'No puedes consultar otra sucursal.' });
      req.query.sucursalId = req.user.sucursalId;
    } else {
      if (req.body?.sucursalId && req.body.sucursalId !== req.user.sucursalId) return res.status(403).json({ message: 'No puedes asignar otra sucursal.' });
      req.body = { ...req.body, sucursalId: req.user.sucursalId };
    }
    next();
  } catch { res.status(500).json({ message: 'No se pudo verificar el acceso al paciente.' }); }
}
