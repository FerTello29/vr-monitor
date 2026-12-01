// Renderizado del DOM. Todos los datos se insertan con textContent (sin innerHTML).
import { duracion, ESTADOS, EVENTOS, fechaLocal, porcentaje } from './format.js';

const $ = (id) => document.getElementById(id);
const ICONOS = { 1: '●', 2: '■', 3: '▲', 4: '⬢' };

function texto(id, valor) {
  const el = $(id);
  if (el && el.textContent !== String(valor)) el.textContent = valor;
}

function badgeEstado(el, estado) {
  const e = ESTADOS[estado] ?? { texto: estado ?? '—', clase: 'text-bg-light' };
  el.className = `badge ${e.clase}`;
  el.textContent = e.texto;
}

export function crearContenedores() {
  const cont = $('contenedores');
  const tpl = $('tpl-contenedor');
  for (let i = 1; i <= 4; i++) {
    const nodo = tpl.content.firstElementChild.cloneNode(true);
    nodo.dataset.id = String(i);
    nodo.querySelector('.icono').textContent = ICONOS[i];
    cont.appendChild(nodo);
  }
}

export function renderResumen(state) {
  const r = state.resumen;
  const vacio = !r;
  $('panel-vacio').hidden = !vacio;
  $('panel-intento').hidden = vacio;
  if (vacio) return;
  texto('intento-id', `#${r.id_intento}`);
  badgeEstado($('intento-estado'), r.estado);
  texto('intento-inicio', fechaLocal(r.fecha_hora_inicio));
  texto('intento-fin', r.fecha_hora_fin ? fechaLocal(r.fecha_hora_fin) : 'pendiente');
  texto('kpi-aciertos', `${r.aciertos ?? 0}/${r.total_objetos ?? 20}`);
  texto('kpi-errores', r.errores ?? 0);
  texto('kpi-precision', porcentaje(r.precision_pct));
  const pct = Math.min(100, Number(r.progreso ?? 0));
  const barra = $('progreso-global');
  barra.style.width = `${pct}%`;
  barra.parentElement.setAttribute('aria-valuenow', String(r.aciertos ?? 0));
  renderReloj(state);

  for (const c of state.contenedores) {
    const card = document.querySelector(`#contenedores [data-id="${c.id_contenedor}"]`);
    if (!card) continue;
    card.querySelector('.nombre').textContent = c.nombre;
    card.querySelector('.conteo').textContent = `${c.aciertos}/${c.total_esperado}`;
    card.querySelector('.errores').textContent = String(c.errores);
    const p = Math.min(100, (100 * c.aciertos) / (c.total_esperado || 5));
    const bar = card.querySelector('.progress-bar');
    bar.style.width = `${p}%`;
    bar.classList.toggle('bg-success', c.tiempo_finalizacion_ms != null);
    const prog = card.querySelector('.progress');
    prog.setAttribute('aria-valuenow', String(c.aciertos));
    prog.setAttribute('aria-valuemax', String(c.total_esperado));
    prog.setAttribute('aria-label', `Progreso ${c.nombre}`);
    card.querySelector('.tiempo').textContent = c.tiempo_finalizacion_ms != null ? duracion(c.tiempo_finalizacion_ms) : 'pendiente';
    card.classList.toggle('completo', c.tiempo_finalizacion_ms != null);
  }
}

export function renderReloj(state) {
  const ms = state.tiempoActualMs();
  texto('kpi-tiempo', duracion(ms));
}

export function renderTabla(state) {
  const tbody = $('tabla-intentos');
  const filas = state.intentos;
  $('tabla-vacia').hidden = filas.length > 0;
  const actualId = state.resumen?.id_intento;
  const nuevas = filas.map((i) => {
    const tr = document.createElement('tr');
    tr.dataset.id = String(i.id_intento);
    if (i.id_intento === actualId) tr.classList.add('table-active');
    const celdas = [
      `#${i.id_intento}`,
      fechaLocal(i.fecha_hora_inicio),
      `${i.aciertos ?? 0}/${i.total_objetos ?? 20}`,
      String(i.errores ?? 0),
      porcentaje(i.precision_pct),
      duracion(i.tiempo_transcurrido_ms),
    ];
    const etiquetas = ['ID', 'Inicio', 'Aciertos', 'Errores', 'Precisión', 'Duración'];
    celdas.forEach((v, k) => {
      const td = document.createElement('td');
      td.dataset.label = etiquetas[k];
      td.textContent = v;
      tr.appendChild(td);
    });
    const td = document.createElement('td');
    td.dataset.label = 'Estado';
    const span = document.createElement('span');
    badgeEstado(span, i.estado);
    td.appendChild(span);
    tr.appendChild(td);
    return tr;
  });
  tbody.replaceChildren(...nuevas);
}

const ESTADO_CONEXION = {
  ok: ['text-bg-success', 'OK'],
  open: ['text-bg-success', 'Abierto'],
  connecting: ['text-bg-warning', 'Conectando…'],
  reconnecting: ['text-bg-warning', 'Reconectando'],
  closed: ['text-bg-danger', 'Cerrado'],
  error: ['text-bg-danger', 'Error'],
  unknown: ['text-bg-secondary', 'Desconocido'],
};

export function renderConexion(id, estado, detalle = '') {
  const el = $(id);
  const [clase, etiqueta] = ESTADO_CONEXION[estado] ?? ESTADO_CONEXION.unknown;
  el.className = `badge ${clase}`;
  el.textContent = etiqueta;
  const det = $(`${id}-detalle`);
  if (det) det.textContent = detalle;
}

export function renderActividad(state) {
  const a = state.ultimaActividad;
  texto('actividad-vr', a ? `${EVENTOS[a.evento] ?? a.evento} · #${a.id ?? '—'}` : 'Sin eventos en esta sesión');
  texto('actividad-vr-detalle', a ? fechaLocal(a.en) : '');
}

export function anunciar(mensaje) {
  texto('anuncio', mensaje);
}

export function mostrarError(mensaje) {
  const el = $('alerta');
  el.hidden = !mensaje;
  el.textContent = mensaje ?? '';
}
