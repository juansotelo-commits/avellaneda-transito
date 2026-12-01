'use client';

import { useEffect, useRef, useState } from 'react';

// Botón "Capas": reemplaza los cuatro botones ON/OFF que tapaban el mapa.

interface Layer { key: string; label: string; detail: string; on: boolean; toggle: () => void; available: boolean }

export default function LayersMenu({ layers, onOpenAccesses, accessesCount }: {
  layers: Layer[]; onOpenAccesses: () => void; accessesCount: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  return (
    <div ref={ref} className="relative pointer-events-auto">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Capas del mapa"
        className={`h-11 px-3 rounded-xl shadow-lg border flex items-center gap-1.5 text-sm font-bold ${open ? 'bg-asfalto text-white border-asfalto' : 'bg-white text-asfalto border-vereda'}`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
          <path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" />
        </svg>
        Capas
      </button>
      {open && (
        <div className="absolute right-0 bottom-full mb-2 w-72 bg-white rounded-2xl shadow-2xl border border-vereda p-2 z-40">
          {layers.filter((l) => l.available).map((l) => (
            <label key={l.key} className="flex items-center justify-between gap-3 px-2 py-2 rounded-xl hover:bg-vereda/50 cursor-pointer">
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-asfalto">{l.label}</span>
                <span className="block text-xs text-slate-500">{l.detail}</span>
              </span>
              <input type="checkbox" role="switch" checked={l.on} onChange={l.toggle} className="sr-only peer" />
              <span aria-hidden="true" className="relative w-11 h-6 rounded-full bg-slate-300 peer-checked:bg-asfalto transition-colors shrink-0 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-vial
                after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
            </label>
          ))}
          <button onClick={() => { setOpen(false); onOpenAccesses(); }}
            className="w-full mt-1 flex items-center justify-between px-2 py-2.5 rounded-xl border-t border-vereda text-left hover:bg-vereda/50">
            <span>
              <span className="block text-[15px] font-semibold text-asfalto">Accesos a CABA</span>
              <span className="block text-xs text-slate-500">{`Estado de los ${accessesCount} puentes y accesos`}</span>
            </span>
            <span aria-hidden="true" className="text-slate-500 text-lg">›</span>
          </button>
        </div>
      )}
    </div>
  );
}
