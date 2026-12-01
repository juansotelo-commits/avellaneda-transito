'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import type { SignalDTO } from '@/types/traffic';
import { BRAND } from '@/lib/brand';
import LogoMark from '@/components/LogoMark';

// Hoja para imprimir: un cartel con QR por semáforo, para pegar en el poste.
// El QR abre la app directo en ese semáforo, con el botón para reportarlo.

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function QrSheetPage() {
  const [signals, setSignals] = useState<SignalDTO[]>([]);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [svgs, setSvgs] = useState<Record<string, string>>({});

  useEffect(() => {
    void fetch('/api/overview').then((r) => r.json()).then((d) => setSignals(d.signals ?? []));
  }, []);

  const matches = useMemo(() => {
    const words = norm(filter).split(/[\s,]+/).filter((w) => w && !['y', 'e', 'av', 'av.'].includes(w));
    return signals
      .filter((s) => words.every((w) => norm(s.intersection).includes(w)))
      .sort((a, b) => a.intersection.localeCompare(b.intersection, 'es'));
  }, [signals, filter]);
  const toPrint = signals.filter((s) => selected.has(s.id)).sort((a, b) => a.intersection.localeCompare(b.intersection, 'es'));

  // Se generan los QR de los elegidos (en SVG, se imprimen nítidos en cualquier tamaño).
  useEffect(() => {
    const missing = toPrint.filter((s) => !svgs[s.id]);
    if (!missing.length) return;
    let cancelled = false;
    void Promise.all(missing.map(async (s) => [s.id, await QRCode.toString(`${window.location.origin}/?s=${s.id}`, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })] as const))
      .then((pairs) => { if (!cancelled) setSvgs((prev) => ({ ...prev, ...Object.fromEntries(pairs) })); });
    return () => { cancelled = true; };
  }, [toPrint, svgs]);

  const toggle = (id: string) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <div className="min-h-screen bg-vereda/40">
      {/* Controles: no salen en la impresión */}
      <div className="print:hidden max-w-4xl mx-auto p-4 sm:p-8 space-y-4">
        <Link href="/admin" className="text-sm font-bold text-asfalto underline">{'← Volver al Admin'}</Link>
        <h1 className="font-sign font-bold text-[32px] leading-tight text-asfalto">{'Carteles con QR para semáforos'}</h1>
        <p className="text-sm text-slate-600">{'Elegí los semáforos, tocá Imprimir y pegá cada cartel en su poste. Al escanearlo, el vecino abre la app en ese semáforo y puede reportarlo.'}</p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={'Buscar por calle (ej.: Mitre)'}
            className="flex-1 border rounded-xl p-2.5 text-sm" />
          <button onClick={() => setSelected(new Set([...selected, ...matches.map((s) => s.id)]))}
            className="px-3 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold">{`Elegir los ${matches.length} de la búsqueda`}</button>
          <button onClick={() => setSelected(new Set())} className="px-3 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold">{'Ninguno'}</button>
          <button onClick={() => window.print()} disabled={!toPrint.length}
            className="px-4 py-2 rounded-xl bg-asfalto text-white text-sm font-bold disabled:opacity-40">{`Imprimir (${toPrint.length})`}</button>
        </div>
        <div className="max-h-72 overflow-y-auto border rounded-xl bg-white divide-y">
          {matches.slice(0, 300).map((s) => (
            <label key={s.id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <input type="checkbox" checked={selected.has(s.id)} onChange={() => toggle(s.id)} />
              {s.intersection}
            </label>
          ))}
        </div>
        {toPrint.length > 0 && <p className="text-xs text-slate-500">{'Vista previa (así se imprime, 6 carteles por hoja A4):'}</p>}
      </div>

      {/* Carteles: 2 columnas x 3 filas por hoja A4 */}
      <div className="max-w-4xl mx-auto px-4 pb-8 print:p-0 grid grid-cols-2 gap-4 print:gap-0">
        {toPrint.map((s) => (
          <div key={s.id} className="bg-white border-2 border-asfalto rounded-2xl print:rounded-none p-4 flex flex-col items-center text-center gap-2 break-inside-avoid print:h-[99mm]">
            <div className="flex items-center gap-2">
              <LogoMark size={34} />
              <p className="text-lg font-bold leading-tight text-asfalto">{'¿Este semáforo no anda?'}</p>
            </div>
            <p className="text-sm font-bold text-slate-700">{'Escaneá y avisá en 1 minuto'}</p>
            <div className="w-40 h-40" dangerouslySetInnerHTML={{ __html: svgs[s.id] ?? '' }} />
            <p className="text-sm font-bold text-asfalto">{s.intersection}</p>
            <p className="text-[11px] text-slate-600">{`${BRAND.name} · ${BRAND.tagline}`}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
