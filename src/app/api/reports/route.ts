import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getIncidentSeverity } from '@/lib/reliability';
import { LIMITS, clientFingerprint, minutesAgo } from '@/lib/rate-limit';
import { newTrackingCode } from '@/lib/work-status';
import { parseDataUrl } from '@/lib/photos';
import { findDuplicate } from '@/lib/duplicates';
import { COVERAGE_BOX } from '@/lib/coverage';
import { nearestCorridorCode } from '@/lib/georef';
import { AVELLANEDA_CORRIDORS } from '@/lib/avellaneda-network';
import type { IncidentType, SignalStatus } from '@/types/traffic';

const ReportSchema = z.object({
  type: z.enum([
    'SEMAFORO_APAGADO', 'SEMAFORO_TILDADO', 'SEMAFORO_IRREGULAR',
    'CALLE_CORTADA', 'AVENIDA_CORTADA', 'ACCIDENTE',
    'TRANSITO_DETENIDO', 'TRANSITO_INTENSO', 'OBRA', 'ANIEGO', 'OTRO',
  ]),
  // Dentro del recuadro de la zona cubierta (Avellaneda, Lanús y Quilmes).
  lat: z.number().min(COVERAGE_BOX.minLat).max(COVERAGE_BOX.maxLat),
  lng: z.number().min(COVERAGE_BOX.minLng).max(COVERAGE_BOX.maxLng),
  description: z.string().max(400).optional(),
  addressLabel: z.string().max(150).optional(),
  corridorCode: z.string().optional(),
  signalId: z.string().optional(),
  deviceHash: z.string().optional(),
  photoBase64: z.string().optional(),
  // true = el vecino ya vio el reporte parecido y aclaró que es otro problema.
  notDuplicate: z.boolean().optional(),
});

