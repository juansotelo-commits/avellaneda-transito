import { LOGO_COLORS, LOGO_T } from '@/lib/logo';

// El logo como elemento de la página (encabezado, Admin, cartel de instalar, carteles con QR).
export default function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: `<rect width="140" height="140" rx="30" fill="${LOGO_COLORS.asfalto}"/>${LOGO_T}` }} />
  );
}
