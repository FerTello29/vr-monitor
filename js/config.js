// Configuración pública del monitor (sin secretos).
// Sustituya PROYECTO y DOMINIO por los suyos antes de publicar en GitHub Pages.
const params = new URLSearchParams(location.search);

export const CONFIG = Object.freeze({
  // REST a través del proxy Vercel (HTTPS). Evita Mixed Content desde GitHub Pages.
  API_BASE: params.get('api') ?? 'https://vr-proxy-kappa.vercel.app/api',
  // WSS directo a EC2/Nginx (Vercel no transporta WebSockets).
  WS_URL: params.get('ws') ?? 'wss://vr-fertello.duckdns.org/ws/monitor',
  HEALTH_INTERVAL_MS: 15000,
  HEARTBEAT_TIMEOUT_MS: 60000,
  RECONNECT_BASE_MS: 1000,
  RECONNECT_MAX_MS: 30000,
  MAX_FILAS: 10,
});