function distM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function POST(req: NextRequest) {
  try {
    const data = ReportSchema.parse(await req.json());
    const muni = await prisma.municipality.findUnique({ where: { slug: 'avellaneda' } });
    if (!muni) return NextResponse.json({ error: 'Municipio no inicializado' }, { status: 500 });

    // Límite por persona: frena reportes falsos en cantidad desde una misma conexión.
    const ipHash = clientFingerprint(req);
    const [last15, lastDay, recentSameType] = await Promise.all([
      prisma.incidentReport.count({ where: { reporterIpHash: ipHash, reportedAt: { gte: minutesAgo(15) } } }),
      prisma.incidentReport.count({ where: { reporterIpHash: ipHash, reportedAt: { gte: minutesAgo(24 * 60) } } }),
      prisma.incidentReport.findMany({
        where: { reporterIpHash: ipHash, type: data.type, reportedAt: { gte: minutesAgo(LIMITS.sameReportMinutes) } },
        select: { lat: true, lng: true },
      }),
    ]);
    if (last15 >= LIMITS.reportsPer15Min || lastDay >= LIMITS.reportsPerDay) {
      return NextResponse.json({ error: 'Enviaste muchos reportes seguidos. Esperá un rato y probá de nuevo.' }, { status: 429 });
    }
    if (recentSameType.some((r) => distM(r.lat, r.lng, data.lat, data.lng) <= LIMITS.sameReportMeters)) {
      return NextResponse.json({ error: 'Ya reportaste este problema hace un rato. Si sigue igual, confirmalo desde el mapa.' }, { status: 409 });
    }

    // ¿Otro vecino ya reportó este mismo problema? Se ofrece confirmarlo en lugar de duplicarlo.
    if (!data.notDuplicate) {
      const candidates = await prisma.incidentReport.findMany({
        where: {
          status: { in: ['ACTIVO', 'VERIFICADO'] }, sourceType: { not: 'ADMIN' },
          lastActivityAt: { gte: minutesAgo(24 * 60) },
          lat: { gte: data.lat - 0.002, lte: data.lat + 0.002 }, lng: { gte: data.lng - 0.002, lte: data.lng + 0.002 },
        },
        select: { id: true, type: true, lat: true, lng: true, signalId: true, reportedAt: true, lastActivityAt: true },
      });
      const dup = findDuplicate({ type: data.type, lat: data.lat, lng: data.lng, signalId: data.signalId }, candidates);
      if (dup) {
        const full = await prisma.incidentReport.findUnique({
          where: { id: dup.id }, select: { id: true, type: true, addressLabel: true, reportedAt: true, confirmations: true, trackingCode: true },
        });
        return NextResponse.json({
          error: 'Ya hay un reporte de este problema acá.',
          // Campos elegidos uno por uno: nunca se envían datos internos del reporte.
          duplicate: full && {
            id: full.id, type: full.type, addressLabel: full.addressLabel, confirmations: full.confirmations,
            trackingCode: full.trackingCode, reportedAt: full.reportedAt.toISOString(),
          },
        }, { status: 409 });
      }
    }

    // Foto opcional: se valida acá y se guarda aparte después de crear el reporte.
    const photo = data.photoBase64 ? parseDataUrl(data.photoBase64) : null;

    // Avenida del reporte: la más cercana a su línea (no a su centro: las avenidas son largas), a menos de 60 m.
    const corridorCode = data.corridorCode && AVELLANEDA_CORRIDORS.some((c) => c.code === data.corridorCode)
      ? data.corridorCode
      : nearestCorridorCode(data.lat, data.lng, 60);

    // Número de seguimiento para el vecino (se reintenta en el caso rarísimo de que se repita).
    let trackingCode = newTrackingCode();
    for (let i = 0; i < 3 && await prisma.incidentReport.findFirst({ where: { trackingCode }, select: { id: true } }); i++) {
      trackingCode = newTrackingCode();
    }
    const created = await prisma.incidentReport.create({
      data: {
        trackingCode,
        municipalityId: muni.id, corridorCode, signalId: data.signalId ?? null,
        type: data.type, severity: getIncidentSeverity(data.type as IncidentType),
        description: data.description?.trim() || null, addressLabel: data.addressLabel?.trim() || null,
        lat: data.lat, lng: data.lng, status: 'ACTIVO', sourceType: 'CITIZEN',
        confirmations: 1, resolutions: 0, reliability: 0.45, reporterIpHash: ipHash,
      },
    });

    if (photo) {
      const saved = await prisma.reportPhoto.create({ data: { reportId: created.id, mimeType: photo.mimeType, data: photo.bytes } });
      await prisma.incidentReport.update({ where: { id: created.id }, data: { photoUrl: `/api/photos/${saved.id}` } });
    }

    if (data.signalId && data.type.startsWith('SEMAFORO_')) {
      const map: Record<string, SignalStatus> = { SEMAFORO_APAGADO: 'APAGADO', SEMAFORO_TILDADO: 'TILDADO', SEMAFORO_IRREGULAR: 'IRREGULAR' };
      const nextStatus = map[data.type] || 'IRREGULAR';
      const prev = await prisma.trafficSignal.findUnique({ where: { id: data.signalId } });
      await prisma.trafficSignal.update({ where: { id: data.signalId }, data: { status: nextStatus, sourceType: 'CITIZEN', reportCount: { increment: 1 }, lastReportedAt: new Date() } });
      await prisma.statusHistory.create({ data: { entityType: 'SIGNAL', entityId: data.signalId, previousStatus: prev?.status, newStatus: nextStatus, reason: `Reporte ciudadano: ${data.type}`, sourceType: 'CITIZEN' } });
    }
    await prisma.statusHistory.create({ data: { entityType: 'INCIDENT', entityId: created.id, newStatus: 'ACTIVO', reason: data.type, sourceType: 'CITIZEN' } });
    // Solo lo necesario: no se devuelven datos internos como la huella de la conexión.
    return NextResponse.json({ incident: { id: created.id, type: created.type, trackingCode: created.trackingCode } }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) return NextResponse.json({ error: 'La ubicaci\u00f3n queda fuera de la zona que cubre la app, o faltan datos', details: err.issues }, { status: 400 });
    return NextResponse.json({ error: 'Error interno al guardar reporte' }, { status: 500 });
  }
}
