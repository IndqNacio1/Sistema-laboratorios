import { requestJson } from './apiClient.js';

export const usersEndpoints = { list: '/usuarios', create: '/usuarios' };
const requestUsers = (options) => requestJson(usersEndpoints.list, {
  ...options, conflictMessage: 'El correo ya esta registrado.',
});

export async function getUsers(options) {
  const data = await requestUsers(options);
  const rows = Array.isArray(data) ? data : data?.data;
  if (!Array.isArray(rows)) throw new Error('El servidor devolvio un listado de usuarios no valido.');
  return rows.map(({ id, nombre, apellidos, correo, rol, sucursalId, sucursalNombre, estatus, updated_at }) =>
    ({ id, nombre, apellidos: apellidos || '', correo, rol, sucursalId, sucursalNombre, estatus, updated_at }));
}

export async function updateUser(user) {
  const { nombre, apellidos, correo, rol, sucursalId, estatus, updated_at } = user;
  const saved = await requestJson('/usuarios/' + encodeURIComponent(user.id), {
    method: 'PUT', body: { nombre: nombre.trim(), apellidos: apellidos.trim(), correo: correo.trim(), rol, sucursalId, estatus, updated_at },
  });
  if (saved?.id !== user.id) throw new Error('No se pudo confirmar la actualización. Vuelve a consultar el listado.');
  return saved;
}

export function getUserPayload(formValues) {
  return {
    nombre: formValues.nombre.trim(), correo: formValues.correo.trim(),
    password: formValues.password, rol: formValues.rol,
    ...(formValues.sucursalId ? { sucursalId: formValues.sucursalId } : {}),
    ...(formValues.apellidos ? { apellidos: formValues.apellidos.trim() } : {}),
  };
}

export async function getRegistrationOptions(options) {
  const data = await requestJson('/usuarios/opciones-registro', options);
  if (!Array.isArray(data?.sucursales) || !Array.isArray(data?.roles)) throw new Error('No se pudieron cargar las opciones de registro.');
  return data;
}

export async function createUser(formValues) {
  const data = await requestUsers({ method: 'POST', body: getUserPayload(formValues) });
  if (!data?.id) throw new Error('No se pudo confirmar el registro. Actualiza el listado antes de intentar nuevamente.');
  const { id, nombre, correo, rol } = data;
  return { id, nombre, correo, rol };
}
