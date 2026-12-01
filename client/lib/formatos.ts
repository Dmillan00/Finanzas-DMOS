const amountFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
});
const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
});
const periodFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const dayFormatter = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Madrid',
});

export function formatAmount(value: string) {
  return amountFormatter.format(Number(value));
}

export function formatDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}

export function formatPeriod(iso: string) {
  return periodFormatter.format(new Date(iso));
}

export function formatDay(iso: string) {
  return dayFormatter.format(new Date(iso));
}

// Días desde hoy (en Madrid) hasta una fecha guardada a medianoche UTC
// (como proximaFecha de un recurrente): se compara día contra día.
export function daysUntil(iso: string) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
  }).format(new Date()); // 'YYYY-MM-DD'
  const [y, m, d] = today.split('-').map(Number);
  const todayUTC = Date.UTC(y, m - 1, d);
  return Math.round((new Date(iso).getTime() - todayUTC) / 86_400_000);
}

// Texto para mostrar los días que faltan: "hoy", "mañana", "en 3 días"...
export function daysText(days: number) {
  if (days === 0) return 'hoy';
  if (days === 1) return 'mañana';
  if (days > 1) return `en ${days} días`;
  if (days === -1) return 'ayer';
  return `hace ${-days} días`;
}

// Rango del periodo de cobro para mostrar ("27 nov – 26 dic"). El back manda
// 'hasta' excluido (es el dia de cobro siguiente), asi que se resta un dia.
export function formatPeriodRange(period: { desde: string; hasta: string }) {
  const untilMs = new Date(period.hasta).getTime() - 24 * 60 * 60 * 1000;
  const until = formatPeriod(new Date(untilMs).toISOString());

  return `${formatPeriod(period.desde)} – ${until}`;
}
