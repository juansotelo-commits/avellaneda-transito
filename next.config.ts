import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Navegadores viejos y lectores de links piden /favicon.ico: se les da el ícono actual (PNG).
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/icons/192' }];
  },
  // El service worker se revisa siempre, para que las versiones nuevas lleguen enseguida.
  async headers() {
    return [{ source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
