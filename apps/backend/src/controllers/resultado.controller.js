import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDataSource } from '../config/db.js';
import { EstudioPacienteSchema, PacienteSchema } from '../entities/Laboratorio.js';
import { notificarResultadosListos } from '../services/email.service.js';
import { consumeMaterials } from '../services/materials.service.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const resultsDirectory = () => process.env.RESULTS_DIR || fileURLToPath(new URL('../../uploads/', import.meta.url));
const fail = (status, message) => Object.assign(new Error(message), { status });

export async function authorizeStudy(req, res, next) {
  if (!uuid.test(req.params.id)) return res.status(400).json({ message: 'El folio no es válido.' });
  try {
    const study = await AppDataSource.getRepository(EstudioPacienteSchema).findOneBy({ id: req.params.id });
    if (!study) return res.status(404).json({ message: 'No se encontró el estudio.' });
    const patient = await AppDataSource.getRepository(PacienteSchema).findOneByOrFail({ id: study.pacienteId });
    if (req.user.rol !== 'administrador' && patient.sucursalId !== req.user.sucursalId) return res.status(403).json({ message: 'El estudio pertenece a otra sucursal.' });
    req.study = study;
    next();
  } catch {
    res.status(500).json({ message: 'No se pudo consultar el estudio.' });
  }
}

export async function subirResultadoEstudio(req, res, next) {
  if (!req.file || req.file.buffer.subarray(0, 5).toString() !== '%PDF-') {
    return res.status(400).json({ message: 'Adjunta un archivo PDF válido.' });
  }
  const filename = randomUUID() + '.pdf';
  const file = join(resultsDirectory(), filename);
  let committed = false;
  try {
    await mkdir(resultsDirectory(), { recursive: true });
    await writeFile(file, req.file.buffer, { flag: 'wx' });
    const result = await AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(EstudioPacienteSchema);
      const study = await repo.findOne({ where: { id: req.params.id }, lock: { mode: 'pessimistic_write' } });
      if (!study || study.estado === 'cancelado') throw fail(409, 'El estudio no admite resultados.');
      const patient = await manager.getRepository(PacienteSchema).findOne({ where: { id: study.pacienteId }, lock: { mode: 'pessimistic_read' } });
      if (req.user.rol !== 'administrador' && patient.sucursalId !== req.user.sucursalId) throw fail(403, 'El paciente cambió de sucursal.');
      const previous = study.rutaPdf;
      await consumeMaterials(manager, study, req.user.id);
      await repo.update(study.id, { rutaPdf: filename, estado: 'completado', resultadoSubidoPor: req.user.id, resultadoSubidoAt: new Date() });
      return { previous, patient, study: await repo.findOneByOrFail({ id: study.id }) };
    });
    committed = true;
    if (result.previous && /^[a-f0-9-]{36}\.pdf$/.test(result.previous)) {
      await unlink(join(resultsDirectory(), result.previous)).catch(() => {});
    }
    const notificacion = await notificarResultadosListos(result.patient.correo);
    res.json({ id: result.study.id, estado: result.study.estado, resultadoSubidoPor: result.study.resultadoSubidoPor,
      resultadoSubidoAt: result.study.resultadoSubidoAt, notificacion });
  } catch (error) {
    if (!committed) await unlink(file).catch(() => {});
    next(error);
  }
}

export async function descargarResultado(req, res, next) {
  const filename = req.study.rutaPdf;
  if (!filename || !/^[a-f0-9-]{36}\.pdf$/.test(filename)) return res.status(404).json({ message: 'El estudio no tiene un resultado PDF.' });
  try {
    const data = await readFile(join(resultsDirectory(), filename));
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="resultado.pdf"', 'Cache-Control': 'no-store' }).send(data);
  } catch (error) {
    if (error.code === 'ENOENT') return res.status(404).json({ message: 'El archivo no está disponible.' });
    next(error);
  }
}
