import type { IncidentDTO, LiveIncidentDTO, SignalDTO } from '@/types/traffic';
import { isInAvellaneda } from '@/lib/avellaneda-area';

// Las 7 localidades de Avellaneda con su límite (OpenStreetMap, límites administrativos de nivel 8;
// © colaboradores de OpenStreetMap, licencia ODbL), simplificado a ~12 m. Generado el 1/12/2026.
export interface Barrio { name: string; center: [number, number]; ring: [number, number][] }

export const BARRIOS: Barrio[] = [
  { name: 'Avellaneda Centro', center: [-58.36301, -34.66533], ring: [[-58.37757, -34.67164], [-58.37616, -34.67198], [-58.37556, -34.6723], [-58.36654, -34.68003], [-58.36436, -34.67827], [-58.36138, -34.67628], [-58.35908, -34.67436], [-58.35815, -34.67487], [-58.3547, -34.6777], [-58.34942, -34.67508], [-58.348, -34.67683], [-58.34572, -34.6754], [-58.34595, -34.67517], [-58.34473, -34.67437], [-58.34648, -34.67253], [-58.34412, -34.67106], [-58.34411, -34.67083], [-58.34493, -34.67005], [-58.35145, -34.6629], [-58.35724, -34.65525], [-58.3559, -34.65434], [-58.36157, -34.64827], [-58.36208, -34.64852], [-58.364, -34.64887], [-58.36847, -34.65117], [-58.36912, -34.65191], [-58.3692, -34.65336], [-58.36944, -34.65388], [-58.37181, -34.65522], [-58.37386, -34.65715], [-58.375, -34.65734], [-58.37678, -34.6572], [-58.37821, -34.65753], [-58.37669, -34.66311], [-58.37645, -34.66326], [-58.37611, -34.66507], [-58.37642, -34.66794], [-58.37757, -34.67164]] },
  { name: 'Dock Sud', center: [-58.33643, -34.64633], ring: [[-58.34408, -34.66957], [-58.34493, -34.67005], [-58.35145, -34.6629], [-58.35724, -34.65525], [-58.3559, -34.65434], [-58.36157, -34.64827], [-58.35878, -34.64594], [-58.35655, -34.64487], [-58.35652, -34.64419], [-58.35773, -34.64108], [-58.3576, -34.63989], [-58.35538, -34.63784], [-58.35394, -34.63715], [-58.35119, -34.63428], [-58.34855, -34.63578], [-58.34429, -34.64018], [-58.34284, -34.64265], [-58.34124, -34.64653], [-58.34068, -34.64861], [-58.34068, -34.64942], [-58.34025, -34.6503], [-58.34057, -34.65933], [-58.33946, -34.65933], [-58.3394, -34.65778], [-58.33915, -34.65775], [-58.33878, -34.64793], [-58.34106, -34.64249], [-58.34188, -34.64207], [-58.34088, -34.64163], [-58.34203, -34.63972], [-58.34316, -34.63962], [-58.34635, -34.63622], [-58.34656, -34.63414], [-58.3463, -34.63374], [-58.34358, -34.63304], [-58.34171, -34.63446], [-58.33976, -34.63397], [-58.3402, -34.63422], [-58.34055, -34.63828], [-58.33926, -34.63961], [-58.33874, -34.63924], [-58.33818, -34.63435], [-58.33843, -34.63362], [-58.33769, -34.63342], [-58.33595, -34.63296], [-58.33602, -34.63435], [-58.33576, -34.63451], [-58.33466, -34.63419], [-58.33436, -34.63383], [-58.33413, -34.63444], [-58.33307, -34.63504], [-58.33259, -34.63508], [-58.3322, -34.63489], [-58.32931, -34.63148], [-58.33177, -34.63465], [-58.3325, -34.63518], [-58.33182, -34.63687], [-58.33153, -34.63876], [-58.3307, -34.63857], [-58.33038, -34.63869], [-58.32898, -34.64239], [-58.32916, -34.64279], [-58.32968, -34.64298], [-58.32901, -34.64363], [-58.32905, -34.6448], [-58.32993, -34.64528], [-58.33011, -34.64586], [-58.33054, -34.64625], [-58.32831, -34.64781], [-58.32792, -34.64766], [-58.328, -34.64803], [-58.32852, -34.64844], [-58.32606, -34.65041], [-58.32531, -34.64996], [-58.32524, -34.65015], [-58.3258, -34.65061], [-58.32315, -34.65273], [-58.32252, -34.65236], [-58.32242, -34.65253], [-58.32292, -34.65291], [-58.32017, -34.65508], [-58.31973, -34.65478], [-58.31999, -34.65523], [-58.31731, -34.65737], [-58.31694, -34.65715], [-58.31688, -34.65733], [-58.31711, -34.65751], [-58.3163, -34.65819], [-58.32154, -34.66349], [-58.32309, -34.66461], [-58.3332, -34.67411], [-58.33655, -34.67146], [-58.33953, -34.66955], [-58.34407, -34.66942], [-58.34408, -34.66957]] },
  { name: 'Sarandí', center: [-58.34062, -34.67435], ring: [[-58.34493, -34.67005], [-58.34411, -34.67083], [-58.34412, -34.67106], [-58.34648, -34.67253], [-58.34473, -34.67437], [-58.34595, -34.67517], [-58.34572, -34.6754], [-58.348, -34.67683], [-58.34942, -34.67508], [-58.3547, -34.6777], [-58.35815, -34.67487], [-58.35908, -34.67436], [-58.36138, -34.67628], [-58.36436, -34.67827], [-58.36654, -34.68003], [-58.35725, -34.68756], [-58.35237, -34.69183], [-58.34698, -34.69638], [-58.33787, -34.68856], [-58.33826, -34.68823], [-58.33453, -34.68525], [-58.33459, -34.68456], [-58.32842, -34.67917], [-58.30943, -34.66166], [-58.31428, -34.65853], [-58.31485, -34.6583], [-58.31601, -34.65837], [-58.3163, -34.65819], [-58.32154, -34.66349], [-58.32309, -34.66461], [-58.3332, -34.67411], [-58.33655, -34.67146], [-58.33953, -34.66955], [-58.34407, -34.66942], [-58.34493, -34.67005]] },
  { name: 'Villa Domínico', center: [-58.32846, -34.68463], ring: [[-58.35565, -34.70216], [-58.35635, -34.70163], [-58.35657, -34.70118], [-58.35264, -34.69772], [-58.35229, -34.69662], [-58.34944, -34.6943], [-58.34698, -34.69638], [-58.33787, -34.68856], [-58.33826, -34.68823], [-58.33453, -34.68525], [-58.33459, -34.68456], [-58.32842, -34.67917], [-58.30943, -34.66166], [-58.30705, -34.66316], [-58.3038, -34.66573], [-58.30356, -34.6655], [-58.30316, -34.6658], [-58.30289, -34.66574], [-58.3019, -34.6664], [-58.301, -34.66675], [-58.2997, -34.66665], [-58.2996, -34.66707], [-58.2985, -34.66815], [-58.29536, -34.6702], [-58.32319, -34.69471], [-58.34115, -34.70938], [-58.3475, -34.71483], [-58.35821, -34.70554], [-58.35843, -34.70367], [-58.35565, -34.70216]] },
  { name: 'Wilde', center: [-58.31566, -34.70156], ring: [[-58.3212, -34.7155], [-58.33348, -34.72697], [-58.3475, -34.71483], [-58.341, -34.70927], [-58.32319, -34.69471], [-58.29536, -34.6702], [-58.29034, -34.67338], [-58.27985, -34.67862], [-58.30121, -34.69723], [-58.31664, -34.71137], [-58.3169, -34.71115], [-58.3212, -34.7155]] },
  { name: 'Gerli', center: [-58.36671, -34.69021], ring: [[-58.38195, -34.68773], [-58.38319, -34.68679], [-58.37757, -34.67164], [-58.37616, -34.67198], [-58.37556, -34.6723], [-58.36964, -34.67747], [-58.35725, -34.68756], [-58.34952, -34.69424], [-58.35229, -34.69662], [-58.35264, -34.69772], [-58.35657, -34.70118], [-58.35635, -34.70163], [-58.35565, -34.70216], [-58.35843, -34.70367], [-58.35821, -34.70554], [-58.37814, -34.68827], [-58.37965, -34.68951], [-58.38195, -34.68773]] },
  { name: 'Piñeyro', center: [-58.38924, -34.66542], ring: [[-58.39744, -34.66218], [-58.39547, -34.66223], [-58.39431, -34.66254], [-58.39253, -34.66261], [-58.39143, -34.66226], [-58.38999, -34.66113], [-58.38776, -34.66059], [-58.38522, -34.65819], [-58.38393, -34.65787], [-58.37984, -34.65777], [-58.37821, -34.65753], [-58.37669, -34.66311], [-58.37645, -34.66326], [-58.37611, -34.66507], [-58.37635, -34.66758], [-58.37762, -34.6718], [-58.38317, -34.68671], [-58.38634, -34.68448], [-58.39159, -34.68018], [-58.39712, -34.67458], [-58.39475, -34.67246], [-58.40653, -34.6635], [-58.40254, -34.6598], [-58.40126, -34.66025], [-58.40018, -34.66096], [-58.39744, -34.66218]] },
];

