import type { IncidentDTO, LiveIncidentDTO, SignalDTO, TrafficLevel } from '@/types/traffic';
import { AVELLANEDA_CORRIDORS } from '@/lib/avellaneda-network';

// "Ir a CABA": elige la mejor ruta mirando, sobre el recorrido real de cada una (avenidas y puente),
// los reportes de vecinos, los semáforos con falla y el tránsito en vivo de TomTom.

export interface CabaRouteOption {
  id: string; name: string; corridorCodes: string[]; accessBridge: string;
  suitableOrigins: string[]; suitableDestinations: string[];
}

// Los códigos son los de las avenidas y puentes del mapa (AVELLANEDA_CORRIDORS).
export const CABA_ROUTES: CabaRouteOption[] = [
  { id: 'ruta-mitre-pueyrredon', name: 'Av. Mitre → Nuevo Puente Pueyrredón → Au. 9 de Julio Sur',
    corridorCodes: ['AV_MITRE', 'PUENTE_PUEYRREDON'], accessBridge: 'Nuevo Puente Pueyrredón',
    suitableOrigins: ['avellaneda-centro', 'sarandi', 'villa-dominico', 'wilde', 'crucecita'],
    suitableDestinations: ['centro', 'constitucion', 'norte', 'oeste'] },
  { id: 'ruta-yrigoyen-pueyrredon', name: 'Av. H. Yrigoyen → Nuevo Puente Pueyrredón',
    corridorCodes: ['AV_YRIGOYEN', 'PUENTE_PUEYRREDON'], accessBridge: 'Nuevo Puente Pueyrredón',
    suitableOrigins: ['pineyro', 'gerli', 'avellaneda-centro'],
    suitableDestinations: ['centro', 'constitucion', 'norte'] },
  { id: 'ruta-autopista-lp', name: 'Acceso Sudeste / Au. Buenos Aires–La Plata → Bajada Puerto / 25 de Mayo',
    corridorCodes: ['ACCESO_SUDESTE', 'AU_BSAS_LA_PLATA'], accessBridge: 'Autopista Bs. As.–La Plata',
    suitableOrigins: ['wilde', 'villa-dominico', 'sarandi', 'dock-sud'],
    suitableDestinations: ['centro', 'puerto-madero', 'norte', 'oeste'] },
  { id: 'ruta-dock-sud-nicolas-avellaneda', name: 'Av. Debenedetti / Dock Sud → Puente Nicolás Avellaneda → La Boca',
    corridorCodes: ['AV_DEBENEDETTI', 'PUENTE_NICOLAS_AVELLANEDA'], accessBridge: 'Puente Nicolás Avellaneda',
    suitableOrigins: ['dock-sud', 'sarandi', 'avellaneda-centro'],
    suitableDestinations: ['la-boca', 'puerto-madero', 'centro'] },
  { id: 'ruta-pineyro-victorino', name: 'Av. H. Yrigoyen / Piñeyro → Puente Victorino de la Plaza → Vélez Sarsfield',
    corridorCodes: ['AV_YRIGOYEN', 'AV_RIVADAVIA', 'PUENTE_VICTORINO'], accessBridge: 'Puente Victorino de la Plaza (livianos)',
    suitableOrigins: ['pineyro', 'gerli'], suitableDestinations: ['barracas', 'constitucion', 'oeste'] },
  { id: 'ruta-viejo-pueyrredon', name: 'Av. Mitre → Viejo Puente Pueyrredón → Calle Vieytes',
    corridorCodes: ['AV_MITRE', 'PUENTE_PUEYRREDON_VIEJO'], accessBridge: 'Viejo Puente Pueyrredón',
    suitableOrigins: ['avellaneda-centro', 'pineyro', 'crucecita'],
    suitableDestinations: ['barracas', 'la-boca', 'constitucion'] },
  // Desde Lanús
  { id: 'ruta-lanus-alsina', name: 'Av. Remedios de Escalada → Puente Alsina → Av. Sáenz (Pompeya)',
    corridorCodes: ['LN_REMEDIOS_ESCALADA'], accessBridge: 'Puente Alsina',
    suitableOrigins: ['valentin-alsina', 'lanus-oeste', 'remedios-escalada'],
    suitableDestinations: ['oeste', 'barracas', 'constitucion', 'centro'] },
  { id: 'ruta-lanus-yrigoyen', name: 'Av. H. Yrigoyen (Lanús) → Av. H. Yrigoyen → Nuevo Puente Pueyrredón',
    corridorCodes: ['LN_YRIGOYEN', 'AV_YRIGOYEN', 'PUENTE_PUEYRREDON'], accessBridge: 'Nuevo Puente Pueyrredón',
    suitableOrigins: ['lanus-este', 'lanus-oeste', 'remedios-escalada'],
    suitableDestinations: ['centro', 'constitucion', 'norte', 'barracas'] },
  { id: 'ruta-lanus-demonty', name: 'Valentín Alsina → Puente Ezequiel Demonty → Pompeya',
    corridorCodes: ['PUENTE_DEMONTY'], accessBridge: 'Puente Ezequiel Demonty',
    suitableOrigins: ['valentin-alsina', 'lanus-oeste'],
    suitableDestinations: ['oeste', 'barracas'] },
  // Desde Quilmes
  { id: 'ruta-quilmes-autopista', name: 'Av. Calchaquí → Acceso Sudeste → Au. Buenos Aires–La Plata',
    corridorCodes: ['QL_CALCHAQUI', 'ACCESO_SUDESTE', 'AU_BSAS_LA_PLATA'], accessBridge: 'Autopista Bs. As.–La Plata',
    suitableOrigins: ['quilmes-centro', 'bernal', 'solano', 'ezpeleta'],
    suitableDestinations: ['centro', 'puerto-madero', 'norte', 'la-boca'] },
  { id: 'ruta-quilmes-mitre', name: 'Camino Gral. Belgrano → Av. Mitre → Nuevo Puente Pueyrredón',
    corridorCodes: ['QL_CAMINO_BELGRANO', 'AV_MITRE', 'PUENTE_PUEYRREDON'], accessBridge: 'Nuevo Puente Pueyrredón',
    suitableOrigins: ['bernal', 'quilmes-centro', 'solano'],
    suitableDestinations: ['constitucion', 'barracas', 'centro'] },
  // Desde Lomas de Zamora
  { id: 'ruta-lomas-yrigoyen', name: 'Av. H. Yrigoyen (Lomas) → Av. H. Yrigoyen (Lanús) → Nuevo Puente Pueyrredón',
    corridorCodes: ['LZ_YRIGOYEN', 'LN_YRIGOYEN', 'AV_YRIGOYEN', 'PUENTE_PUEYRREDON'], accessBridge: 'Nuevo Puente Pueyrredón',
    suitableOrigins: ['lomas-centro', 'banfield', 'temperley'],
    suitableDestinations: ['centro', 'constitucion', 'norte', 'barracas', 'puerto-madero', 'la-boca'] },
  { id: 'ruta-lomas-camino-negro', name: 'Camino Negro → Puente La Noria → Av. Gral. Paz',
    corridorCodes: ['LZ_CAMINO_NEGRO'], accessBridge: 'Puente La Noria',
    suitableOrigins: ['lomas-centro', 'villa-fiorito', 'banfield'],
    suitableDestinations: ['oeste', 'barracas'] },
  // Desde Almirante Brown
  { id: 'ruta-brown-yrigoyen', name: 'Av. H. Yrigoyen (Alte. Brown → Lomas → Lanús) → Nuevo Puente Pueyrredón',
    corridorCodes: ['AB_YRIGOYEN', 'LZ_YRIGOYEN', 'LN_YRIGOYEN', 'AV_YRIGOYEN', 'PUENTE_PUEYRREDON'], accessBridge: 'Nuevo Puente Pueyrredón',
    suitableOrigins: ['adrogue', 'burzaco', 'longchamps'],
    suitableDestinations: ['centro', 'constitucion', 'norte', 'barracas', 'puerto-madero', 'la-boca', 'oeste'] },
  // Desde Berazategui
  { id: 'ruta-berazategui-autopista', name: 'Av. 14 → Au. Buenos Aires–La Plata → Bajada Puerto / 25 de Mayo',
    corridorCodes: ['BZ_AV_14', 'AU_BSAS_LA_PLATA'], accessBridge: 'Autopista Bs. As.–La Plata',
    suitableOrigins: ['berazategui-centro', 'ranelagh', 'hudson'],
    suitableDestinations: ['centro', 'puerto-madero', 'norte', 'la-boca', 'oeste'] },
  { id: 'ruta-berazategui-belgrano', name: 'Camino Gral. Belgrano (Berazategui → Quilmes) → Av. Mitre → Nuevo Puente Pueyrredón',
    corridorCodes: ['BZ_CAMINO_BELGRANO', 'QL_CAMINO_BELGRANO', 'AV_MITRE', 'PUENTE_PUEYRREDON'], accessBridge: 'Nuevo Puente Pueyrredón',
    suitableOrigins: ['berazategui-centro', 'ranelagh'],
    suitableDestinations: ['constitucion', 'barracas', 'centro'] },
  // Desde Florencio Varela
  { id: 'ruta-varela-autopista', name: 'Av. San Martín (Varela) → Av. Calchaquí → Acceso Sudeste → Au. Buenos Aires–La Plata',
    corridorCodes: ['FV_SAN_MARTIN', 'QL_CALCHAQUI', 'ACCESO_SUDESTE', 'AU_BSAS_LA_PLATA'], accessBridge: 'Autopista Bs. As.–La Plata',
    suitableOrigins: ['varela-centro', 'bosques', 'zeballos'],
    suitableDestinations: ['centro', 'puerto-madero', 'norte', 'la-boca', 'constitucion', 'barracas', 'oeste'] },
];

