const { Client } = require('pg');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');

async function checkConnections(settings) {
  const result = {};
  const client = new Client({ host: settings.DB_HOST, port: Number(settings.DB_PORT), user: settings.DB_USER, password: settings.DB_PASSWORD, database: settings.DB_NAME, connectionTimeoutMillis: 6000 });
  try { await client.connect(); await client.query('SELECT 1'); result.postgres = { ok: true, message: 'PostgreSQL conectado.' }; }
  catch { result.postgres = { ok: false, message: 'No se pudo conectar a PostgreSQL. Revisa servidor, puerto, base y credenciales.' }; }
  finally { await client.end().catch(() => {}); }
  if (settings.MONGO_URI) {
    const connection = mongoose.createConnection(settings.MONGO_URI, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000 });
    try { await connection.asPromise(); await connection.db.command({ ping: 1 }); result.mongo = { ok: true, message: 'MongoDB conectado.' }; }
    catch { result.mongo = { ok: false, message: 'No se pudo conectar a MongoDB. Revisa el servidor y la cadena de conexión.' }; }
    finally { await connection.close().catch(() => {}); }
  } else result.mongo = { ok: null, message: 'MongoDB desactivado: no se guardará la bitácora.' };
  if (settings.SMTP_HOST) {
    const port = Number(settings.SMTP_PORT || 587), transport = nodemailer.createTransport({ host: settings.SMTP_HOST, port, secure: port === 465, connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 5000,
      ...(settings.SMTP_USER ? { auth: { user: settings.SMTP_USER, pass: settings.SMTP_PASS } } : {}) });
    try { await transport.verify(); result.smtp = { ok: true, message: 'Servidor SMTP accesible. No se enviaron mensajes.' }; }
    catch { result.smtp = { ok: false, message: 'No se pudo verificar SMTP. Revisa servidor, puerto y credenciales.' }; }
    finally { transport.close(); }
  } else result.smtp = { ok: null, message: 'Correo desactivado: no se enviarán notificaciones ni códigos de recuperación.' };
  return result;
}
module.exports = { checkConnections };
