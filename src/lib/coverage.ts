import { AVELLANEDA_BOUNDARY } from '@/lib/avellaneda-area';
import type { LiveIncidentDTO } from '@/types/traffic';

// Zona que cubre la app: los partidos de Zona Sur que ya tienen sus datos cargados.
// Para sumar un partido: agregar su límite acá, sus localidades en barrios.ts y sus semáforos y avenidas.
// Límites de Lanús y Quilmes: OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL), simplificados a ~15 m.

export interface Partido { name: string; ring: [number, number][] }

export const PARTIDOS: Partido[] = [
  { name: 'Avellaneda', ring: AVELLANEDA_BOUNDARY },
  { name: 'Lanús', ring: [[-58.39712, -34.67458], [-58.39159, -34.68018], [-58.38634, -34.68448], [-58.37965, -34.68951], [-58.37814, -34.68827], [-58.33348, -34.72697], [-58.3476, -34.73984], [-58.3561, -34.74006], [-58.36672, -34.74552], [-58.37194, -34.74133], [-58.37456, -34.74273], [-58.37506, -34.743], [-58.38017, -34.73881], [-58.38601, -34.73712], [-58.4133, -34.73277], [-58.44417, -34.69251], [-58.4469, -34.68861], [-58.44391, -34.68505], [-58.44035, -34.68135], [-58.43902, -34.67922], [-58.42653, -34.66454], [-58.4237, -34.6623], [-58.42216, -34.66147], [-58.4149, -34.65908], [-58.41358, -34.65882], [-58.41148, -34.65893], [-58.40868, -34.66003], [-58.40694, -34.66031], [-58.4045, -34.65986], [-58.40254, -34.6598], [-58.40653, -34.6635], [-58.39475, -34.67246], [-58.39712, -34.67458]] },
  { name: 'Quilmes', ring: [[-58.27079, -34.76965], [-58.27159, -34.7688], [-58.29857, -34.78348], [-58.29849, -34.7867], [-58.29914, -34.78812], [-58.29928, -34.78915], [-58.29991, -34.78996], [-58.30077, -34.79045], [-58.30085, -34.79113], [-58.30042, -34.79227], [-58.30107, -34.79523], [-58.30087, -34.79598], [-58.3012, -34.79652], [-58.30083, -34.7977], [-58.30159, -34.79917], [-58.3036, -34.80137], [-58.30389, -34.8013], [-58.31703, -34.78331], [-58.32658, -34.76778], [-58.33568, -34.75577], [-58.34402, -34.74301], [-58.34694, -34.73923], [-58.32389, -34.71814], [-58.3169, -34.71115], [-58.31664, -34.71137], [-58.30121, -34.69723], [-58.27985, -34.67862], [-58.26344, -34.68699], [-58.26208, -34.68792], [-58.25779, -34.68988], [-58.25603, -34.69084], [-58.25593, -34.6912], [-58.25515, -34.69127], [-58.254, -34.6919], [-58.25171, -34.69223], [-58.24929, -34.69418], [-58.23883, -34.70014], [-58.23903, -34.70016], [-58.23891, -34.70062], [-58.23844, -34.70056], [-58.23843, -34.70036], [-58.23373, -34.703], [-58.23382, -34.70249], [-58.23349, -34.70212], [-58.23284, -34.70196], [-58.23275, -34.70166], [-58.23102, -34.70125], [-58.23038, -34.70073], [-58.23001, -34.70097], [-58.22899, -34.69995], [-58.22853, -34.69999], [-58.22898, -34.70014], [-58.23242, -34.7044], [-58.23325, -34.70345], [-58.23374, -34.7038], [-58.23254, -34.7051], [-58.23347, -34.70565], [-58.23391, -34.70514], [-58.23416, -34.70527], [-58.23351, -34.70601], [-58.23182, -34.70518], [-58.23194, -34.70496], [-58.23179, -34.70503], [-58.2295, -34.70201], [-58.22778, -34.69997], [-58.22765, -34.70035], [-58.22936, -34.70333], [-58.23037, -34.70442], [-58.23029, -34.70484], [-58.23057, -34.70521], [-58.23032, -34.70588], [-58.22947, -34.70633], [-58.22926, -34.70711], [-58.22653, -34.70779], [-58.22352, -34.70982], [-58.22246, -34.70956], [-58.22164, -34.71042], [-58.22193, -34.7106], [-58.22176, -34.71089], [-58.22155, -34.71104], [-58.22133, -34.71087], [-58.22126, -34.7112], [-58.21958, -34.71232], [-58.21128, -34.71751], [-58.21012, -34.71894], [-58.21017, -34.7194], [-58.20961, -34.71945], [-58.20743, -34.7211], [-58.20774, -34.72141], [-58.20725, -34.72137], [-58.20707, -34.72156], [-58.20731, -34.72212], [-58.207, -34.72232], [-58.20713, -34.72208], [-58.20682, -34.72199], [-58.20664, -34.72237], [-58.20696, -34.72243], [-58.20667, -34.72309], [-58.2075, -34.72384], [-58.20607, -34.72403], [-58.20528, -34.72451], [-58.20352, -34.72633], [-58.20377, -34.72732], [-58.20337, -34.72785], [-58.20228, -34.72778], [-58.20224, -34.72792], [-58.20315, -34.72823], [-58.20247, -34.72824], [-58.20238, -34.72853], [-58.20163, -34.72845], [-58.20118, -34.72886], [-58.20179, -34.72921], [-58.20108, -34.72969], [-58.20128, -34.7298], [-58.20015, -34.73085], [-58.20017, -34.73114], [-58.19963, -34.7311], [-58.19947, -34.7316], [-58.19919, -34.73153], [-58.19916, -34.73212], [-58.19871, -34.73229], [-58.19907, -34.73271], [-58.19809, -34.73297], [-58.19794, -34.73318], [-58.19818, -34.73333], [-58.1976, -34.73342], [-58.1963, -34.73521], [-58.19582, -34.73516], [-58.19632, -34.73556], [-58.19493, -34.73566], [-58.23146, -34.75456], [-58.25645, -34.7681], [-58.26551, -34.7725], [-58.26742, -34.77364], [-58.26884, -34.77172], [-58.27079, -34.76965]] },
];

