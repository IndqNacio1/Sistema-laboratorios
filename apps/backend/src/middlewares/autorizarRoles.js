export const autorizarRoles = (...roles) => (req, res, next) => {
  const user = req.user || req.usuario;
  if (!user) return res.status(401).json({ message: 'Inicia sesión para continuar.' });
  if (!roles.includes(user.rol)) return res.status(403).json({ message: 'No tienes permiso para realizar esta acción.' });
  next();
};
