// Formato local de fechas y duraciones. Los datos llegan en UTC (ISO 8601 Z).
const fechaFmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'medium' });

export function fechaLocal(iso) {
  if (!iso) return 'pendiente';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'pendiente' : fechaFmt.format(d);
}

export function duracion(ms) {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return 'pendiente';
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mmss = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return h > 0 ? `${h}:${mmss}` : mmss;
}

export function porcentaje(v) {
  const n = Number(v ?? 0); // precision_pct null se visualiza 0
  return `${(Number.isFinite(n) ? n : 0).toFixed(1)} %`;
}

export const ESTADOS = {
  EN_CURSO: { texto: 'En curso', clase: 'text-bg-primary' },
  FINALIZADO: { texto: 'Finalizado', clase: 'text-bg-success' },
  CANCELADO: { texto: 'Cancelado', clase: 'text-bg-secondary' },
};

export const EVENTOS = {
  intento_iniciado: 'Intento iniciado',
  clasificacion_registrada: 'Clasificación registrada',
  intento_finalizado: 'Intento finalizado',
  intento_cancelado: 'Intento cancelado',
};
