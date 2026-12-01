// Logo de Transitando: una T amarilla sobre asfalto. El brazo es un semáforo acostado y el palo,
// una calle con su línea pintada; una línea fina separa el semáforo de la calle.
// Todo el dibujo está en un cuadro de 140 x 140 y se usa igual en íconos, pestaña, encabezado y tarjeta.

export const LOGO_COLORS = { asfalto: '#262B30', vial: '#F2C230', rojo: '#ef4444', ambar: '#f59e0b', verde: '#22c55e' };

const { asfalto, vial, rojo, ambar, verde } = LOGO_COLORS;

/** Solo la T (sin fondo), en coordenadas de 0 a 140. */
export const LOGO_T = [
  `<rect x="18" y="22" width="104" height="38" rx="9" fill="${vial}"/>`,
  `<rect x="51" y="62.5" width="38" height="59.5" rx="6" fill="${vial}"/>`,
  `<rect x="51" y="62.5" width="38" height="8" fill="${vial}"/>`,
  ...[[41, rojo], [70, ambar], [99, verde]].flatMap(([cx, c]) => [
    `<circle cx="${cx}" cy="41" r="11.5" fill="${asfalto}"/>`,
    `<circle cx="${cx}" cy="41" r="8" fill="${c}"/>`,
  ]),
  `<line x1="70" y1="70" x2="70" y2="116" stroke="${asfalto}" stroke-width="4" stroke-dasharray="9 7"/>`,
].join('');

/**
 * El logo completo como SVG.
 * - rounded: esquinas redondeadas (pestaña, encabezado). Los íconos del celular van cuadrados: el teléfono los recorta.
 * - safe: achica la T para íconos "maskable" de Android, que pueden recortarse en círculo.
 */
export function logoSvg({ rounded = true, safe = false }: { rounded?: boolean; safe?: boolean } = {}): string {
  const bg = `<rect width="140" height="140" ${rounded ? 'rx="30"' : ''} fill="${asfalto}"/>`;
  const t = safe ? `<g transform="translate(17.5 17.5) scale(0.75)">${LOGO_T}</g>` : LOGO_T;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">${bg}${t}</svg>`;
}

export const logoDataUri = (opts?: Parameters<typeof logoSvg>[0]) =>
  `data:image/svg+xml;base64,${Buffer.from(logoSvg(opts)).toString('base64')}`;
