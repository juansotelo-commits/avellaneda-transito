import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AREAS, WORK_STATUS_LABEL, effectiveWorkStatus, isWorkStatus } from '@/lib/work-status';

// Bandeja de reclamos: reportes de vecinos con su estado de trabajo, área y notas internas.
// Los cortes que carga el Municipio no entran acá (se manejan en su propia lista).

const OPEN = ['NUEVO', 'ASIGNADO', 'EN_REPARACION'];

export async function GET(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const view = req.nextUrl.searchParams.get('view') ?? 'abiertos';
  const rows = await prisma.incidentReport.findMany({
    // Un empleado de área ve los reclamos de su área y los que todavía no tienen área.
    where: { sourceType: { not: 'ADMIN' }, ...(session.role === 'AREA' ? { OR: [{ assignedArea: session.area }, { assignedArea: null }] } : {}) },
    orderBy: { reportedAt: 'desc' },
    take: 400,
    select: {
      id: true, type: true, description: true, addressLabel: true, photoUrl: true, lat: true, lng: true,
      status: true, workStatus: true, assignedArea: true, trackingCode: true, reportedAt: true, resolvedAt: true,
      confirmations: true, resolutions: true, signalId: true,
      notes: { orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, text: true, author: true, createdAt: true } },
    },
  });
  const items = rows
    .map((r) => ({ ...r, workStatus: effectiveWorkStatus(r) }))
    .filter((r) => view === 'todos'
      || (view === 'abiertos' && OPEN.includes(r.workStatus))
      || (view === 'cerrados' && !OPEN.includes(r.workStatus)));
  const counts = rows.reduce<Record<string, number>>((acc, r) => {
    const ws = effectiveWorkStatus(r); acc[ws] = (acc[ws] ?? 0) + 1; return acc;
  }, {});
  return NextResponse.json({ items, counts });
}

export async function PATCH(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === 'string' ? body.id : '';
  const prev = id ? await prisma.incidentReport.findUnique({ where: { id } }) : null;
  if (!prev) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });
  if (session.role === 'AREA' && prev.assignedArea && prev.assignedArea !== session.area) {
    return NextResponse.json({ error: 'Ese reclamo es de otra área' }, { status: 403 });
  }

  const data: Record<string, unknown> = { lastActivityAt: new Date() };
  const prevWs = effectiveWorkStatus(prev);
  let nextWs = prevWs;
  if (body.workStatus !== undefined) {
    if (!isWorkStatus(body.workStatus)) return NextResponse.json({ error: 'Estado inválido' }, { status: 400 });
    nextWs = body.workStatus;
    data.workStatus = nextWs;
    if (nextWs === 'RESUELTO') { data.status = 'RESUELTO'; data.resolvedAt = new Date(); }
    else if (nextWs === 'DESCARTADO') { data.status = 'DESCARTADO'; data.resolvedAt = new Date(); }
    // Reabrir: vuelve al mapa como reporte confirmado por el Municipio.
    else if (prev.status === 'RESUELTO' || prev.status === 'DESCARTADO') { data.status = 'VERIFICADO'; data.resolvedAt = null; }
  }
  if (body.assignedArea !== undefined) {
    const area = body.assignedArea === null || body.assignedArea === '' ? null : String(body.assignedArea);
    if (area !== null && !(AREAS as readonly string[]).includes(area)) return NextResponse.json({ error: 'Área inválida' }, { status: 400 });
    // Un empleado de área solo puede tomar el reclamo para su área o devolverlo sin asignar.
    if (session.role === 'AREA' && area !== null && area !== session.area) {
      return NextResponse.json({ error: 'Solo podés asignar reclamos a tu área' }, { status: 403 });
    }
    data.assignedArea = area;
    // Asignar un reclamo nuevo lo pasa a "Asignado".
    if (area && prevWs === 'NUEVO' && body.workStatus === undefined) { nextWs = 'ASIGNADO'; data.workStatus = 'ASIGNADO'; }
  }
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

  const updated = await prisma.incidentReport.update({ where: { id }, data });
  if (nextWs !== prevWs) {
    await prisma.statusHistory.create({
      data: {
        entityType: 'INCIDENT_WORK', entityId: id, previousStatus: prevWs, newStatus: nextWs,
        reason: `${WORK_STATUS_LABEL[nextWs]} · ${session.name} (${session.email})`, sourceType: 'ADMIN',
      },
    });
    // Un semáforo reparado vuelve a figurar como funcionando.
    if (nextWs === 'RESUELTO' && prev.signalId && prev.type.startsWith('SEMAFORO_')) {
      await prisma.trafficSignal.update({ where: { id: prev.signalId }, data: { status: 'FUNCIONANDO', lastReportedAt: new Date() } });
    }
  }
  if (note) await prisma.reportNote.create({ data: { reportId: id, text: note, author: session.name === 'Administrador principal' ? session.email : `${session.name} (${session.email})` } });
  return NextResponse.json({ ok: true, workStatus: effectiveWorkStatus(updated) });
}
