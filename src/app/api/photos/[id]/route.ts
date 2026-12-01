import { prisma } from '@/lib/prisma';

// Foto de un reporte. No cambia nunca, así que el navegador y la CDN la guardan mucho tiempo.
// Las de reportes descartados no se muestran (pueden tener datos personales).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = await prisma.reportPhoto.findUnique({
    where: { id }, select: { mimeType: true, data: true, report: { select: { status: true } } },
  });
  if (!photo || photo.report.status === 'DESCARTADO') return new Response('No existe', { status: 404 });
  return new Response(photo.data, {
    headers: {
      'Content-Type': photo.mimeType,
      'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable',
    },
  });
}
