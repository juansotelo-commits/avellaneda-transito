import type { CorridorDTO, IncidentDTO, LiveIncidentDTO, OverallStatus } from '@/types/traffic';
import { liveIncidentInCoverage } from '@/lib/coverage';
import { liveOnAvenue } from '@/lib/on-avenue';

const CITIZEN_CUT_TYPES = new Set(['CALLE_CORTADA', 'AVENIDA_CORTADA']);
export const BIG_JAM_MINUTES = 8;
export const BIG_JAM_METERS = 1000;

export interface AvellanedaAhora {
  status: OverallStatus; label: string; emoji: string; summary: string;
  activeCount: number; cutsCount: number;
  liveCounts: { cuts: number; jams: number; severe: number; works: number } | null;
}

function plural(n: number, singular: string, pluralForm: string) {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

/**
 * Estado general de Avellaneda combinando los reportes de vecinos con los incidentes
 * en vivo de TomTom que caen dentro del partido (los de CABA o Lanús no cuentan).
 */
export function computeAvellanedaAhora(
  citizenIncidents: IncidentDTO[], corridors: CorridorDTO[], liveIncidents: LiveIncidentDTO[] | null,
): AvellanedaAhora {
  const citizenCuts = citizenIncidents.filter((i) => CITIZEN_CUT_TYPES.has(i.type)).length;
  const criticalCorridors = corridors.filter((c) => c.status === 'CRITICO' || c.status === 'CORTADO').length;

  const local = liveIncidents ? liveIncidents.filter(liveIncidentInCoverage) : [];
  const liveCuts = local.filter((i) => i.kind === 'CORTE').length;
  // Cortes sobre avenidas y accesos: son los que definen si el tránsito está complicado.
  const avenueCuts = local.filter((i) => i.kind === 'CORTE' && liveOnAvenue(i)).length
    + citizenIncidents.filter((i) => i.type === 'AVENIDA_CORTADA').length;
  const liveJams = local.filter((i) => i.kind === 'EMBOTELLAMIENTO').length;
  // TomTom marca como "grave" cualquier tramo lento, aunque sean 3 minutos en 200 m (la hora pico normal).
  // Cuentan como serios los accidentes y los embotellamientos largos o con mucha demora.
  const severeJams = local.filter((i) => i.kind === 'EMBOTELLAMIENTO' && i.severity === 3);
  const bigJams = severeJams.filter((i) => (i.delayMinutes ?? 0) >= BIG_JAM_MINUTES || (i.lengthMeters ?? 0) >= BIG_JAM_METERS).length;
  const avenueJams = local.filter((i) => i.kind === 'EMBOTELLAMIENTO' && liveOnAvenue(i)).length;
  const accidents = local.filter((i) => i.kind === 'ACCIDENTE').length;
  const serious = bigJams + accidents;
  const liveSevere = severeJams.length + accidents;
  const liveWorks = local.filter((i) => i.kind === 'OBRA' || i.kind === 'CARRIL_CERRADO').length;
  const liveOther = local.length - liveCuts - liveJams - liveWorks - accidents;

  const totalCuts = citizenCuts + liveCuts;
  const problems = citizenIncidents.length + local.length;

  let status: OverallStatus;
  let label: string;
  let emoji: string;
  // Sin datos en vivo y sin reportes, no se puede decir que la circulación es normal.
  if (problems === 0 && !liveIncidents) { status = 'SIN_DATOS'; label = 'Sin datos en vivo por ahora'; emoji = '\u{26AA}'; }
  else if (problems === 0) { status = 'NORMAL'; label = 'Circulación normal'; emoji = '\u{1F7E2}'; }
  // La zona cubre varios partidos: los umbrales miran sobre todo las avenidas, no las calles chicas.
  else if (avenueCuts >= 3 || serious >= 5 || criticalCorridors >= 3) { status = 'CRITICO'; label = 'Tránsito crítico'; emoji = '\u{1F534}'; }
  else if (avenueCuts >= 1 || serious >= 2 || avenueJams >= 5 || citizenCuts > 0 || criticalCorridors > 0 || totalCuts >= 12) { status = 'COMPLICADO'; label = 'Tránsito complicado'; emoji = '\u{1F7E0}'; }
  else { status = 'MODERADO'; label = 'Tránsito con demoras'; emoji = '\u{1F7E1}'; }

  const parts = [
    totalCuts > 0 ? `${plural(totalCuts, 'corte', 'cortes')}${avenueCuts > 0 ? ` (${avenueCuts} en avenidas)` : ''}` : null,
    liveJams > 0 ? `${plural(liveJams, 'zona con tránsito lento', 'zonas con tránsito lento')}${avenueJams > 0 ? ` (${avenueJams} en avenidas)` : ''}` : null,
    accidents > 0 ? plural(accidents, 'accidente', 'accidentes') : null,
    liveWorks > 0 ? plural(liveWorks, 'obra', 'obras') : null,
    liveOther > 0 ? plural(liveOther, 'otro incidente', 'otros incidentes') : null,
    citizenIncidents.length > 0 ? plural(citizenIncidents.length, 'reporte de vecinos', 'reportes de vecinos') : null,
  ].filter(Boolean);
  const liveNote = liveIncidents ? '' : ' No pudimos actualizar el tránsito en vivo: se muestran solo los reportes de vecinos y del Municipio.';
  const summary = parts.length
    ? `Ahora: ${parts.join(' · ')}.${liveNote}`
    : liveIncidents ? 'Sin cortes ni demoras por ahora.' : liveNote.trim();

  return {
    status, label, emoji, summary,
    activeCount: problems, cutsCount: totalCuts,
    liveCounts: liveIncidents ? { cuts: liveCuts, jams: liveJams, severe: liveSevere, works: liveWorks } : null,
  };
}
