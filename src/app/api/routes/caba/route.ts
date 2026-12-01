import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { analyzeRoutesToCaba } from '@/lib/caba-router';
import { toIncidentDTO } from '@/lib/incident-dto';
import { getLiveTraffic } from '@/lib/live-traffic';
import { activeRecurringIncidents } from '@/lib/recurring-incidents';
import type { IncidentDTO, SignalDTO } from '@/types/traffic';

// Recomendación de ruta hacia CABA. Se guarda 1 minuto en la CDN (por origen y destino).
export async function GET(req: NextRequest) {
  const originZone = req.nextUrl.searchParams.get('origin') || 'avellaneda-centro';
  const destinationZone = req.nextUrl.searchParams.get('destination') || 'centro';

  const incidentsRaw = await prisma.incidentReport.findMany({
    where: { status: { in: ['ACTIVO', 'VERIFICADO'] } },
  });
  const signalsRaw = await prisma.trafficSignal.findMany();

  const recurring = await activeRecurringIncidents().catch(() => []);
  const incidents: IncidentDTO[] = [...incidentsRaw.map(toIncidentDTO), ...recurring]
    .filter((i) => i.reliability >= 0.2);

  const signals: SignalDTO[] = signalsRaw.map((s) => ({
    ...s, status: s.status as SignalDTO['status'],
    lastReportedAt: s.lastReportedAt ? s.lastReportedAt.toISOString() : null,
  }));

  // Tránsito en vivo (TomTom); si no está disponible, se decide solo con los reportes.
  const live = await getLiveTraffic().catch(() => null);
  const liveIncidents = live?.enabled && live.updatedAt ? live.incidents : null;

  return NextResponse.json(analyzeRoutesToCaba({ originZone, destinationZone, incidents, signals, liveIncidents }), {
    headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
  });
}
