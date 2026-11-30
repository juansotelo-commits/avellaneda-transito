import type { MetadataRoute } from 'next';

// Permite instalar la web en el celular: ícono en la pantalla de inicio y pantalla completa.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Avellaneda Tránsito',
    short_name: 'Tránsito Avellaneda',
    description: 'Estado del tránsito, semáforos, cortes y accesos a CABA en Avellaneda',
    lang: 'es-AR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
