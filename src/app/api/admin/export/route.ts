import { NextRequest } from 'next/server';
import { verifyAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { INCIDENT_LABELS, type IncidentType } from '@/types/traffic';
import { WORK_STATUS_LABEL, effectiveWorkStatus } from '@/lib/work-status';

// Descarga de reportes para Excel (CSV con punto y coma y BOM, como lo espera Excel en español).
export async function GET(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return new Response('No autorizado', { status: 401 });

  const days = Math.min(365, Math.max(7, Number(req.nextUrl.searchParams.get('days')) || 90));
  const rows = await prisma.incidentReport.findMany({
    where: { reportedAt: { gte: new Date(Date.now() - days * 86400000) } },
    orderBy: { reportedAt: 'desc' },
    select: {
      trackingCode: true, reportedAt: true, type: true, addressLabel: true, description: true, lat: true, lng: true,
      status: true, workStatus: true, assignedArea: true, resolvedAt: true, sourceType: true, confirmations: true,
    },
  });
  const fmt = (d: Date | null) => d ? d.toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' }) : '';
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    // Evita que Excel interprete el texto como fórmula.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const header = ['Número', 'Fecha', 'Tipo', 'Dirección', 'Descripción', 'Latitud', 'Longitud', 'Origen', 'Estado', 'Área', 'Cerrado', 'Horas hasta cerrar', 'Confirmaciones'];
  const lines = rows.map((r) => {
    const ws = effectiveWorkStatus(r);
    const h = r.resolvedAt ? ((r.resolvedAt.getTime() - r.reportedAt.getTime()) / 3600000).toFixed(1).replace('.', ',') : '';
    return [
      r.trackingCode, fmt(r.reportedAt), INCIDENT_LABELS[r.type as IncidentType] ?? r.type, r.addressLabel, r.description,
      String(r.lat).replace('.', ','), String(r.lng).replace('.', ','), r.sourceType === 'ADMIN' ? 'Municipio' : 'Vecino',
      r.sourceType === 'ADMIN' ? (r.status === 'RESUELTO' ? 'Terminado' : 'Vigente') : WORK_STATUS_LABEL[ws],
      r.assignedArea, fmt(r.resolvedAt), h, r.confirmations,
    ].map(cell).join(';');
  });
  const csv = '﻿' + [header.join(';'), ...lines].join('\r\n');
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="reportes-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
