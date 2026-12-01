// Estado del monitor. Aplica mensajes en orden: ignora versiones antiguas.
import { CONFIG } from './config.js';

export class MonitorState {
  constructor() {
    this.version = -1;          // versión global del servidor
    this.resumen = null;        // intento más reciente
    this.contenedores = [];
    this.intentos = [];         // últimos 10
    this.recibidoEn = 0;        // reloj local al recibir el resumen (interpolación)
    this.ultimaActividad = null; // último evento VR confirmado
  }

  /** Aplica un snapshot WSS. Devuelve false si es antiguo. */
  aplicarSnapshot(msg) {
    if (typeof msg.version === 'number') {
      if (msg.version < this.version) return false;
      this.version = msg.version;
    }
    if ('resumen' in msg) this.#setResumen(msg.resumen, msg.contenedores ?? []);
    if (Array.isArray(msg.ultimos_intentos)) this.intentos = ordenar(msg.ultimos_intentos);
    if (msg.evento && msg.evento !== 'snapshot') {
      this.ultimaActividad = { evento: msg.evento, id: msg.id_intento_modificado, en: msg.enviado_en ?? new Date().toISOString() };
    }
    return true;
  }

  /** Datos recuperados por REST (reconexión). No altera la versión WSS. */
  aplicarRest(ultimos, dashboard) {
    if (Array.isArray(ultimos)) this.intentos = ordenar(ultimos);
    if (dashboard) this.#setResumen(dashboard.resumen, dashboard.contenedores);
  }

  /** Reemplaza o inserta una fila por ID y conserva solo diez. */
  upsertIntento(resumen) {
    if (!resumen) return;
    const resto = this.intentos.filter((i) => i.id_intento !== resumen.id_intento);
    this.intentos = ordenar([resumen, ...resto]);
  }

  #setResumen(resumen, contenedores) {
    this.resumen = resumen ?? null;
    this.contenedores = Array.isArray(contenedores) ? [...contenedores].sort((a, b) => a.id_contenedor - b.id_contenedor) : [];
    this.recibidoEn = performance.now();
    if (resumen) this.upsertIntento(resumen);
  }

  /** Tiempo transcurrido: interpola localmente solo si EN_CURSO. */
  tiempoActualMs() {
    if (!this.resumen) return null;
    const base = this.resumen.tiempo_transcurrido_ms ?? 0;
    if (this.resumen.estado !== 'EN_CURSO') return base;
    return base + (performance.now() - this.recibidoEn);
  }
}

function ordenar(lista) {
  return [...lista]
    .sort((a, b) => (b.fecha_hora_inicio ?? '').localeCompare(a.fecha_hora_inicio ?? '') || b.id_intento - a.id_intento)
    .slice(0, CONFIG.MAX_FILAS);
}
