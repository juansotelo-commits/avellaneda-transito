// Cortes que se repiten: cálculo de cuándo están vigentes, en hora de Argentina (UTC-3, sin horario de verano).

export interface RecurringLike { days: string; startTime: string; endTime: string; active: boolean }
export const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const AR_OFFSET_MS = 3 * 3600_000;
const minutesOf = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export function parseDays(days: string): number[] {
  // Se descartan los vacíos: Number('') es 0 y se confundiría con el domingo.
  return [...new Set(days.split(',').map((d) => d.trim()).filter((d) => d !== '').map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
}
export function isValidTime(v: unknown): v is string {
  return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

/** Fecha (UTC) de un día y hora de Argentina. */
function argDate(year: number, month: number, day: number, hhmm: string): Date {
  return new Date(Date.UTC(year, month, day) + minutesOf(hhmm) * 60_000 + AR_OFFSET_MS);
}

/**
 * Ocurrencias de un corte que se repite entre hoy y los próximos días (hora de Argentina).
 * Si termina antes de empezar (por ejemplo 22:00 a 02:00), sigue al día siguiente.
 */
export function occurrences(r: RecurringLike, now = new Date(), daysAhead = 7): { start: Date; end: Date }[] {
  if (!r.active) return [];
  const days = parseDays(r.days);
  const out: { start: Date; end: Date }[] = [];
  const local = new Date(now.getTime() - AR_OFFSET_MS); // "reloj" de Argentina en campos UTC
  for (let i = -1; i <= daysAhead; i++) {
    const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + i));
    if (!days.includes(d.getUTCDay())) continue;
    const start = argDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), r.startTime);
    let end = argDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), r.endTime);
    if (end <= start) end = new Date(end.getTime() + 86400_000);
    out.push({ start, end });
  }
  return out.filter((o) => o.end > now).sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** La ocurrencia vigente ahora, o null. */
export function currentOccurrence(r: RecurringLike, now = new Date()) {
  return occurrences(r, now, 1).find((o) => o.start <= now && now < o.end) ?? null;
}

/** "Todos los sábados de 08:00 a 14:00". */
export function describeRecurrence(r: { days: string; startTime: string; endTime: string }): string {
  // La semana se escribe de lunes a domingo.
  const days = parseDays(r.days).sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const names = days.length === 7 ? 'Todos los días'
    : `Todos los ${days.map((d) => (d === 6 || d === 0 ? DAY_NAMES[d] + 's' : DAY_NAMES[d])).join(', ').replace(/, ([^,]*)$/, ' y $1')}`;
  return `${names} de ${r.startTime} a ${r.endTime}`;
}
