// Cliente REST de solo lectura (Fetch + async/await). El monitor nunca escribe.
import { CONFIG } from './config.js';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function getJson(path, { timeoutMs = 8000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${CONFIG.API_BASE}${path}`, {
      method: 'GET', cache: 'no-store', signal: ctrl.signal, headers: { Accept: 'application/json' },
    });
    let body = null;
    try { body = await res.json(); } catch { /* cuerpo vacío */ }
    if (!res.ok) throw new ApiError(res.status, body?.detail ?? `HTTP ${res.status}`);
    return body;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, err.name === 'AbortError' ? 'Tiempo de espera agotado' : 'Red no disponible');
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  health: () => getJson('/health'),
  ready: () => getJson('/ready'),
  ultimos: () => getJson('/intentos/ultimos'),
  dashboard: (id) => getJson(`/intentos/${encodeURIComponent(id)}/dashboard`),
  eventos: (id) => getJson(`/intentos/${encodeURIComponent(id)}/eventos`),
};
