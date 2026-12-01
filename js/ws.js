// Cliente WSS con reconexión exponencial + jitter, heartbeat y control de versión.
import { CONFIG } from './config.js';

export class MonitorSocket {
  /** @param {{onMessage:(m:object)=>void, onStatus:(s:string, info?:string)=>void, onReconnect?:()=>void}} handlers */
  constructor(handlers) {
    this.h = handlers;
    this.ws = null;
    this.intentos = 0;
    this.timerReconexion = null;
    this.timerVigilancia = null;
    this.ultimoMensaje = 0;
    this.detenido = false;
  }

  connect() {
    this.detenido = false;
    clearTimeout(this.timerReconexion);
    this.h.onStatus('connecting');
    let ws;
    try {
      ws = new WebSocket(CONFIG.WS_URL);
    } catch (e) {
      this.h.onStatus('error', 'URL WSS inválida');
      this.#programarReconexion();
      return;
    }
    this.ws = ws;
    ws.addEventListener('open', () => {
      const reconexion = this.intentos > 0;
      this.intentos = 0;
      this.ultimoMensaje = Date.now();
      this.h.onStatus('open');
      this.#vigilar();
      if (reconexion) this.h.onReconnect?.();
    });
    ws.addEventListener('message', (ev) => {
      this.ultimoMensaje = Date.now();
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.evento === 'heartbeat' || msg.evento === 'pong') { this.h.onStatus('open', 'heartbeat'); return; }
      this.h.onMessage(msg);
    });
    ws.addEventListener('close', (ev) => {
      clearInterval(this.timerVigilancia);
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.detenido) { this.h.onStatus('closed'); return; }
      this.h.onStatus('closed', ev.code === 1008 ? 'Origin no permitido (1008)' : `código ${ev.code}`);
      this.#programarReconexion();
    });
    ws.addEventListener('error', () => this.h.onStatus('error', 'error de conexión'));
  }

  pedirSnapshot() {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ tipo: 'snapshot' }));
  }

  close() {
    this.detenido = true;
    clearTimeout(this.timerReconexion);
    clearInterval(this.timerVigilancia);
    this.ws?.close(1000);
  }

  #vigilar() {
    clearInterval(this.timerVigilancia);
    this.timerVigilancia = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      if (Date.now() - this.ultimoMensaje > CONFIG.HEARTBEAT_TIMEOUT_MS) {
        this.h.onStatus('error', 'sin heartbeat');
        this.ws.close(4000, 'sin heartbeat'); // dispara reconexión
      } else {
        this.ws.send(JSON.stringify({ tipo: 'ping' }));
      }
    }, 20000);
  }

  #programarReconexion() {
    if (this.detenido) return;
    const exp = Math.min(CONFIG.RECONNECT_MAX_MS, CONFIG.RECONNECT_BASE_MS * 2 ** this.intentos);
    const espera = Math.round(exp / 2 + Math.random() * exp / 2); // jitter "igual"
    this.intentos += 1;
    this.h.onStatus('reconnecting', `reintento ${this.intentos} en ${(espera / 1000).toFixed(1)} s`);
    clearTimeout(this.timerReconexion);
    this.timerReconexion = setTimeout(() => this.connect(), espera);
  }
}
