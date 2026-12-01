import { ImageResponse } from 'next/og';
import { BRAND } from '@/lib/brand';
import { logoDataUri } from '@/lib/logo';

// Imagen que aparece al compartir el link (WhatsApp, redes).
export const alt = `${BRAND.name} · ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', background: 'linear-gradient(180deg, #26262a 0%, #0b0b0c 55%, #000 100%)', display: 'flex', alignItems: 'center', padding: '0 90px', gap: 70 }}>
        <img src={logoDataUri()} width={300} height={300} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 84, fontWeight: 800, color: '#ffffff', lineHeight: 1 }}>{BRAND.shortName}</div>
          <div style={{ fontSize: 44, color: '#F2C230', fontWeight: 700 }}>{BRAND.tagline}</div>
          <div style={{ fontSize: 30, color: '#cbd5e1', maxWidth: 820, lineHeight: 1.3 }}>
            {`Cortes, semáforos y tránsito en vivo en ${BRAND.city}. Reportá un problema en un minuto.`}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
