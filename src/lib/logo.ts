// Logo de Transitando: una T sobre fondo blanco. El brazo es un semáforo amarillo acostado y el palo,
// una calle gris asfalto con su línea blanca; las dos partes van pegadas, como un semáforo sobre su calle.
// Con volumen, como los íconos actuales: la T flota con una sombra suave, el amarillo va de más claro
// (arriba) a más intenso (abajo) con un borde inferior que le da espesor, y las luces tienen brillo de vidrio.
// Todo el dibujo está en un cuadro de 140 x 140 y se usa igual en íconos, pestaña, encabezado y tarjeta.

export const LOGO_COLORS = { fondo: '#ffffff', vial: '#F2C230', calle: '#4a4e55', rojo: '#ef4444', ambar: '#f59e0b', verde: '#22c55e' };

const { vial, rojo, ambar, verde } = LOGO_COLORS;
const ink = '#111214'; // huecos de las luces

/** Definiciones (degradés, sombra y brillo). Los id llevan prefijo para no chocar con otros SVG de la página. */
export const LOGO_DEFS = `<defs>
<linearGradient id="trnBg" x1="0" y1="0" x2="0" y2="140" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9ecef"/></linearGradient>
<linearGradient id="trnYellow" x1="0" y1="22" x2="0" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFE066"/><stop offset="0.5" stop-color="${vial}"/><stop offset="1" stop-color="#E3A800"/></linearGradient>
<linearGradient id="trnRoad" x1="51" y1="0" x2="89" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3f434a"/><stop offset="0.5" stop-color="#5a5f67"/><stop offset="1" stop-color="#3f434a"/></linearGradient>
<radialGradient id="trnGloss" cx="0.36" cy="0.3" r="0.75"><stop offset="0" stop-color="#fff" stop-opacity="0.65"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/></radialGradient>
<filter id="trnShadow" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="3.5" stdDeviation="3.5" flood-color="#1b1f24" flood-opacity="0.32"/></filter>
</defs>`;

/** Solo la T (sin fondo), en coordenadas de 0 a 140. Necesita LOGO_DEFS en el mismo SVG. */
export const LOGO_T = [
  '<g filter="url(#trnShadow)">',
  // La calle va primero y entra por debajo del semáforo: quedan pegados.
  '<rect x="51" y="50" width="38" height="72" rx="6" fill="url(#trnRoad)"/>',
  '<rect x="18" y="22" width="104" height="38" rx="9" fill="url(#trnYellow)"/>',
  '</g>',
  // Espesor del semáforo: un borde inferior más oscuro y un filo de luz arriba.
  '<rect x="22" y="56" width="96" height="2.5" rx="1.25" fill="#B98500" fill-opacity="0.55"/>',
  '<rect x="22" y="23.5" width="96" height="2" rx="1" fill="#fff" fill-opacity="0.55"/>',
  ...[[41, rojo], [70, ambar], [99, verde]].flatMap(([cx, c]) => [
    `<circle cx="${cx}" cy="41" r="11.5" fill="${ink}"/>`,
    `<circle cx="${cx}" cy="41" r="8" fill="${c}"/>`,
    `<circle cx="${cx}" cy="41" r="8" fill="url(#trnGloss)"/>`,
  ]),
  '<line x1="70" y1="68" x2="70" y2="116" stroke="#ffffff" stroke-opacity="0.95" stroke-width="4" stroke-dasharray="9 7"/>',
].join('');

/**
 * El logo completo como SVG.
 * - rounded: esquinas redondeadas (pestaña, encabezado). Los íconos del celular van cuadrados: el teléfono los recorta.
 * - safe: achica la T para íconos "maskable" de Android, que pueden recortarse en círculo.
 */
export function logoSvg({ rounded = true, safe = false }: { rounded?: boolean; safe?: boolean } = {}): string {
  const bg = `<rect width="140" height="140" ${rounded ? 'rx="30"' : ''} fill="url(#trnBg)"/>`;
  const t = safe ? `<g transform="translate(17.5 17.5) scale(0.75)">${LOGO_T}</g>` : LOGO_T;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">${LOGO_DEFS}${bg}${t}</svg>`;
}

export const logoDataUri = (opts?: Parameters<typeof logoSvg>[0]) =>
  `data:image/svg+xml;base64,${Buffer.from(logoSvg(opts)).toString('base64')}`;
