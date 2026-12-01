'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';

// Encabezado: la placa de la marca (como un cartel de calle) y, debajo, cómo está el tránsito ahora.

const STATUS_COLOR: Record<string, string> = {
  NORMAL: '#16a34a', MODERADO: '#eab308', COMPLICADO: '#f97316', CRITICO: '#dc2626',
};

interface Props {
  status: { status: string; label: string; summary: string } | null;
  liveUpdatedAt: string | null;
}

function TrafficLightMark() {
  return (
    <span aria-hidden="true" className="flex flex-col items-center justify-between w-[15px] h-[34px] rounded-[5px] bg-asfalto-suave py-[3px] ring-1 ring-white/70 shrink-0">
      <span className="w-[9px] h-[9px] rounded-full bg-[#ef4444]" />
      <span className="w-[9px] h-[9px] rounded-full bg-[#f59e0b]" />
      <span className="w-[9px] h-[9px] rounded-full bg-[#22c55e]" />
    </span>
  );
}

export default function AppHeader({ status, liveUpdatedAt }: Props) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [menu]);

  const time = liveUpdatedAt
    ? new Date(liveUpdatedAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' })
    : null;

  return (
    <div className="pointer-events-auto rounded-2xl shadow-lg bg-white overflow-visible">
      <div className="placa rounded-t-2xl px-3.5 py-2.5 flex items-center gap-2.5">
        <TrafficLightMark />
        <div className="min-w-0 flex-1 leading-none">
          <p className="font-sign font-bold text-[26px] tracking-[0.01em]">{BRAND.shortName}</p>
          <p className="text-[11px] text-white/70 mt-0.5">{BRAND.city}</p>
        </div>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-haspopup="menu" aria-label="Más opciones"
            className="w-10 h-10 -mr-1 rounded-xl flex items-center justify-center text-white hover:bg-white/10">
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          {menu && (
            <div role="menu" className="absolute right-0 mt-2 w-56 bg-white text-asfalto rounded-xl shadow-2xl border border-vereda py-1 z-50">
              {[
                ['/seguimiento', 'Mis reportes'],
                ['/municipios', 'Para municipios'],
                ['/privacidad', 'Privacidad'],
                ['/admin', 'Acceso del Municipio'],
              ].map(([href, label]) => (
                <Link key={href} role="menuitem" href={href} className="block px-4 py-2.5 text-[15px] font-semibold hover:bg-vereda/60">{label}</Link>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="px-3.5 py-2.5">
        <p className="flex items-center gap-2">
          <span aria-hidden="true" className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white shadow"
            style={{ backgroundColor: status ? STATUS_COLOR[status.status] ?? '#64748b' : '#cbd5e1' }} />
          <span className="font-sign font-bold text-xl text-asfalto leading-tight">{status ? status.label : 'Cargando…'}</span>
        </p>
        {status && <p className="text-[13px] text-asfalto-suave leading-snug mt-0.5">{status.summary}</p>}
        {time && <p className="text-[11px] text-slate-500 mt-1">{`Tránsito en vivo de TomTom, actualizado ${time}`}</p>}
      </div>
    </div>
  );
}
