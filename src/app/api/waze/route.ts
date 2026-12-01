import { NextResponse, connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cifsTime, closureSubtype, polyline, segmentAround, shortText, type WazeIncident } from '@/lib/waze-feed';

// Feed público para Waze for Cities. Waze lo consulta cada pocos minutos.
// Incluye: cortes cargados por el Municipio (también los programados) y semáforos que el
// Municipio marcó con falla. No incluye reportes de vecinos sin confirmar.
export async function GET() {
  await connection();
  const now = new Date();
  const [cuts, corridors, signals] = await Promise.all([
    prisma.incidentReport.findMany({
      where: { sourceType: 'ADMIN', status: { in: ['ACTIVO', 'VERIFICADO'] }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    }),
    prisma.roadCorridor.findMany({ select: { code: true, name: true, coordinatesJson: true } }),
    prisma.trafficSignal.findMany({ where: { sourceType: 'ADMIN', status: { in: ['APAGADO', 'TILDADO', 'IRREGULAR'] } } }),
  ]);

  const incidents: WazeIncident[] = [];
  for (const c of cuts) {
    const corridor = corridors.find((x) => x.code === c.corridorCode);
    let line: [number, number][] = [];
    try { line = corridor ? JSON.parse(corridor.coordinatesJson) : []; } catch { line = []; }
    const seg = corridor ? segmentAround(line, [c.lng, c.lat]) : null;
    const text = c.description ?? '';
    const common = {
      id: `corte-${c.id}`,
      street: (corridor?.name.replace(/\s*\(.*?\)\s*/g, ' ').trim()) || c.addressLabel || 'Calle',
      starttime: cifsTime(c.startsAt ?? c.reportedAt),
      ...(c.endsAt ? { endtime: cifsTime(c.endsAt) } : {}),
      description: shortText(text || 'Corte de tránsito'),
      creationtime: cifsTime(c.reportedAt),
      updatetime: cifsTime(c.lastActivityAt),
    };
    if (seg) {
      // Corte sobre una avenida del mapa: cierre real del tramo, en las dos manos.
      incidents.push({ ...common, type: 'ROAD_CLOSED', subtype: closureSubtype(text), polyline: polyline(seg), direction: 'BOTH_DIRECTIONS' });
    } else {
      // Calle sin trazado en el mapa: se avisa como peligro en el punto (no cierra la calle en Waze).
      const p = polyline([[c.lng, c.lat], [c.lng, c.lat]]);
      incidents.push({ ...common, type: 'HAZARD', subtype: 'HAZARD_ON_ROAD', polyline: p, direction: 'ONE_DIRECTION',
        description: shortText(`Calle cortada${text ? `: ${text}` : ''}`) });
    }
  }
  for (const s of signals) {
    const label = s.status === 'APAGADO' ? 'Semáforo apagado' : s.status === 'TILDADO' ? 'Semáforo titilando' : 'Semáforo con fallas';
    incidents.push({
      id: `semaforo-${s.id}`, type: 'HAZARD', subtype: 'HAZARD_ON_ROAD_TRAFFIC_LIGHT_FAULT',
      polyline: polyline([[s.lng, s.lat], [s.lng, s.lat]]), direction: 'ONE_DIRECTION',
      street: s.intersection, description: label,
      ...(s.lastReportedAt ? { starttime: cifsTime(s.lastReportedAt), updatetime: cifsTime(s.lastReportedAt) } : {}),
    });
  }
  return NextResponse.json({ incidents }, { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' } });
}
