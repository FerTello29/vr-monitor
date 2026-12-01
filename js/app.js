// Monitor remoto: snapshot inicial por WSS, recuperación por REST (Vercel) al reconectar.
import { api } from './api.js';
import { CONFIG } from './config.js';
import { MonitorState } from './state.js';
import * as ui from './ui.js';
import { MonitorSocket } from './ws.js';
import { EVENTOS } from './format.js';

const state = new MonitorState();

function renderTodo() {
  ui.renderResumen(state);
  ui.renderTabla(state);
  ui.renderActividad(state);
}

async function recuperarPorRest() {
  const versionInicial = state.version;
  try {
    const ultimos = await api.ultimos();
    const dashboard = ultimos.length ? await api.dashboard(ultimos[0].id_intento) : null;
    // Si durante la consulta llegó un snapshot WSS más nuevo, se descarta el dato REST.
    if (state.version !== versionInicial) return;
    state.aplicarRest(ultimos, dashboard);
    renderTodo();
    ui.mostrarError(null);
  } catch (err) {
    ui.mostrarError(`No se pudo recuperar el histórico por REST: ${err.message}`);
  }
}

async function comprobarSalud() {
  try {
    await api.health();
    ui.renderConexion('estado-api', 'ok', 'FastAPI responde');
  } catch (err) {
    ui.renderConexion('estado-api', 'error', err.message);
  }
  try {
    await api.ready();
    ui.renderConexion('estado-rds', 'ok', 'RDS disponible');
  } catch (err) {
    ui.renderConexion('estado-rds', 'error', err.status === 503 ? 'RDS no disponible' : err.message);
  }
}

const socket = new MonitorSocket({
  onStatus(estado, info = '') {
    const detalle = info === 'heartbeat' ? `heartbeat ${new Date().toLocaleTimeString()}` : info;
    ui.renderConexion('estado-wss', estado, detalle);
  },
  onMessage(msg) {
    if (msg.evento === 'error') { ui.mostrarError(msg.detail ?? 'Error del servidor'); return; }
    if (!state.aplicarSnapshot(msg)) return; // mensaje antiguo
    ui.mostrarError(null);
    renderTodo();
    if (msg.evento !== 'snapshot') ui.anunciar(`${EVENTOS[msg.evento] ?? msg.evento}, intento ${msg.id_intento_modificado}`);
  },
  onReconnect() {
    // El servidor ya envía un snapshot al conectar; REST cubre el hueco si WSS tarda.
    recuperarPorRest();
  },
});

function aplicarTema() {
  const oscuro = matchMedia('(prefers-color-scheme: dark)');
  const set = () => document.documentElement.setAttribute('data-bs-theme', oscuro.matches ? 'dark' : 'light');
  set();
  oscuro.addEventListener('change', set);
}

function iniciar() {
  aplicarTema();
  ui.crearContenedores();
  document.getElementById('cfg-api').textContent = CONFIG.API_BASE;
  document.getElementById('cfg-ws').textContent = CONFIG.WS_URL;
  renderTodo();
  socket.connect();
  recuperarPorRest(); // por si WSS falla en el primer intento
  comprobarSalud();
  setInterval(comprobarSalud, CONFIG.HEALTH_INTERVAL_MS);
  setInterval(() => ui.renderReloj(state), 250);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { socket.pedirSnapshot(); comprobarSalud(); }
  });
  document.getElementById('btn-resync').addEventListener('click', () => { socket.pedirSnapshot(); recuperarPorRest(); });
}

iniciar();
