import mongoose from 'mongoose';

const bitacoraSchema = new mongoose.Schema({
  usuario: { type: String, required: true },
  sucursalId: { type: String, index: true },
  accion: { type: String, required: true },
  modulo: { type: String, required: true },
  detalles: { type: mongoose.Schema.Types.Mixed },
  fecha: { type: Date, default: Date.now },
}, { bufferCommands: false });

export const Bitacora = mongoose.model('Bitacora', bitacoraSchema);
