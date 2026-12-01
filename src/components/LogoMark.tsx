import { LOGO_DEFS, LOGO_T } from '@/lib/logo';

// El logo como elemento de la página.
// - Normal: la T sobre su cuadrado blanco, como el ícono del celular (se usa en todos lados).
// - bare: solo la T, sin fondo (para fondos claros donde no haga falta el cuadrado).
export default function LogoMark({ size = 40, className = '', bare = false }: { size?: number; className?: string; bare?: boolean }) {
  return (
    <svg viewBox={bare ? '14 18 112 112' : '0 0 140 140'} width={size} height={size} aria-hidden="true" className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: `${LOGO_DEFS}${bare ? '' : '<rect width="140" height="140" rx="30" fill="url(#trnBg)"/>'}${LOGO_T}` }} />
  );
}
