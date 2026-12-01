import { appIcon } from '@/lib/app-icon';

// Íconos de la app instalable: /icons/192, /icons/512 y /icons/512-maskable (con margen para Android).
export function generateStaticParams() {
  return [{ size: '192' }, { size: '512' }, { size: '512-maskable' }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  if (size === '512-maskable') return appIcon(512, { maskable: true });
  const n = Number(size);
  if (n !== 192 && n !== 512) return new Response('No existe', { status: 404 });
  return appIcon(n);
}
