import express from 'express';
import { join } from 'node:path';
import api from './app.js';

export function createWebApp(frontend) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
  api.set('trust proxy', app.get('trust proxy'));
  app.use((req, res, next) => {
    res.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use(api);
  app.use('/api', (req, res) => res.status(404).json({ message: 'Ruta no disponible.' }));
  if (frontend) {
    app.use(express.static(frontend, { index: false }));
    app.get('*', (req, res) => res.sendFile(join(frontend, 'index.html')));
  }
  return app;
}
