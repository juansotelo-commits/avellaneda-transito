import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { HISTORY_DAYS, computeSignalHistory } from '@/lib/signal-history';

// Historial público de un semáforo (últimos 90 días). Cambia poco: 5 minutos de caché en la CDN.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reports = await prisma.incidentReport.findMany({
    where: { signalId: id, reportedAt: { gte: new Date(Date.now() - HISTORY_DAYS * 86400_000) }, status: { not: 'DESCARTADO' } },
    select: { type: true, reportedAt: true, resolvedAt: true },
  });
  return NextResponse.json(computeSignalHistory(reports), {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
  });
}
