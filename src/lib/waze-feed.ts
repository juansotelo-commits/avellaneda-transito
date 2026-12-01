// Feed para Waze for Cities (formato CIFS, versión JSON).
// Especificación: https://developers.google.com/waze/data-feed/cifs-specification
// Solo se envía información confirmada por el Municipio: sus cortes y los semáforos que marcó con falla.

type LngLat = [number, number];

export interface WazeIncident {
  id: string; type: string; subtype?: string; polyline: string; direction: 'BOTH_DIRECTIONS' | 'ONE_DIRECTION';
  street: string; starttime?: string; endtime?: string; description?: string; creationtime?: string; updatetime?: string;
}

// Fecha con la zona horaria de Argentina (UTC-3, sin horario de verano): 2026-12-06T08:00:00-03:00
export function cifsTime(d: Date): string {
  const local = new Date(d.getTime() - 3 * 3600_000);
  return `${local.toISOString().slice(0, 19)}-03:00`;
}

const meters = (a: LngLat, b: LngLat) =>
  Math.hypot((a[1] - b[1]) * 111320, (a[0] - b[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180));

/**
 * Tramo de la avenida alrededor del punto del corte: ~halfLength metros para cada lado,
 * siguiendo la geometría de la avenida (Waze pide varios puntos y al menos 30 m).
 */
export function segmentAround(line: LngLat[], point: LngLat, halfLength = 60): LngLat[] | null {
  if (line.length < 2) return null;
  // Punto más cercano sobre la línea (proyección en el tramo más cercano).
  let best = { i: 0, t: 0, d: Infinity };
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]];
    const k = Math.cos((point[1] * Math.PI) / 180);
    const ax = a[0] * k, ay = a[1], bx = b[0] * k, by = b[1], px = point[0] * k, py = point[1];
    const len2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-12;
    const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / len2));
    const proj: LngLat = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    const d = meters(proj, point);
    if (d < best.d) best = { i, t, d };
  }
  if (best.d > 80) return null; // el corte no está sobre esta avenida
  const at = (i: number, t: number): LngLat => [line[i][0] + t * (line[i + 1][0] - line[i][0]), line[i][1] + t * (line[i + 1][1] - line[i][1])];
  const center = at(best.i, best.t);

  // Avanza por la línea hasta recorrer "dist" metros en un sentido.
  const walk = (dir: 1 | -1, dist: number): LngLat[] => {
    const pts: LngLat[] = [];
    let cur = center, idx = dir === 1 ? best.i + 1 : best.i, left = dist;
    while (left > 0 && idx >= 0 && idx < line.length) {
      const next = line[idx];
      const d = meters(cur, next);
      if (d >= left) { const f = left / d; pts.push([cur[0] + f * (next[0] - cur[0]), cur[1] + f * (next[1] - cur[1])]); break; }
      pts.push(next); left -= d; cur = next; idx += dir;
    }
    return pts;
  };
  const seg = [...walk(-1, halfLength).reverse(), center, ...walk(1, halfLength)];
  return seg.length >= 2 && meters(seg[0], seg[seg.length - 1]) >= 30 ? seg : null;
}

export const polyline = (pts: LngLat[]) => pts.map(([lng, lat]) => `${lat.toFixed(6)} ${lng.toFixed(6)}`).join(' ');

export function closureSubtype(text: string): string {
  if (/feria|acto|evento|marcha|desfile|recital|festival|carrera|marat[oó]n/i.test(text)) return 'ROAD_CLOSED_EVENT';
  if (/obra|aysa|bache|repavim|asfalt|cloaca|ca[ñn]er[ií]a|edesur|metrogas/i.test(text)) return 'ROAD_CLOSED_CONSTRUCTION';
  return 'ROAD_CLOSED_HAZARD';
}

export const shortText = (s: string, max = 60) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
