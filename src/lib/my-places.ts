import { partidoAt, rememberPartido } from '@/lib/coverage';
import { INCIDENT_LABELS, LIVE_KIND_LABELS, type IncidentDTO, type LiveIncidentDTO, type SignalDTO } from '@/types/traffic';

// "Mi zona": lugares que el vecino guarda en su teléfono (casa, trabajo...). No se envían a ningún lado.
const KEY = 'transitando_mi_zona';
export const MAX_PLACES = 3;
export const NEAR_METERS = 600;

export interface MyPlace { id: string; name: string; lat: number; lng: number }
export interface NearbyIssue { id: string; label: string; lat: number; lng: number; meters: number }

export function loadPlaces(): MyPlace[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((p) => p && typeof p.lat === 'number' && typeof p.lng === 'number').slice(0, MAX_PLACES) : [];
  } catch { return []; }
}
export function savePlaces(list: MyPlace[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_PLACES))); } catch { /* sin storage */ }
  // El mapa va a abrir en el partido del primer lugar guardado.
  const partido = list[0] ? partidoAt(list[0].lng, list[0].lat) : null;
  if (partido) rememberPartido(partido.name);
}

const meters = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((a.lat - b.lat) * 111320, (a.lng - b.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180));

// Lo que conviene avisar: cortes, accidentes, inundaciones, obras y semáforos con falla.
const INCIDENT_TYPES = new Set(['CALLE_CORTADA', 'AVENIDA_CORTADA', 'ACCIDENTE', 'ANIEGO', 'OBRA', 'TRANSITO_DETENIDO']);
const LIVE_KINDS = new Set(['CORTE', 'ACCIDENTE', 'INUNDACION', 'OBRA']);
const SIGNAL_TEXT: Record<string, string> = { APAGADO: 'Semáforo apagado', TILDADO: 'Semáforo tildado', IRREGULAR: 'Semáforo con fallas' };

export function issuesNear(
  place: { lat: number; lng: number },
  data: { incidents: IncidentDTO[]; signals: SignalDTO[]; live: LiveIncidentDTO[] },
): NearbyIssue[] {
  const out: NearbyIssue[] = [];
  for (const i of data.incidents) {
    if (!INCIDENT_TYPES.has(i.type)) continue;
    const d = meters(place, i);
    if (d <= NEAR_METERS) out.push({ id: `i-${i.id}`, label: `${INCIDENT_LABELS[i.type]}${i.addressLabel ? ` · ${i.addressLabel}` : ''}`, lat: i.lat, lng: i.lng, meters: d });
  }
  for (const s of data.signals) {
    const text = SIGNAL_TEXT[s.status];
    if (!text) continue;
    const d = meters(place, s);
    if (d <= NEAR_METERS) out.push({ id: `s-${s.id}`, label: `${text} · ${s.intersection}`, lat: s.lat, lng: s.lng, meters: d });
  }
  for (const l of data.live) {
    if (!LIVE_KINDS.has(l.kind)) continue;
    const pts: [number, number][] = l.geometry.type === 'Point' ? [l.geometry.coordinates] : l.geometry.coordinates;
    let best: { d: number; p: [number, number] } | null = null;
    for (const p of pts) { const d = meters(place, { lng: p[0], lat: p[1] }); if (!best || d < best.d) best = { d, p }; }
    if (best && best.d <= NEAR_METERS) {
      out.push({ id: `l-${l.id}`, label: `${LIVE_KIND_LABELS[l.kind]}${l.from ? ` · ${l.from}` : ''}`, lat: best.p[1], lng: best.p[0], meters: best.d });
    }
  }
  return out.sort((a, b) => a.meters - b.meters);
}
