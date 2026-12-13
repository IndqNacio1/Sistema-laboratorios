const { existsSync } = require('node:fs');
const { readFile, mkdir } = require('node:fs/promises');
const { join, resolve, sep } = require('node:path');
const { homedir } = require('node:os');
const { spawn } = require('node:child_process');
const net = require('node:net');
const localMongoRoot = () => join(process.env.LOCALAPPDATA || join(homedir(), 'AppData/Local'), 'SistemaLaboratorios', 'MongoDB');
function listening() {
  return new Promise((done) => {
    const socket = net.connect({ host: '127.0.0.1', port: 27017 });
    let finished = false;
    const end = (value) => { if (finished) return; finished = true; socket.destroy(); done(value); };
    socket.setTimeout(600); socket.once('connect', () => end(true)); socket.once('error', () => end(false)); socket.once('timeout', () => end(false));
  });
}
async function ensureLocalMongo(uri) {
  if (process.platform !== 'win32' || !/^mongodb:\/\/(127\.0\.0\.1|localhost):27017(?:\/[^?]*)?(?:\?.*)?$/.test(uri || '')) return false;
  if (await listening()) return true;
  const root = localMongoRoot(), manifest = join(root, 'install.json');
  if (!existsSync(manifest)) return false;
  const config = JSON.parse(await readFile(manifest, 'utf8'));
  const executable = resolve(root, config.executable || '');
  if (!executable.startsWith(resolve(root) + sep) || !executable.endsWith(sep + 'mongod.exe') || !existsSync(executable)) return false;
  const directory = join(root, 'data'); await mkdir(directory, { recursive: true });
  const child = spawn(executable, ['--dbpath', directory, '--bind_ip', '127.0.0.1', '--port', '27017', '--logpath', join(root, 'mongo.log'), '--logappend'], { detached: true, windowsHide: true, stdio: 'ignore' });
  let failed = false; child.once('error', () => { failed = true; }); child.unref();
  for (let attempt = 0; attempt < 40; attempt++) { if (failed) return false; if (await listening()) return true; await new Promise((done) => setTimeout(done, 250)); }
  return false;
}
module.exports = { ensureLocalMongo, localMongoRoot };
