import { Router } from 'express';
import { login, getSession, logout } from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import rateLimit from 'express-rate-limit';
import { requestRecovery, resetPassword } from '../controllers/recovery.controller.js';

const router = Router();
const recoveryLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { message: 'Demasiados intentos de recuperación. Intenta más tarde.' } });
router.post('/recuperar', recoveryLimit, requestRecovery);
router.post('/restablecer', recoveryLimit, resetPassword);

router.post('/login', login);
router.get('/me', authenticate, getSession);
router.post('/logout', authenticate, logout);

export default router;

