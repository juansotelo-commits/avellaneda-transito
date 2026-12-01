import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { WORK_STATUS_PUBLIC, effectiveWorkStatus } from '@/lib/work-status';

// Estado público de un reporte por su número de seguimiento. No expone notas internas ni datos del vecino.
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get('c') ?? '').trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (code.length !== 6) return NextResponse.json({ error: 'El número tiene 6 letras y números' }, { status: 400 });
  const r = await prisma.incidentReport.findUnique({
    where: { trackingCode: code },
    select: { type: true, addressLabel: true, reportedAt: true, resolvedAt: true, status: true, workStatus: true, assignedArea: true, lastActivityAt: true },
  });
  if (!r) return NextResponse.json({ error: 'No encontramos ese reporte. Puede haberse borrado por ser falso o repetido.' }, { status: 404 });
  const ws = effectiveWorkStatus(r);
  return NextResponse.json({
    code, type: r.type, addressLabel: r.addressLabel, reportedAt: r.reportedAt.toISOString(),
    updatedAt: r.lastActivityAt.toISOString(), resolvedAt: r.resolvedAt?.toISOString() ?? null,
    workStatus: ws, ...WORK_STATUS_PUBLIC[ws], area: ws === 'NUEVO' ? null : r.assignedArea,
  }, { headers: { 'Cache-Control': 'no-store' } });
}
