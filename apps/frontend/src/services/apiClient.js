import { clearSession, getSessionToken } from './session.js';

const apiUrl = (import.meta.env?.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');

export async function requestJson(path, { method = 'GET', body, signal, conflictMessage, unauthorizedMessage, forbiddenMessage, formData, responseType } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeout = setTimeout(abort, 15000);
  signal?.addEventListener('abort', abort, { once: true });
  if (signal?.aborted) controller.abort();
  try {
    const token = getSessionToken();
    const response = await fetch(`${apiUrl}${path}`, {
      method,
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      ...(formData ? { body: formData } : {}),
      signal: controller.signal,
    });
    const data = response.ok && responseType === 'blob' ? await response.blob() : await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401) {
        clearSession();
        throw Object.assign(new Error(unauthorizedMessage || 'Tu sesion no es valida. Inicia sesion nuevamente.'), { status: 401 });
      }
      if (response.status === 403) throw Object.assign(new Error(forbiddenMessage || 'No tienes permiso para realizar esta accion.'), { status: 403 });
      if (response.status === 409 && conflictMessage) throw new Error(conflictMessage);
      throw new Error(data?.message || data?.mensaje || 'No se pudo completar la solicitud.');
    }
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted) throw new Error('La solicitud tardo demasiado. Intenta nuevamente.');
    if (error instanceof TypeError) throw new Error('No se pudo conectar con el servidor. Intenta nuevamente.');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}
