import { NextRequest, NextResponse } from 'next/server';
import { isAdminRole, verifyAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AVELLANEDA_CORRIDORS } from '@/lib/avellaneda-network';
import { describeRecurrence, isValidTime, occurrences, parseDays } from '@/lib/recurring';

// Ubicación fija que proponía el formulario viejo de cortes.
const OLD_DEFAULT_CUT_POSITION = { lat: -34.6625, lng: -58.3678 };

export async function POST(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isAdminRole(session)) return NextResponse.json({ error: 'Necesitás permisos de administrador' }, { status: 403 });

  const { corridorCode, lat, lng, description, addressLabel, startsAt, endsAt, recurrence } = await req.json();
  const text = typeof description === 'string' ? description.trim().slice(0, 400) : '';
  const latN = Number(lat), lngN = Number(lng);
  if (!text) return NextResponse.json({ error: 'Falta el motivo del corte' }, { status: 400 });
  // Mismos límites que los reportes: Avellaneda y alrededores.
  if (!Number.isFinite(latN) || !Number.isFinite(lngN) || latN < -34.76 || latN > -34.61 || lngN < -58.43 || lngN > -58.27) {
    return NextResponse.json({ error: 'La ubicación falta o queda fuera de la zona que cubre la app' }, { status: 400 });
  }
  // El formulario viejo proponía siempre este punto; si llega, es que no se buscó la dirección.
  if (Math.abs(latN - OLD_DEFAULT_CUT_POSITION.lat) < 1e-4 && Math.abs(lngN - OLD_DEFAULT_CUT_POSITION.lng) < 1e-4) {
    return NextResponse.json({ error: 'Esa es la ubicación por defecto: buscá la dirección real antes de publicar' }, { status: 400 });
  }
  // Fechas opcionales: desde (si es futuro, queda programado) y hasta (se cierra solo).
  const parseDate = (v: unknown) => {
    if (v == null || v === '') return null;
    const d = new Date(String(v));
    return Number.isNaN(d.getTime()) ? undefined : d;
  };
  const start = parseDate(startsAt), end = parseDate(endsAt);
  if (start === undefined || end === undefined) return NextResponse.json({ error: 'Alguna de las fechas no es válida' }, { status: 400 });
  const now = Date.now(), maxAhead = now + 90 * 24 * 3600 * 1000;
  if (start && start.getTime() > maxAhead) return NextResponse.json({ error: 'El corte no puede empezar dentro de más de 90 días' }, { status: 400 });
  if (end && end.getTime() <= Math.max(now, start?.getTime() ?? 0)) {
    return NextResponse.json({ error: 'La fecha de fin tiene que ser posterior al inicio y a este momento' }, { status: 400 });
  }
  if (end && end.getTime() > (start?.getTime() ?? now) + 90 * 24 * 3600 * 1000) {
    return NextResponse.json({ error: 'Un corte puede durar como máximo 90 días' }, { status: 400 });
  }
  // Solo se aceptan avenidas que existen en el mapa; si no, es una calle común.
  const corridor = AVELLANEDA_CORRIDORS.find((c) => c.code === corridorCode) ?? null;
  const muni = await prisma.municipality.findUnique({ where: { slug: 'avellaneda' } });
  if (!muni) return NextResponse.json({ error: 'Sin municipio' }, { status: 500 });

  // Corte que se repite todas las semanas: se guarda aparte y se calcula cuándo está vigente.
  if (recurrence) {
    const days = Array.isArray(recurrence.days) ? parseDays(recurrence.days.join(',')) : [];
    if (!days.length) return NextResponse.json({ error: 'Elegí al menos un día de la semana' }, { status: 400 });
    if (!isValidTime(recurrence.startTime) || !isValidTime(recurrence.endTime) || recurrence.startTime === recurrence.endTime) {
      return NextResponse.json({ error: 'Revisá el horario: desde y hasta, en formato HH:MM' }, { status: 400 });
    }
    const recurring = await prisma.recurringCut.create({
      data: {
        municipalityId: muni.id, description: text, corridorCode: corridor?.code ?? null, lat: latN, lng: lngN,
        addressLabel: typeof addressLabel === 'string' ? addressLabel.trim().slice(0, 150) || null : null,
        days: days.join(','), startTime: recurrence.startTime, endTime: recurrence.endTime, createdBy: session.email,
      },
    });
    return NextResponse.json({ recurring }, { status: 201 });
  }

  const incident = await prisma.incidentReport.create({
    data: {
      municipalityId: muni.id, corridorCode: corridor?.code ?? null,
      type: corridor ? 'AVENIDA_CORTADA' : 'CALLE_CORTADA', severity: 4,
      description: text, addressLabel: typeof addressLabel === 'string' ? addressLabel.trim().slice(0, 150) || null : null,
      lat: latN, lng: lngN,
      status: 'VERIFICADO', sourceType: 'ADMIN', reliability: 1.0, confirmations: 1,
      startsAt: start, endsAt: end,
    },
  });
  return NextResponse.json({ incident }, { status: 201 });
}

export async function GET() {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const [totalReports, activeReports, verifiedReports, resolvedReports, totalSignals, brokenSignals] =
    await Promise.all([
      prisma.incidentReport.count(),
      prisma.incidentReport.count({ where: { status: 'ACTIVO' } }),
      prisma.incidentReport.count({ where: { status: 'VERIFICADO' } }),
      prisma.incidentReport.count({ where: { status: 'RESUELTO' } }),
      prisma.trafficSignal.count(),
      prisma.trafficSignal.count({ where: { status: { in: ['APAGADO', 'TILDADO', 'IRREGULAR'] } } }),
    ]);

  // Cortes programados que todavía no empezaron (no aparecen en el mapa hasta su inicio).
  const upcoming = await prisma.incidentReport.findMany({
    where: { status: { in: ['ACTIVO', 'VERIFICADO'] }, startsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' },
    select: { id: true, type: true, description: true, addressLabel: true, startsAt: true, endsAt: true },
  });
  // Cortes que se repiten, con su descripción y la próxima vez que rigen.
  const recurringRows = await prisma.recurringCut.findMany({ orderBy: { createdAt: 'desc' } });
  const recurring = recurringRows.map((r) => {
    const next = occurrences(r)[0];
    return {
      id: r.id, description: r.description, addressLabel: r.addressLabel, active: r.active,
      schedule: describeRecurrence(r), next: next ? { start: next.start.toISOString(), end: next.end.toISOString() } : null,
    };
  });
  return NextResponse.json({
    stats: { totalReports, activeReports, verifiedReports, resolvedReports, totalSignals, brokenSignals },
    upcoming, recurring,
  });
}

// Pausar, reactivar o borrar un corte que se repite (solo administradores).
export async function PATCH(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isAdminRole(session)) return NextResponse.json({ error: 'Necesitás permisos de administrador' }, { status: 403 });
  const { recurringId, active } = await req.json().catch(() => ({}));
  if (typeof recurringId !== 'string' || typeof active !== 'boolean') return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
  const { count } = await prisma.recurringCut.updateMany({ where: { id: recurringId }, data: { active } });
  return count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'No existe' }, { status: 404 });
}

export async function DELETE(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isAdminRole(session)) return NextResponse.json({ error: 'Necesitás permisos de administrador' }, { status: 403 });
  const id = req.nextUrl.searchParams.get('recurringId');
  if (!id) return NextResponse.json({ error: 'Falta el id' }, { status: 400 });
  const { count } = await prisma.recurringCut.deleteMany({ where: { id } });
  return count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'No existe' }, { status: 404 });
}
