import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { analyzeRoutesToCaba } from '@/lib/caba-router';
import { toIncidentDTO } from '@/lib/incident-dto';
import type { IncidentDTO, SignalDTO } from '@/types/traffic';


export async function GET(req: NextRequest) {
  const originZone = req.nextUrl.searchParams.get('origin') || 'avellaneda-centro';
  const destinationZone = req.nextUrl.searchParams.get('destination') || 'centro';

  const incidentsRaw = await prisma.incidentReport.findMany({
    where: { status: { in: ['ACTIVO', 'VERIFICADO'] } },
  });
  const signalsRaw = await prisma.trafficSignal.findMany();

  const incidents: IncidentDTO[] = incidentsRaw
    .map(toIncidentDTO)
    .filter((i) => i.reliability >= 0.2);

  const signals: SignalDTO[] = signalsRaw.map((s) => ({
    ...s, status: s.status as SignalDTO['status'],
    lastReportedAt: s.lastReportedAt ? s.lastReportedAt.toISOString() : null,
  }));

  return NextResponse.json(analyzeRoutesToCaba({ originZone, destinationZone, incidents, signals }));
}
