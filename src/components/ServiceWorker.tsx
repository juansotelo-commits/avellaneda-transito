'use client';

import { useEffect } from 'react';

// Registra el funcionamiento sin conexión (public/sw.js). Solo en la versión publicada.
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => { /* sin service worker la app funciona igual, solo online */ });
  }, []);
  return null;
}
