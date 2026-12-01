import type { IncidentReport } from '@prisma/client';
import { refreshIncidentReliability } from '@/lib/reliability';
import type { IncidentDTO } from '@/types/traffic';

// Convierte un reporte de la base en lo que se envía al navegador.
// Se eligen los campos uno por uno, para no mandar datos internos (huella de conexión, área, etc.).
export function toIncidentDTO(inc: IncidentReport): IncidentDTO {
  return {
    id: inc.id, corridorCode: inc.corridorCode, signalId: inc.signalId,
    type: inc.type as IncidentDTO['type'], severity: inc.severity,
    description: inc.description, photoUrl: inc.photoUrl, lat: inc.lat, lng: inc.lng,
    addressLabel: inc.addressLabel, status: inc.status, sourceType: inc.sourceType,
    confirmations: inc.confirmations, resolutions: inc.resolutions,
    reliability: refreshIncidentReliability(inc).reliability,
    reportedAt: inc.reportedAt.toISOString(),
    lastActivityAt: inc.lastActivityAt.toISOString(),
    startsAt: inc.startsAt?.toISOString() ?? null, endsAt: inc.endsAt?.toISOString() ?? null,
  };
}
