import nodemailer from 'nodemailer';

export async function notificarResultadosListos(destinatario) {
  if (!destinatario) return 'sin_destinatario';
  const test = process.env.SMTP_TEST_MODE === 'true';
  if (!test && (!process.env.SMTP_HOST || !process.env.SMTP_FROM)) return 'sin_configurar';
  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport(test ? { streamTransport: true, buffer: true } : {
    host: process.env.SMTP_HOST, port, secure: port === 465,
    connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000,
    ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } } : {}),
  });
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || 'laboratorio@example.test', to: destinatario,
      subject: 'Resultados disponibles',
      text: 'Sus resultados de laboratorio están disponibles. Contacte a recepción para obtenerlos.',
    });
    return test ? 'prueba' : 'enviado';
  } catch {
    return 'fallido';
  } finally {
    transporter.close();
  }
}
