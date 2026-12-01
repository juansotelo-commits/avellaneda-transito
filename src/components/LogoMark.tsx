import { LOGO_COLORS, LOGO_T } from '@/lib/logo';

// El logo como elemento de la página.
// - Normal: la T sobre su cuadrado de asfalto (para fondos claros: cartel de instalar, carteles con QR).
// - bare: solo la T, sin fondo ni borde (para la placa oscura del encabezado y del Admin).
export default function LogoMark({ size = 40, className = '', bare = false }: { size?: number; className?: string; bare?: boolean }) {
  return (
    <svg viewBox={bare ? '16 20 108 104' : '0 0 140 140'} width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: bare ? LOGO_T : `<rect width="140" height="140" rx="30" fill="${LOGO_COLORS.asfalto}"/>${LOGO_T}` }} />
  );
}
