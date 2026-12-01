const monto = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});
const fecha = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid' });
const periodo = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const dia = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Madrid',
});

export function formatearMonto(valor: string) {
  return monto.format(Number(valor));
}

export function formatearFecha(iso: string) {
  return fecha.format(new Date(iso));
}

export function formatearPeriodo(iso: string) {
  return periodo.format(new Date(iso));
}

export function formatearDia(iso: string) {
  return dia.format(new Date(iso));
}

// Días desde hoy (en Madrid) hasta una fecha guardada a medianoche UTC
// (como proximaFecha de un recurrente): se compara día contra día.
export function diasHasta(iso: string) {
  const hoy = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
  }).format(new Date()); // 'YYYY-MM-DD'
  const [y, m, d] = hoy.split('-').map(Number);
  const hoyUTC = Date.UTC(y, m - 1, d);
  return Math.round((new Date(iso).getTime() - hoyUTC) / 86_400_000);
}

// Texto para mostrar los días que faltan: "hoy", "mañana", "en 3 días"...
export function textoDias(dias: number) {
  if (dias === 0) return 'hoy';
  if (dias === 1) return 'mañana';
  if (dias > 1) return `en ${dias} días`;
  if (dias === -1) return 'ayer';
  return `hace ${-dias} días`;
}

// Rango del periodo de cobro para mostrar ("27 nov – 26 dic"). El back manda
// 'hasta' excluido (es el dia de cobro siguiente), asi que se resta un dia.
export function formatearRangoPeriodo(periodo: {
  desde: string;
  hasta: string;
}) {
  const hastaMs = new Date(periodo.hasta).getTime() - 24 * 60 * 60 * 1000;
  const hasta = formatearPeriodo(new Date(hastaMs).toISOString());

  return `${formatearPeriodo(periodo.desde)} – ${hasta}`;
}