export interface CabaAnalysisResult {
  recommendedRoute: string; reason: string; trafficStatusLabel: string; trafficLevel: TrafficLevel;
  /** null si desde esa zona hay una sola ruta cargada. */
  alternativeRoute: string | null; alternativeStatusLabel: string | null; alertBanner: string | null;
  warnings: string[]; hasSufficientData: boolean;
}

interface EvaluatedRoute {
  route: CabaRouteOption;
  citizen: IncidentDTO[];
  live: LiveIncidentDTO[];
  brokenSignals: SignalDTO[];
  hasCut: boolean;
  delayMinutes: number;
  penalty: number;
  level: TrafficLevel;
}

const NEAR_ROUTE_METERS = 60;
const kx = 91600, ky = 110540; // metros por grado en Avellaneda (longitud, latitud)

/** Distancia en metros de un punto a la línea más cercana de la ruta. */
function distanceToRoute(lng: number, lat: number, lines: [number, number][][]): number {
  let best = Infinity;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const ax = (line[i - 1][0] - lng) * kx, ay = (line[i - 1][1] - lat) * ky;
      const dx = (line[i][0] - line[i - 1][0]) * kx, dy = (line[i][1] - line[i - 1][1]) * ky;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
  }
  return best;
}

function liveTouchesRoute(inc: LiveIncidentDTO, lines: [number, number][][]): boolean {
  const pts = inc.geometry.type === 'Point' ? [inc.geometry.coordinates] : inc.geometry.coordinates;
  return pts.some(([lng, lat]) => distanceToRoute(lng, lat, lines) <= NEAR_ROUTE_METERS);
}

