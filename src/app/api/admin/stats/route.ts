import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { effectiveWorkStatus } from '@/lib/work-status';

// Números para el tablero del Municipio, sobre los reportes de vecinos de los últimos N días.
export async function GET(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const days = Math.min(365, Math.max(7, Number(req.nextUrl.searchParams.get('days')) || 30));
  const since = new Date(Date.now() - days * 86400000);
  const rows = await prisma.incidentReport.findMany({
    where: { sourceType: { not: 'ADMIN' }, reportedAt: { gte: since } },
    select: { type: true, status: true, workStatus: true, assignedArea: true, reportedAt: true, resolvedAt: true, signalId: true, addressLabel: true },
  });

  const hours = (r: { reportedAt: Date; resolvedAt: Date | null }) => r.resolvedAt ? (r.resolvedAt.getTime() - r.reportedAt.getTime()) / 3600000 : null;
  const median = (xs: number[]) => {
    if (!xs.length) return null;
    const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2);
    return +(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(1);
  };

  const withWs = rows.map((r) => ({ ...r, ws: effectiveWorkStatus(r) }));
  const resolved = withWs.filter((r) => r.ws === 'RESUELTO');
  const resolvedHours = resolved.map(hours).filter((h): h is number => h !== null && h >= 0);

  const count = <T extends string>(keys: T[]) => keys.reduce<Record<string, number>>((a, k) => { a[k] = (a[k] ?? 0) + 1; return a; }, {});

  // Reportes por semana (lunes a domingo), de la más vieja a la más nueva.
  const weekStart = (d: Date) => { const x = new Date(d); x.setUTCHours(3, 0, 0, 0); const dow = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - dow); return x.toISOString().slice(0, 10); };
  const perWeek = count(rows.map((r) => weekStart(r.reportedAt)));

  // Tiempo de resolución por área.
  const byArea: Record<string, { resolved: number; medianHours: number | null; open: number }> = {};
  for (const area of new Set(withWs.map((r) => r.assignedArea ?? 'Sin asignar'))) {
    const inArea = withWs.filter((r) => (r.assignedArea ?? 'Sin asignar') === area);
    const res = inArea.filter((r) => r.ws === 'RESUELTO');
    byArea[area] = {
      resolved: res.length,
      medianHours: median(res.map(hours).filter((h): h is number => h !== null && h >= 0)),
      open: inArea.filter((r) => ['NUEVO', 'ASIGNADO', 'EN_REPARACION'].includes(r.ws)).length,
    };
  }

  // Semáforos con más reportes en el período.
  const sigCounts = count(rows.filter((r) => r.signalId).map((r) => r.signalId as string));
  const topIds = Object.entries(sigCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const sigNames = await prisma.trafficSignal.findMany({ where: { id: { in: topIds.map(([id]) => id) } }, select: { id: true, intersection: true, status: true } });
  const topSignals = topIds.map(([id, n]) => {
    const sig = sigNames.find((s) => s.id === id);
    return { id, reports: n, intersection: sig?.intersection ?? '(semáforo borrado)', status: sig?.status ?? null };
  });

  const [signalsTotal, signalsBroken] = await Promise.all([
    prisma.trafficSignal.count(),
    prisma.trafficSignal.count({ where: { status: { in: ['APAGADO', 'TILDADO', 'IRREGULAR'] } } }),
  ]);

  return NextResponse.json({
    days,
    totals: {
      reports: rows.length,
      open: withWs.filter((r) => ['NUEVO', 'ASIGNADO', 'EN_REPARACION'].includes(r.ws)).length,
      resolved: resolved.length,
      discarded: withWs.filter((r) => r.ws === 'DESCARTADO').length,
      medianResolutionHours: median(resolvedHours),
      signalsTotal, signalsBroken,
    },
    perWeek: Object.entries(perWeek).sort(([a], [b]) => a.localeCompare(b)).map(([week, n]) => ({ week, n })),
    byType: Object.entries(count(rows.map((r) => r.type))).sort((a, b) => b[1] - a[1]).map(([type, n]) => ({ type, n })),
    byArea: Object.entries(byArea).map(([area, v]) => ({ area, ...v })).sort((a, b) => (b.open + b.resolved) - (a.open + a.resolved)),
    topSignals,
  });
}