function inRing(lng: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Localidad que contiene el punto, o null. */
export function barrioAt(lng: number, lat: number): Barrio | null {
  return BARRIOS.find((b) => inRing(lng, lat, b.ring)) ?? null;
}

/**
 * Localidad a la que se le asigna un punto del partido. Los límites de OpenStreetMap dejan pequeños
 * huecos entre localidades (por ejemplo, junto a la autopista): ahí se usa la localidad más cercana.
 * Fuera del partido, null.
 */
export function assignBarrio(lng: number, lat: number): Barrio | null {
  if (!isInAvellaneda(lng, lat)) return null;
  const direct = barrioAt(lng, lat);
  if (direct) return direct;
  const k = Math.cos((lat * Math.PI) / 180);
  const distToRing = (b: Barrio) => Math.min(...b.ring.map(([x, y]) => Math.hypot((x - lng) * k, y - lat)));
  return [...BARRIOS].sort((a, b) => distToRing(a) - distToRing(b))[0];
}

export type BarrioLevel = 'NORMAL' | 'MODERADO' | 'COMPLICADO' | 'CRITICO';
export interface BarrioStatus { name: string; level: BarrioLevel; label: string; summary: string; lat: number; lng: number }

export const BARRIO_LABEL: Record<BarrioLevel, string> = {
  NORMAL: 'Normal', MODERADO: 'Con demoras', COMPLICADO: 'Complicado', CRITICO: 'Crítico',
};

const CUT_TYPES = new Set(['CALLE_CORTADA', 'AVENIDA_CORTADA']);
const SEVERE_TYPES = new Set(['ACCIDENTE', 'TRANSITO_DETENIDO']);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Estado de cada localidad según lo que pasa dentro de su límite. */
export function barrioStatuses(data: { incidents: IncidentDTO[]; signals: SignalDTO[]; live: LiveIncidentDTO[] }): BarrioStatus[] {
  return BARRIOS.map((b) => {
    // Lo que cae en esta localidad, dentro del partido (el tránsito en vivo llega de una zona amplia
    // que incluye CABA y Lanús, y algunos límites de OpenStreetMap se pasan un poco del partido).
    const inside = (lng: number, lat: number) => assignBarrio(lng, lat)?.name === b.name;
    const incidents = data.incidents.filter((i) => inside(i.lng, i.lat));
    const live = data.live.filter((l) => {
      const pts = l.geometry.type === 'Point' ? [l.geometry.coordinates] : l.geometry.coordinates;
      return pts.some(([lng, lat]) => inside(lng, lat));
    });
    const broken = data.signals.filter((s) => ['APAGADO', 'TILDADO', 'IRREGULAR'].includes(s.status) && inside(s.lng, s.lat));
    const cuts = incidents.filter((i) => CUT_TYPES.has(i.type)).length + live.filter((l) => l.kind === 'CORTE').length;
    // Mismo criterio que el resumen general: las demoras de TomTom son "tránsito lento", los accidentes van aparte.
    const severe = incidents.filter((i) => SEVERE_TYPES.has(i.type)).length + live.filter((l) => l.kind === 'ACCIDENTE').length;
    const slow = live.filter((l) => l.kind === 'EMBOTELLAMIENTO').length;
    const other = incidents.filter((i) => !CUT_TYPES.has(i.type) && !SEVERE_TYPES.has(i.type)).length
      + live.filter((l) => !['CORTE', 'ACCIDENTE', 'EMBOTELLAMIENTO'].includes(l.kind)).length;

    const level: BarrioLevel = cuts + severe >= 2 ? 'CRITICO'
      : cuts + severe === 1 ? 'COMPLICADO'
      : slow + other + broken.length > 0 ? 'MODERADO' : 'NORMAL';
    const parts = [
      cuts ? plural(cuts, 'corte', 'cortes') : null,
      severe ? plural(severe, 'accidente o tránsito parado', 'accidentes o tránsito parado') : null,
      slow ? plural(slow, 'zona con tránsito lento', 'zonas con tránsito lento') : null,
      broken.length ? plural(broken.length, 'semáforo con falla', 'semáforos con falla') : null,
      other ? plural(other, 'otro problema', 'otros problemas') : null,
    ].filter(Boolean);
    return {
      name: b.name, level, label: BARRIO_LABEL[level],
      summary: parts.length ? parts.join(', ') : 'Sin problemas',
      lat: b.center[1], lng: b.center[0],
    };
  });
}
