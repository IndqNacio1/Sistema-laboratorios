const { existsSync, createWriteStream, createReadStream } = require('node:fs');
const { mkdir, readFile, writeFile, readdir, unlink } = require('node:fs/promises');
const { createHash } = require('node:crypto');
const { join, relative } = require('node:path');
const { Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { spawnSync } = require('node:child_process');
const { ensureLocalMongo, localMongoRoot } = require('../desktop/local-mongo.cjs');
const dotenv = require('dotenv');
const uri = 'mongodb://127.0.0.1:27017/laboratorio_logs';
(async () => {
  if (process.platform !== 'win32') throw new Error('Este asistente prepara MongoDB local en Windows.');
  const root = localMongoRoot(), manifest = join(root, 'install.json');
  await mkdir(root, { recursive: true });
  if (!existsSync(manifest)) {
    if (process.argv[2] !== 'install') throw new Error('Primero ejecuta npm run mongo:install o instala MongoDB Community como servicio.');
    const version = '8.0.40', checksum = '24f564e8287ffde78bf7504452ca077f81e3f9f80412fac52b278691da9b2720';
    const archive = join(root, 'mongodb-' + version + '.zip'), distribution = join(root, 'distribution');
    if (!existsSync(archive)) {
      console.log('Descargando MongoDB Community ' + version + ' desde el proveedor oficial...');
      const response = await fetch('https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-' + version + '.zip', { signal: AbortSignal.timeout(300000) });
      if (!response.ok) throw new Error('No se pudo descargar MongoDB: ' + response.status);
      await pipeline(Readable.fromWeb(response.body), createWriteStream(archive));
    }
    const hash = createHash('sha256'); for await (const chunk of createReadStream(archive)) hash.update(chunk);
    if (hash.digest('hex') !== checksum) throw new Error('La descarga no coincide con el SHA-256 oficial; no se ejecutó.');
    await mkdir(distribution, { recursive: true });
    const folderName = 'mongodb-win32-x86_64-windows-' + version;
    const expanded = spawnSync('tar.exe', ['-xf', archive, '-C', distribution, folderName + '/bin/mongod.exe', folderName + '/LICENSE-Community.txt', folderName + '/MPL-2', folderName + '/THIRD-PARTY-NOTICES'], { encoding: 'utf8', windowsHide: true });
    if (expanded.status !== 0) throw new Error('No se pudo extraer MongoDB.');
    const folders = await readdir(distribution, { withFileTypes: true });
    const folder = folders.find((v) => v.isDirectory() && existsSync(join(distribution, v.name, 'bin/mongod.exe')));
    if (!folder) throw new Error('La descarga no contiene el servidor esperado.');
    await writeFile(manifest, JSON.stringify({ version, executable: relative(root, join(distribution, folder.name, 'bin/mongod.exe')), sha256: checksum }, null, 2));
    await unlink(archive);
  }
  if (!await ensureLocalMongo(uri)) throw new Error('MongoDB no pudo iniciarse. Revisa el registro mongo.log en su carpeta local.');
  const mongoose = require('mongoose'), connection = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
  try { await connection.db.command({ ping: 1 }); } finally { await connection.close(); }
  const envPath = join(__dirname, '../apps/backend/.env');
  if (existsSync(envPath) && !dotenv.parse(await readFile(envPath)).MONGO_URI) await writeFile(envPath, (await readFile(envPath, 'utf8')).trimEnd() + '\nMONGO_URI=' + uri + '\n', { mode: 0o600 });
  console.log('MongoDB local listo en 127.0.0.1:27017. Datos: ' + join(root, 'data'));
})().catch((error) => { console.error(error.message); process.exitCode = 1; });
