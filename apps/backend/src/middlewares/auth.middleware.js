import { authenticate } from './authenticate.js';

export function verificarToken(req, res, next) {
  return authenticate(req, res, () => {
    req.usuario = req.user;
    next();
  });
}
