const { app, BrowserWindow, ipcMain, Menu, shell, net } = require('electron');
const { mkdirSync } = require('node:fs');
const { mkdir } = require('node:fs/promises');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const express = require('express');
const { readSettings, validateSettings, saveSettings, publicSettings, keys } = require('./settings.cjs');
const { prepareDatabase } = require('./database.cjs');
const { checkConnections } = require('./connections.cjs');
const { ensureLocalMongo } = require('./local-mongo.cjs');

app.setName('Sistema de Laboratorios');
if (process.env.LAB_DESKTOP_PROFILE) {
  const profile = resolve(process.env.LAB_DESKTOP_PROFILE);
  mkdirSync(profile, { recursive: true });
  app.setPath('userData', profile);
}

const root = app.getAppPath();
const directory = app.getPath('userData');
const setupFile = pathToFileURL(join(__dirname, 'setup.html')).href;
const loadingFile = pathToFileURL(join(__dirname, 'loading.html')).href;
let window, server, dataSource, mongoose, settings, origin, lastError = '', quitting = false;

function connectionMessage(error) {
  if (error.code === '28P01') return 'PostgreSQL rechazó el usuario o la contraseña. Revisa la conexión.';
  if (error.code === '3D000') return 'La base de datos no existe. Créala en PostgreSQL y vuelve a conectar.';
  if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') return 'No se pudo conectar con PostgreSQL. Comprueba que el servidor esté disponible.';
  return error.message || 'No se pudo iniciar el laboratorio.';
}

function requireSetup(event) {
  if (!window || event.sender !== window.webContents || event.sender.getURL() !== setupFile) throw new Error('Acción no permitida.');
}

async function showSetup(message = '') {
  lastError = message;
  await window.loadFile(join(__dirname, 'setup.html'));
}

async function startBackend() {
  if (settings.CONNECTION_MODE === 'remote') {
    settings = validateSettings(settings);
    const checked = await checkConnections(settings, (...args) => net.fetch(...args));
    if (!checked.servidor.ok) throw new Error(checked.servidor.message);
    origin = settings.SERVER_URL;
    await window.loadURL(origin);
    return;
  }
  await prepareDatabase(root, settings);
  for (const key of keys) process.env[key] = String(settings[key] || '');
  process.env.RESULTS_DIR = join(directory, 'resultados');
  const db = await import(pathToFileURL(join(root, 'apps/backend/src/config/db.js')).href);
  dataSource = db.AppDataSource;
  dataSource.setOptions({ extra: { connectionTimeoutMillis: 8000 } });
  await dataSource.initialize();
  mongoose = require('mongoose');
  await ensureLocalMongo(settings.MONGO_URI);
  const mongo = await import(pathToFileURL(join(root, 'apps/backend/src/config/mongo.js')).href);
  await mongo.conectarMongoDB();
  const { default: api } = await import(pathToFileURL(join(root, 'apps/backend/src/app.js')).href);
  const local = express();
  local.disable('x-powered-by');
  local.use((req, res, next) => {
    res.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    next();
  });
  local.use(api);
  local.use('/api', (req, res) => res.status(404).json({ message: 'Ruta no disponible.' }));
  const frontend = join(root, 'apps/frontend/dist');
  local.use(express.static(frontend, { index: false }));
  local.get('*', (req, res) => res.sendFile(join(frontend, 'index.html')));
  server = await new Promise((resolveServer, reject) => {
    const instance = local.listen(0, '127.0.0.1', () => resolveServer(instance));
    instance.once('error', reject);
  });
  origin = 'http://127.0.0.1:' + server.address().port;
  console.log('Laboratorio listo en ' + origin);
  await window.loadURL(origin);
}

async function shutdown() {
  if (server) {
    const timeout = setTimeout(() => server.closeAllConnections(), 5000);
    await new Promise((resolveClose) => server.close(resolveClose));
    clearTimeout(timeout);
  }
  if (dataSource?.isInitialized) await dataSource.destroy();
  if (mongoose) await mongoose.disconnect();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', (event) => {
    if (quitting) return;
    event.preventDefault();
    quitting = true;
    shutdown().catch(() => {}).finally(() => app.quit());
  });
  app.whenReady().then(async () => {
    await mkdir(directory, { recursive: true });
    window = new BrowserWindow({
      width: 1360, height: 900, minWidth: 1080, minHeight: 720,
      title: 'Sistema de Laboratorios', backgroundColor: '#f1f5f9', show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, preload: join(__dirname, 'preload.cjs') },
    });
    window.once('ready-to-show', () => window.show());
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', (event, target) => {
      const trustedFile = target === setupFile || target === loadingFile;
      if (!trustedFile && (!origin || new URL(target).origin !== origin)) event.preventDefault();
    });
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Laboratorio', submenu: [
        { label: 'Conexión y configuración', click: () => showSetup().catch(() => {}) },
        { type: 'separator' }, { role: 'quit', label: 'Salir' },
      ] },
      { role: 'editMenu', label: 'Edición' },
      { label: 'Vista', submenu: [{ role: 'reload', label: 'Recargar' }, { role: 'resetZoom', label: 'Restablecer tamaño' }, { role: 'zoomIn', label: 'Acercar' }, { role: 'zoomOut', label: 'Alejar' }, { role: 'togglefullscreen', label: 'Pantalla completa' }] },
    ]));
    ipcMain.handle('setup:read', (event) => {
      requireSetup(event);
      return { settings: publicSettings(settings || undefined), message: lastError };
    });
    ipcMain.handle('setup:folder', async (event) => {
      requireSetup(event);
      await shell.openPath(directory);
    });
    ipcMain.handle('setup:check', async (event, values) => {
      requireSetup(event);
      try {
        const next = validateSettings(values, settings || {});
        return { ok: true, services: await checkConnections(next, (...args) => net.fetch(...args)) };
      } catch { return { ok: false, message: 'Revisa los datos de conexión antes de comprobarlos.' }; }
    });
    ipcMain.handle('setup:save', async (event, values) => {
      requireSetup(event);
      try {
        if (!values || typeof values !== 'object') throw new Error('Revisa la configuración.');
        const next = validateSettings(values, settings || {});
        if (next.CONNECTION_MODE === 'remote') {
          const checked = await checkConnections(next, (...args) => net.fetch(...args));
          if (!checked.servidor.ok) throw new Error(checked.servidor.message);
        } else await prepareDatabase(root, next, { email: values.adminEmail, password: values.adminPassword });
        await saveSettings(directory, next);
        setTimeout(() => { app.relaunch(); app.quit(); }, 200);
        return { ok: true };
      } catch (error) { return { ok: false, message: connectionMessage(error) }; }
    });
    await window.loadFile(join(__dirname, 'loading.html'));
    try {
      settings = await readSettings(directory, app.isPackaged ? null : join(root, 'apps/backend/.env'), join(__dirname, 'deployment.json'));
      if (!settings) return await showSetup();
      await startBackend();
    } catch (error) { await showSetup(connectionMessage(error)); }
  }).catch((error) => { console.error('No se pudo abrir el laboratorio: ' + connectionMessage(error)); app.quit(); });
}
