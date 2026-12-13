import { AppDataSource } from '../config/db.js';
import mongoose from 'mongoose';
export async function systemStatus(req, res) {
  let postgres = false;
  try { await AppDataSource.query('SELECT 1'); postgres = true; } catch {}
  res.json({ postgres, mongo: mongoose.connection.readyState === 1,
    correo: process.env.SMTP_TEST_MODE === 'true' ? 'pruebas' : process.env.SMTP_HOST && process.env.SMTP_FROM ? 'configurado' : 'sin_configurar',
    fecha: new Date().toISOString() });
}
