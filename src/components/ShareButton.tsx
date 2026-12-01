'use client';

import { useState } from 'react';

// Comparte un semáforo o un reporte con su link directo.
// En el celular abre el menú de compartir del teléfono (WhatsApp, etc.);
// en la computadora copia el texto con el link.
export default function ShareButton({ text, path, className = '' }: { text: string; path: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try { await navigator.share({ text, url }); } catch { /* el vecino canceló */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
    }
  };

  return (
    <button type="button" onClick={() => void share()}
      className={`py-3 rounded-xl bg-white border border-vereda text-asfalto font-bold text-[15px] ${className}`}>
      {copied ? 'Link copiado' : 'Compartir'}
    </button>
  );
}
