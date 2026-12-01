import { ImageResponse } from 'next/og';
import { logoDataUri } from '@/lib/logo';

// Íconos de la app (PNG) a partir del logo. Van sin esquinas redondeadas: el teléfono aplica las suyas.
export function appIcon(size: number, { maskable = false }: { maskable?: boolean } = {}) {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoDataUri({ rounded: false, safe: maskable })} width={size} height={size} alt="" />
    ),
    { width: size, height: size },
  );
}
