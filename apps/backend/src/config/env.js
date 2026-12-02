import 'dotenv/config';

const VARIABLES_OBLIGATORIAS = [
  'JWT_SECRET',
  'DB_HOST',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'MONGO_URI',
];

export const validarEntorno = () => {
  const faltantes = VARIABLES_OBLIGATORIAS.filter(
    (clave) => !process.env[clave] || String(process.env[clave]).trim() === ''
  );

  if (faltantes.length > 0) {
    console.error(`FATAL: Faltan variables de entorno obligatorias: ${faltantes.join(', ')}`);
    process.exit(1);
  }
};
