import { ImageResponse } from 'next/og';
import { BRAND } from '@/lib/brand';

// Imagen que aparece al compartir el link (WhatsApp, redes).
export const alt = `${BRAND.name} · ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  const light = (color: string) => <div style={{ width: 70, height: 70, borderRadius: 35, background: color, display: 'flex' }} />;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: '#0f172a', display: 'flex', alignItems: 'center', padding: '0 90px', gap: 70 }}>
        <div style={{
          width: 130, height: 330, borderRadius: 34, background: '#334155', border: '8px solid #e2e8f0',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-around', padding: '18px 0',
        }}>
          {light('#ef4444')}{light('#f59e0b')}{light('#22c55e')}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 84, fontWeight: 800, color: '#ffffff', lineHeight: 1 }}>{BRAND.shortName}</div>
          <div style={{ fontSize: 44, color: '#fbbf24', fontWeight: 700 }}>{BRAND.tagline}</div>
          <div style={{ fontSize: 30, color: '#cbd5e1', maxWidth: 820, lineHeight: 1.3 }}>
            {`Cortes, semáforos y tránsito en vivo en ${BRAND.city}. Reportá un problema en un minuto.`}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
