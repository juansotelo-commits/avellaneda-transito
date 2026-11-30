import { appIcon } from '@/lib/app-icon';

// Íconos de la app instalable: /icons/192 y /icons/512.
export function generateStaticParams() {
  return [{ size: '192' }, { size: '512' }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const n = Number(size);
  if (n !== 192 && n !== 512) return new Response('No existe', { status: 404 });
  return appIcon(n);
}
