const { readFileSync, statSync, writeFileSync, createReadStream } = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const asar = require('@electron/asar');
const { serverUrl } = require('./settings.cjs');

(async () => {
  const root = join(__dirname, '..');
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const archive = join(root, 'release/win-unpacked/resources/app.asar');
  const packaged = JSON.parse(asar.extractFile(archive, 'package.json'));
  if (packaged.version !== version) throw new Error('El paquete no coincide con la versión del proyecto.');
  const files = asar.listPackage(archive).map(file => file.replaceAll('\\', '/'));
  const forbidden = files.filter(file => /(^|\/)(\.env(?:\.[^/]*)?|config\.json|uploads|tmp)(\/|$)/.test(file));
  if (forbidden.length) throw new Error('El paquete contiene archivos privados: ' + forbidden.join(', '));
  for (const required of ['desktop/main.cjs', 'desktop/setup.html', 'desktop/preload.cjs', 'desktop/deployment.json', 'apps/backend/database/005_operacion_completa.sql', 'apps/frontend/dist/index.html']) {
    if (!files.includes('/' + required)) throw new Error('Falta un archivo necesario: ' + required);
  }
  const deployment = JSON.parse(asar.extractFile(archive, 'desktop/deployment.json'));
  if (deployment.SERVER_URL) serverUrl(deployment.SERVER_URL);
  const extension = process.argv.includes('--nsis') ? 'exe' : 'msi';
  const filename = 'Sistema-Laboratorios-' + version + '-Setup.' + extension;
  const installer = join(root, 'release', filename);
  const size = statSync(installer).size;
  if (size < 1000000) throw new Error('El instalador está incompleto: no distribuir el ejecutable auxiliar.');
  const header = Buffer.alloc(8), fs = require('node:fs');
  const descriptor = fs.openSync(installer, 'r');
  try { fs.readSync(descriptor, header, 0, 8, 0); } finally { fs.closeSync(descriptor); }
  const valid = extension === 'msi' ? header.toString('hex') === 'd0cf11e0a1b11ae1' : header.subarray(0, 2).toString() === 'MZ';
  if (!valid) throw new Error('El archivo no tiene el formato de instalación esperado.');
  const hash = createHash('sha256'); for await (const chunk of createReadStream(installer)) hash.update(chunk);
  const checksum = hash.digest('hex');
  writeFileSync(installer + '.sha256', checksum + '  ' + filename + '\n');
  console.log('Instalador verificado: ' + filename + ' (' + size + ' bytes).');
  console.log('Conexión remota preconfigurada: ' + (deployment.SERVER_URL || 'ninguna'));
  console.log('Sin credenciales ni resultados locales incluidos. SHA-256 guardado.');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
