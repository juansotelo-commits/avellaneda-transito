import type { LiveIncidentDTO } from '@/types/traffic';
import { nearestCorridorCode } from '@/lib/georef';

// ¿El incidente en vivo está sobre una avenida o acceso del mapa? Un corte en una avenida pesa mucho
// más que uno en una calle de barrio (TomTom informa muchos cortes chicos, por ejemplo obras de cuadra).
export function liveOnAvenue(inc: LiveIncidentDTO, maxMeters = 40): boolean {
  const pts = inc.geometry.type === 'Point' ? [inc.geometry.coordinates] : inc.geometry.coordinates;
  return pts.some(([lng, lat]) => nearestCorridorCode(lat, lng, maxMeters) !== null);
}
