// Reportes repetidos: si varios vecinos ven el mismo problema, se suma una confirmación al reporte
// que ya existe en lugar de crear otro. Así la bandeja del Municipio tiene un reclamo por problema.

export const DUPLICATE_METERS = 80;

// Cuánto tiempo un reporte "sigue siendo el mismo problema": lo que dura (cortes, obras) se mira un día;
// lo que cambia rápido (accidentes, tránsito), 6 horas.
const LONG_LASTING = new Set(['CALLE_CORTADA', 'AVENIDA_CORTADA', 'OBRA', 'ANIEGO']);
export function duplicateWindowHours(type: string): number {
  if (type.startsWith('SEMAFORO_')) return 24;
  return LONG_LASTING.has(type) ? 24 : 6;
}

export interface DuplicateCandidate {
  id: string; type: string; lat: number; lng: number; signalId: string | null;
  reportedAt: Date; lastActivityAt: Date;
}

const meters = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((a.lat - b.lat) * 111320, (a.lng - b.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180));

/**
 * Busca, entre reportes activos, el que describe el mismo problema que uno nuevo.
 * - Semáforos: cualquier falla del mismo semáforo (o, si no se eligió semáforo, una falla de semáforo a menos de 80 m).
 * - El resto: el mismo tipo de problema a menos de 80 m.
 * Devuelve el más cercano, o null.
 */
export function findDuplicate(
  incoming: { type: string; lat: number; lng: number; signalId?: string | null },
  candidates: DuplicateCandidate[],
  now = new Date(),
): DuplicateCandidate | null {
  const windowMs = duplicateWindowHours(incoming.type) * 3600_000;
  const isSignal = incoming.type.startsWith('SEMAFORO_');
  const matches = candidates.filter((c) => {
    if (now.getTime() - c.lastActivityAt.getTime() > windowMs) return false;
    if (isSignal) {
      if (!c.type.startsWith('SEMAFORO_')) return false;
      if (incoming.signalId && c.signalId) return incoming.signalId === c.signalId;
      return meters(incoming, c) <= DUPLICATE_METERS;
    }
    return c.type === incoming.type && meters(incoming, c) <= DUPLICATE_METERS;
  });
  return matches.sort((a, b) => meters(incoming, a) - meters(incoming, b))[0] ?? null;
}
