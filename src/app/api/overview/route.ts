import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { toIncidentDTO } from '@/lib/incident-dto';
import { activeRecurringIncidents } from '@/lib/recurring-incidents';
import { barrioStatuses } from '@/lib/barrios';
import { getLiveTraffic } from '@/lib/live-traffic';
import { computeAvellanedaAhora } from '@/lib/avellaneda-status';
import type { CorridorDTO, IncidentDTO, SignalDTO, TrafficLevel } from '@/types/traffic';

const TRAFFIC_LEVELS: TrafficLevel[] = ['NORMAL', 'MODERADO', 'INTENSO', 'CRITICO', 'CORTADO', 'SIN_DATOS'];
const CUT_TYPES = new Set(['CALLE_CORTADA', 'AVENIDA_CORTADA']);
const CRITICAL_TYPES = new Set(['ACCIDENTE', 'TRANSITO_DETENIDO']);

function corridorStatusFromIncidents(incidents: IncidentDTO[]): TrafficLevel {
  if (incidents.length === 0) return 'NORMAL';
  if (incidents.some((i) => CUT_TYPES.has(i.type))) return 'CORTADO';
  if (incidents.some((i) => CRITICAL_TYPES.has(i.type) || i.severity >= 3)) return 'CRITICO';
  if (incidents.length >= 2 || incidents.some((i) => i.type === 'TRANSITO_INTENSO')) return 'INTENSO';
  return 'MODERADO';
}

function parseCoordinates(json: string): [number, number][] {
  try {
    const value = JSON.parse(json);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    // Cortes programados que ya terminaron: se cierran solos.
    const now = new Date();
    await prisma.incidentReport.updateMany({
      where: { status: { in: ['ACTIVO', 'VERIFICADO'] }, endsAt: { lte: now } },
      data: { status: 'RESUELTO', resolvedAt: now },
    });
    const [corridorsRaw, signalsRaw, incidentsRaw] = await Promise.all([
      prisma.roadCorridor.findMany({ orderBy: { name: 'asc' } }),
      prisma.trafficSignal.findMany(),
      prisma.incidentReport.findMany({
        // Los programados que todavía no empezaron no se muestran.
        where: { status: { in: ['ACTIVO', 'VERIFICADO'] }, OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
      }),
    ]);

    const recurring = await activeRecurringIncidents(now).catch(() => []);
    const incidents: IncidentDTO[] = [...incidentsRaw.map(toIncidentDTO), ...recurring]
      .filter((i) => i.reliability >= 0.2);

    const signals: SignalDTO[] = signalsRaw.map((s) => ({
      id: s.id, intersection: s.intersection, corridorCode: s.corridorCode, lat: s.lat, lng: s.lng,
      status: s.status as SignalDTO['status'], sourceType: s.sourceType, reportCount: s.reportCount,
      lastReportedAt: s.lastReportedAt ? s.lastReportedAt.toISOString() : null,
    }));

    const corridors: CorridorDTO[] = corridorsRaw.map((c) => {
      const related = incidents.filter((i) => i.corridorCode === c.code);
      const manual = TRAFFIC_LEVELS.includes(c.manualStatus as TrafficLevel) ? (c.manualStatus as TrafficLevel) : null;
      const lastReportAt = related.reduce<string | null>(
        (latest, i) => (!latest || i.lastActivityAt > latest ? i.lastActivityAt : latest), null);
      return {
        id: c.id, code: c.code, name: c.name, category: c.category, isCabaAccess: c.isCabaAccess,
        coordinates: parseCoordinates(c.coordinatesJson), centerLat: c.centerLat, centerLng: c.centerLng,
        status: manual ?? corridorStatusFromIncidents(related),
        activeIncidentCount: related.length, lastReportAt,
        sourceLabel: manual ? 'Estado cargado por el municipio' : 'Reportes ciudadanos',
      };
    });

    const cabaAccesses = corridors.filter((c) => c.isCabaAccess);

    // Incidentes en vivo (TomTom). Si no hay clave o falla, se usa solo lo de los vecinos.
    const live = await getLiveTraffic().catch(() => null);
    const liveIncidents = live?.enabled && live.updatedAt ? live.incidents : null;
    const avellanedaAhora = computeAvellanedaAhora(incidents, corridors, liveIncidents);
    // Estado de cada localidad (Avellaneda Centro, Dock Sud, Sarandí, ...).
    const barrios = barrioStatuses({ incidents, signals, live: liveIncidents ?? [] });

    return NextResponse.json({
      avellanedaAhora,
      corridors,
      signals,
      incidents,
      cabaAccesses,
      barrios,
      updatedAt: new Date().toISOString(),
    }, {
      // La CDN de Vercel guarda la respuesta 15 s y se la da a todos los que la pidan en ese lapso:
      // con cientos de vecinos mirando el mapa, la base recibe ~4 consultas por minuto en vez de cientos.
      // ?fresh=... (Admin, o después de reportar) pide datos sin esperar.
      headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30' },
    });
  } catch (error) {
    console.error('Error en /api/overview:', error);
    return NextResponse.json(
      {
        status: 'ERROR', summary: 'Sin datos disponibles', diagnostico: diagnose(error),
        corridors: [], signals: [], incidents: [], cabaAccesses: [],
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

/** Clasifica el error sin exponer datos sensibles (ni la URL ni la contraseña de la base). */
function diagnose(error: unknown): { tipo: string; codigo: string | null } {
  if (!process.env.DATABASE_URL) return { tipo: 'FALTA_DATABASE_URL', codigo: null };
  const e = error as { name?: string; code?: string; errorCode?: string; message?: string } | null;
  const codigo = e?.code ?? e?.errorCode ?? null;
  const msg = e?.message ?? '';
  if (/Can't reach database server|timed out|ECONNREFUSED|ENOTFOUND/i.test(msg)) return { tipo: 'NO_CONECTA_A_LA_BASE', codigo };
  if (/Authentication failed|password authentication/i.test(msg)) return { tipo: 'USUARIO_O_CLAVE_INCORRECTOS', codigo };
  if (/table .* does not exist|relation .* does not exist/i.test(msg)) return { tipo: 'FALTAN_TABLAS', codigo };
  if (/must start with the protocol|invalid.*url/i.test(msg)) return { tipo: 'DATABASE_URL_MAL_FORMADA', codigo };
  if (codigo === 'P2021' || codigo === 'P2022') return { tipo: 'FALTAN_TABLAS', codigo };
  if (codigo === 'P1000') return { tipo: 'USUARIO_O_CLAVE_INCORRECTOS', codigo };
  if (codigo === 'P1001' || codigo === 'P1002' || codigo === 'P1017') return { tipo: 'NO_CONECTA_A_LA_BASE', codigo };
  if (codigo === 'P1003') return { tipo: 'LA_BASE_NO_EXISTE', codigo };
  if (e?.name === 'PrismaClientInitializationError') return { tipo: 'ERROR_AL_INICIAR_PRISMA', codigo };
  return { tipo: 'OTRO', codigo: codigo ?? e?.name ?? null };
}
