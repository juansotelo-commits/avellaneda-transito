import { ImageResponse } from 'next/og';

// Ícono de la app: un semáforo sobre fondo azul oscuro. Dibujado con formas (sin fuentes ni
// archivos), para que se genere igual en cualquier tamaño. El semáforo ocupa el centro, con
// margen de sobra: Android recorta los íconos en círculo o en forma de gota.
export function appIcon(size: number) {
  const light = (color: string) => (
    <div style={{ width: size * 0.13, height: size * 0.13, borderRadius: '50%', background: color, display: 'flex' }} />
  );
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          width: size * 0.22, height: size * 0.52, borderRadius: size * 0.06, background: '#334155',
          border: `${Math.max(2, size * 0.015)}px solid #e2e8f0`,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-around',
        }}>
          {light('#ef4444')}
          {light('#f59e0b')}
          {light('#22c55e')}
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
