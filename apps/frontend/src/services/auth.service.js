import api from './api.js';

export const iniciarSesion = async (correo, password) => {
  try {
    const respuesta = await api.post('/auth/login', { correo, password });
    const { token, usuario } = respuesta.data;

    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuario));

    return usuario;
  } catch (error) {
    const mensajeError = error.response?.data?.error || 'Error de conexión con el servidor';
    throw new Error(mensajeError);
  }
};

export const cerrarSesion = async () => {
  try {
    if (localStorage.getItem('token')) {
      await api.post('/auth/logout');
    }
  } catch {
    // Si el token ya había expirado en el backend, continuamos limpiando el cliente
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = '/login';
  }
};

export const obtenerUsuarioActual = () => {
  try {
    const raw = localStorage.getItem('usuario');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const estaAutenticado = () => Boolean(localStorage.getItem('token'));
