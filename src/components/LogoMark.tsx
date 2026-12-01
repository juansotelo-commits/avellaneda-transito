import { LOGO_DEFS, LOGO_T } from '@/lib/logo';

// El logo como elemento de la página.
// - Normal: la T sobre su cuadrado blanco, como el ícono del celular (cartel de instalar, carteles con QR).
// - bare: solo la T, sin fondo (encabezados blancos de la app, el Admin y la guía).
export default function LogoMark({ size = 40, className = '', bare = false }: { size?: number; className?: string; bare?: boolean }) {
  return (
    <svg viewBox={bare ? '12 16 116 116' : '0 0 140 140'} width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: `${LOGO_DEFS}${bare ? '' : '<rect width="140" height="140" rx="30" fill="url(#trnBg)"/>'}${LOGO_T}` }} />
  );
}
