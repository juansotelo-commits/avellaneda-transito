// Historial de un semáforo a partir de sus reportes: cuántas veces falló y cuánto tardaron en arreglarlo.
// Varios reportes de la misma falla (dentro de 12 h del primero) cuentan como una sola.

export const HISTORY_DAYS = 90;
const SAME_FAILURE_HOURS = 12;

export interface SignalReportLike { type: string; reportedAt: Date; resolvedAt: Date | null }
export interface SignalHistory {
  days: number; failures: number; lastFailureAt: string | null;
  /** Horas típicas (mediana) desde la falla hasta que se arregló; null si nunca se cerró ninguna. */
  typicalFixHours: number | null; openNow: boolean;
}

export function computeSignalHistory(reports: SignalReportLike[], now = new Date()): SignalHistory {
  const since = now.getTime() - HISTORY_DAYS * 86400_000;
  const relevant = reports
    .filter((r) => r.type.startsWith('SEMAFORO_') && r.reportedAt.getTime() >= since)
    .sort((a, b) => a.reportedAt.getTime() - b.reportedAt.getTime());

  // Agrupa reportes de una misma falla; la falla se cierra con el primer arreglo de cualquiera de ellos.
  const failures: { start: Date; fixedAt: Date | null }[] = [];
  for (const r of relevant) {
    const last = failures[failures.length - 1];
    // Es la misma falla si llegó dentro de las 12 h y antes de que la arreglaran.
    const sameFailure = last
      && r.reportedAt.getTime() - last.start.getTime() <= SAME_FAILURE_HOURS * 3600_000
      && (!last.fixedAt || r.reportedAt <= last.fixedAt);
    if (sameFailure) {
      if (r.resolvedAt && (!last.fixedAt || r.resolvedAt < last.fixedAt)) last.fixedAt = r.resolvedAt;
    } else {
      failures.push({ start: r.reportedAt, fixedAt: r.resolvedAt });
    }
  }

  const fixHours = failures
    .filter((f) => f.fixedAt)
    .map((f) => (f.fixedAt!.getTime() - f.start.getTime()) / 3600_000)
    .filter((h) => h >= 0)
    .sort((a, b) => a - b);
  const mid = Math.floor(fixHours.length / 2);
  const typical = fixHours.length ? (fixHours.length % 2 ? fixHours[mid] : (fixHours[mid - 1] + fixHours[mid]) / 2) : null;

  return {
    days: HISTORY_DAYS,
    failures: failures.length,
    lastFailureAt: failures.length ? failures[failures.length - 1].start.toISOString() : null,
    typicalFixHours: typical === null ? null : Math.round(typical * 10) / 10,
    openNow: failures.length > 0 && !failures[failures.length - 1].fixedAt,
  };
}

/** Texto corto para el vecino: "5 h", "2 días", "40 min". */
export function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${Math.round(hours)} h`;
  return `${Math.round(hours / 24)} días`;
}