/** "Avellaneda, Lanús y Quilmes". */
export const COVERAGE_LABEL = PARTIDOS.map((p) => p.name).join(', ').replace(/, ([^,]*)$/, ' y $1');

export function inRing(lng: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Partido que contiene el punto, o null si está fuera de la zona cubierta. */
export function partidoAt(lng: number, lat: number): Partido | null {
  return PARTIDOS.find((p) => inRing(lng, lat, p.ring)) ?? null;
}

export const isInCoverage = (lng: number, lat: number) => partidoAt(lng, lat) !== null;

export function liveIncidentInCoverage(inc: LiveIncidentDTO): boolean {
  const pts = inc.geometry.type === 'Point' ? [inc.geometry.coordinates] : inc.geometry.coordinates;
  return pts.some(([lng, lat]) => isInCoverage(lng, lat));
}

// Recuadro que contiene toda la zona (con un margen chico), para validar coordenadas rápido.
const all = PARTIDOS.flatMap((p) => p.ring);
export const COVERAGE_BOX = {
  minLat: Math.min(...all.map((p) => p[1])) - 0.01, maxLat: Math.max(...all.map((p) => p[1])) + 0.01,
  minLng: Math.min(...all.map((p) => p[0])) - 0.01, maxLng: Math.max(...all.map((p) => p[0])) + 0.01,
};
export function inCoverageBox(lng: number, lat: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng)
    && lat >= COVERAGE_BOX.minLat && lat <= COVERAGE_BOX.maxLat && lng >= COVERAGE_BOX.minLng && lng <= COVERAGE_BOX.maxLng;
}

export type Bounds = [[number, number], [number, number]];

/** Recuadro [[oeste, sur], [este, norte]] de un conjunto de puntos. */
export function boundsOf(points: [number, number][]): Bounds {
  const lngs = points.map((p) => p[0]), lats = points.map((p) => p[1]);
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
}

export const COVERAGE_BOUNDS: Bounds = boundsOf(all);

// Partido del vecino, recordado en su teléfono para abrir el mapa ahí la próxima vez. No se envía a ningún lado.
const PARTIDO_KEY = 'transitando_partido';
export function rememberPartido(name: string) {
  try { localStorage.setItem(PARTIDO_KEY, name); } catch { /* sin storage */ }
}
export function rememberedPartido(): Partido | null {
  try { return PARTIDOS.find((p) => p.name === localStorage.getItem(PARTIDO_KEY)) ?? null; } catch { return null; }
}

/** Vista inicial del mapa: el partido del vecino si se conoce, si no toda la zona. */
export function initialBounds(): Bounds {
  const p = rememberedPartido();
  return p ? boundsOf(p.ring) : COVERAGE_BOUNDS;
}
