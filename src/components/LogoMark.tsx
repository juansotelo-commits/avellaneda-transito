import { LOGO_DEFS, LOGO_T } from '@/lib/logo';

// El logo como elemento de la página.
// - Normal: la T sobre su cuadrado negro (para fondos claros: cartel de instalar, carteles con QR).
// - bare: solo la T, sin fondo ni borde (para la placa oscura del encabezado y del Admin).
export default function LogoMark({ size = 40, className = '', bare = false }: { size?: number; className?: string; bare?: boolean }) {
  return (
    <svg viewBox={bare ? '14 18 112 112' : '0 0 140 140'} width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: `${LOGO_DEFS}${bare ? '' : '<rect width="140" height="140" rx="30" fill="url(#trnBg)"/>'}${LOGO_T}` }} />
  );
}