function statusLabel(item: EvaluatedRoute, liveEnabled: boolean): string {
  const delay = item.delayMinutes >= 1 ? ` (${Math.round(item.delayMinutes)} min de demora)` : '';
  switch (item.level) {
    case 'CORTADO': return 'Corte total en el recorrido';
    case 'CRITICO': return `Tránsito parado o accidente${delay}`;
    case 'INTENSO': return `Tránsito intenso${delay}`;
    case 'MODERADO': return `Demoras moderadas${delay}`;
    case 'NORMAL': return liveEnabled ? 'Circulación normal según el tránsito en vivo' : 'Circulación normal';
    default: return 'Sin datos recientes: no podemos confirmar cómo está';
  }
}

/** Minutos extra de demora a partir de los cuales conviene una ruta que no va derecho al destino. */
export const DETOUR_MINUTES = 15;

export function analyzeRoutesToCaba(params: {
  originZone: string; destinationZone: string; incidents: IncidentDTO[]; signals: SignalDTO[];
  /** Incidentes en vivo (TomTom). null = no hay datos en vivo disponibles. */
  liveIncidents?: LiveIncidentDTO[] | null;
}): CabaAnalysisResult {
  const { originZone, destinationZone, incidents, signals } = params;
  const liveEnabled = Array.isArray(params.liveIncidents);
  const live = params.liveIncidents ?? [];
  const active = incidents.filter((i) => i.reliability >= 0.2);

  // Primero las rutas que mejor encajan con el origen y el destino elegidos.
  const fit = (r: CabaRouteOption) => (r.suitableOrigins.includes(originZone) ? 2 : 0) + (r.suitableDestinations.includes(destinationZone) ? 2 : 0);
  // Solo rutas que salen de la zona elegida: si la natural tiene demoras, no tiene sentido mandar a alguien
  // de Quilmes a cruzar por Dock Sud. Si ninguna ruta sale de esa zona, se consideran todas.
  const fromOrigin = CABA_ROUTES.filter((r) => r.suitableOrigins.includes(originZone));
  const candidates = [...(fromOrigin.length ? fromOrigin : CABA_ROUTES)].sort((a, b) => fit(b) - fit(a));

  const evaluated: EvaluatedRoute[] = candidates.map((route) => {
    const lines = AVELLANEDA_CORRIDORS.filter((c) => route.corridorCodes.includes(c.code)).map((c) => c.coordinates);
    const citizen = active.filter((i) =>
      (i.corridorCode && route.corridorCodes.includes(i.corridorCode)) || distanceToRoute(i.lng, i.lat, lines) <= NEAR_ROUTE_METERS);
    const routeLive = live.filter((inc) => liveTouchesRoute(inc, lines));
    const brokenSignals = signals.filter((s) => ['APAGADO', 'TILDADO', 'IRREGULAR'].includes(s.status)
      && ((s.corridorCode && route.corridorCodes.includes(s.corridorCode)) || distanceToRoute(s.lng, s.lat, lines) <= 30));

    const hasCut = citizen.some((i) => i.type === 'AVENIDA_CORTADA' || i.type === 'CALLE_CORTADA') || routeLive.some((i) => i.kind === 'CORTE');
    const delayMinutes = routeLive.reduce((n, i) => n + (i.delayMinutes ?? 0), 0);
    const liveSevere = routeLive.some((i) => i.kind === 'ACCIDENTE' || i.severity >= 3);
    const liveMedium = routeLive.some((i) => i.severity >= 2) || delayMinutes >= 8;
    const citizenMaxSev = Math.max(0, ...citizen.map((i) => i.severity));

    let level: TrafficLevel;
    if (hasCut) level = 'CORTADO';
    else if (liveSevere || citizenMaxSev >= 3) level = 'CRITICO';
    else if (liveMedium || citizenMaxSev >= 2) level = 'INTENSO';
    else if (routeLive.length > 0 || citizen.length > 0 || brokenSignals.length > 0) level = 'MODERADO';
    else level = liveEnabled ? 'NORMAL' : 'SIN_DATOS';

    const penalty = (hasCut ? 100 : 0)
      + citizen.reduce((acc, i) => acc + i.severity * 10 * i.reliability, 0)
      + routeLive.reduce((acc, i) => acc + (i.kind === 'ACCIDENTE' ? 30 : i.severity * 8), 0)
      + delayMinutes * 2
      + brokenSignals.length * 6;
    return { route, citizen, live: routeLive, brokenSignals, hasCut, delayMinutes, penalty, level };
  });

  // Gana la de menor penalidad; ante empate, la que mejor encaja con el viaje.
  const primary = evaluated[0];
  const ranked = [...evaluated].sort((a, b) => a.penalty - b.penalty || fit(b.route) - fit(a.route));
  // Una ruta que no va hacia el destino elegido solo gana si la que sí va está realmente mal:
  // cortada o con bastante más demora. Unos minutos de diferencia no justifican un desvío largo.
  const goesThere = (e: EvaluatedRoute) => e.route.suitableDestinations.includes(destinationZone);
  let recommended = ranked[0];
  const bestToDestination = ranked.find(goesThere);
  if (!goesThere(recommended) && bestToDestination && !bestToDestination.hasCut
    && bestToDestination.delayMinutes - recommended.delayMinutes < DETOUR_MINUTES) {
    recommended = bestToDestination;
  }
  const alternative = ranked.find((e) => e.route.id !== recommended.route.id) ?? null;

  const warnings: string[] = [];
  const primaryProblems = primary.citizen.length + primary.live.length;
  if (primary.route.id !== recommended.route.id && primaryProblems > 0) {
    const what = primary.hasCut ? 'un corte' : primary.delayMinutes >= 1 ? `${Math.round(primary.delayMinutes)} min de demora` : 'complicaciones';
    warnings.push(`${primary.route.accessBridge} tiene ${what}: conviene otra ruta.`);
  }
  for (const sig of recommended.brokenSignals) warnings.push(`Semáforo ${sig.status.toLowerCase()} en ${sig.intersection}.`);

  let reason: string;
  if (primary.route.id !== recommended.route.id) {
    reason = `Se evitó ${primary.route.accessBridge}: ${statusLabel(primary, liveEnabled).toLowerCase()}.`;
  } else if (recommended.level === 'NORMAL') {
    reason = 'Es la más directa desde tu zona y ahora no tiene problemas.';
  } else if (recommended.level === 'SIN_DATOS') {
    reason = 'Es la más directa desde tu zona. No hay datos recientes para confirmar cómo está.';
  } else if (!alternative) {
    reason = 'Es la ruta más directa desde tu zona. Ahora tiene algunos problemas.';
  } else {
    reason = 'Tiene algunos problemas, pero menos que las otras opciones.';
  }

  return {
    recommendedRoute: recommended.route.name, reason,
    trafficStatusLabel: statusLabel(recommended, liveEnabled), trafficLevel: recommended.level,
    alternativeRoute: alternative?.route.name ?? null, alternativeStatusLabel: alternative ? statusLabel(alternative, liveEnabled) : null,
    alertBanner: warnings[0] ?? null, warnings,
    hasSufficientData: recommended.level !== 'SIN_DATOS',
  };
}
