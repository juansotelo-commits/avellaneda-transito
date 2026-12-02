'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import LogoMark from '@/components/LogoMark';
import type { BarrioStatus } from '@/lib/barrios';

// Encabezado: la marca y, debajo, cómo está el tránsito ahora (en general y por barrio).

const STATUS_COLOR: Record<string, string> = {
  NORMAL: '#16a34a', MODERADO: '#eab308', COMPLICADO: '#f97316', CRITICO: '#dc2626',
};

interface Props {
  status: { status: string; label: string; summary: string } | null;
  liveUpdatedAt: string | null;
  /** El tránsito en vivo está configurado pero no se pudo actualizar. */
  liveDown?: boolean;
  barrios?: BarrioStatus[];
  /** Barrio donde está el vecino (si compartió su ubicación): va primero en la lista. */
  userBarrio?: string | null;
  onFocusBarrio?: (b: BarrioStatus) => void;
  onOpenNews?: () => void;
}

const LEVEL_ORDER: Record<string, number> = { CRITICO: 0, COMPLICADO: 1, MODERADO: 2, NORMAL: 3 };

export default function AppHeader({ status, liveUpdatedAt, liveDown = false, barrios = [], userBarrio = null, onFocusBarrio, onOpenNews }: Props) {
  const [menu, setMenu] = useState(false);
  const [showBarrios, setShowBarrios] = useState(false);
  // Agrupados por partido (el del vecino primero) y, dentro de cada uno, de peor a mejor.
  const byLevel = (a: BarrioStatus, b: BarrioStatus) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.name.localeCompare(b.name, 'es');
  const userPartido = barrios.find((b) => b.name === userBarrio)?.partido;
  const partidos = [...new Set(barrios.map((b) => b.partido))].sort((a, b) => Number(b === userPartido) - Number(a === userPartido));
  const groups = partidos.map((p) => ({
    partido: p,
    items: barrios.filter((b) => b.partido === p).sort((a, b) => Number(b.name === userBarrio) - Number(a.name === userBarrio) || byLevel(a, b)),
  }));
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
    <div className="pointer-events-auto rounded-2xl shadow-lg bg-white border border-vereda overflow-visible">
      <div className="px-3 pt-2.5 pb-2 flex items-center gap-2 border-b border-vereda">
        <LogoMark bare size={42} />
        <div className="min-w-0 flex-1 leading-none">
          <h1 className="font-sign font-bold text-[26px] tracking-[0.01em] text-asfalto">{BRAND.shortName}</h1>
          <p className="text-[11px] text-asfalto-suave mt-0.5">{BRAND.city}</p>
        </div>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-haspopup="menu" aria-label="Más opciones"
            className="w-10 h-10 -mr-1 rounded-xl flex items-center justify-center text-asfalto hover:bg-vereda/70">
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
        {liveDown
          ? <p role="status" className="text-[11px] font-semibold text-amber-700 mt-1">{'Tránsito en vivo no disponible por ahora. Se reintenta solo.'}</p>
          : time && <p className="text-[11px] text-slate-500 mt-1">{`Tránsito en vivo de TomTom, actualizado ${time}`}</p>}
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
          {barrios.length > 0 && (
            <button onClick={() => setShowBarrios((v) => !v)} aria-expanded={showBarrios}
              className="flex items-center gap-1 text-[13px] font-bold text-asfalto underline underline-offset-4">
              {showBarrios ? 'Ocultar barrios' : 'Ver por barrio'}
              <span aria-hidden="true" className={`transition-transform ${showBarrios ? 'rotate-180' : ''}`}>{'\u25BE'}</span>
            </button>
          )}
          {onOpenNews && (
            <button onClick={onOpenNews} className="text-[13px] font-bold text-asfalto underline underline-offset-4">{'Ver novedades en lista'}</button>
          )}
        </div>
      </div>
      {showBarrios && (
        <div className="border-t border-vereda max-h-[45vh] overflow-y-auto">
          {groups.map((g) => (
          <section key={g.partido} aria-label={g.partido}>
          <h2 className="sticky top-0 bg-vereda/90 backdrop-blur px-3.5 py-1 text-[12px] font-bold text-asfalto-suave">{g.partido}</h2>
          <ul>
          {g.items.map((b) => (
            <li key={b.name}>
              <button onClick={() => { onFocusBarrio?.(b); setShowBarrios(false); }}
                className="w-full text-left px-3.5 py-2 flex items-start gap-2 hover:bg-vereda/50 border-b border-vereda last:border-0">
                <span aria-hidden="true" className="mt-1.5 w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLOR[b.level] }} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-bold text-[15px] text-asfalto">
                      {b.name}{b.name === userBarrio && <span className="ml-1.5 text-[11px] font-bold text-asfalto-suave">{'Estás acá'}</span>}
                    </span>
                    <span className="text-[12px] font-bold text-asfalto-suave shrink-0">{b.label}</span>
                  </span>
                  <span className="block text-[12px] text-asfalto-suave">{b.summary}</span>
                </span>
              </button>
            </li>
          ))}
          </ul>
          </section>
          ))}
        </div>
      )}
    </div>
  );
}
