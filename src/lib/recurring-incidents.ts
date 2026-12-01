import { prisma } from '@/lib/prisma';
import { currentOccurrence, describeRecurrence } from '@/lib/recurring';
import type { IncidentDTO } from '@/types/traffic';

// Los cortes que se repiten y están vigentes ahora, con forma de reporte del Municipio,
// para que el mapa, "Mi zona", "Ir a CABA" y el estado general los tengan en cuenta.
export async function activeRecurringIncidents(now = new Date()): Promise<IncidentDTO[]> {
  const rows = await prisma.recurringCut.findMany({ where: { active: true } });
  const out: IncidentDTO[] = [];
  for (const r of rows) {
    const occ = currentOccurrence(r, now);
    if (!occ) continue;
    out.push({
      id: `rec-${r.id}`, corridorCode: r.corridorCode, signalId: null,
      type: r.corridorCode ? 'AVENIDA_CORTADA' : 'CALLE_CORTADA', severity: 4,
      description: `${r.description} (${describeRecurrence(r).toLowerCase()})`, photoUrl: null,
      lat: r.lat, lng: r.lng, addressLabel: r.addressLabel, status: 'VERIFICADO', sourceType: 'ADMIN',
      confirmations: 1, resolutions: 0, reliability: 1,
      reportedAt: occ.start.toISOString(), lastActivityAt: occ.start.toISOString(),
      startsAt: occ.start.toISOString(), endsAt: occ.end.toISOString(),
    });
  }
  return out;
}
