'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { INCIDENT_LABELS, type IncidentType } from '@/types/traffic';
import { loadMyReports, type MyReport } from '@/lib/my-reports';
import { BRAND } from '@/lib/brand';

interface Tracking {
  code: string; type: IncidentType; addressLabel: string | null; reportedAt: string; updatedAt: string;
  resolvedAt: string | null; workStatus: string; title: string; detail: string; area: string | null;
}

const STEPS = ['NUEVO', 'ASIGNADO', 'EN_REPARACION', 'RESUELTO'];
const STEP_LABEL: Record<string, string> = { NUEVO: 'Recibido', ASIGNADO: 'Asignado', EN_REPARACION: 'En reparación', RESUELTO: 'Resuelto' };
const fmt = (iso: string) => new Date(iso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short' });

// Seguimiento de reportes: por número (?c=XXXXXX) y la lista de los enviados desde este teléfono.
export default function SeguimientoPage() {
  const [code, setCode] = useState('');
  const [mine, setMine] = useState<MyReport[]>([]);
  const [result, setResult] = useState<Tracking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookup = async (raw: string) => {
    const c = raw.trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
    setCode(c); setError(null); setResult(null);
    if (c.length !== 6) { setError('El número tiene 6 letras y números.'); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/seguimiento?c=${c}`);
      const data = await res.json();
      if (!res.ok) setError(data.error || 'No se pudo consultar.'); else setResult(data);
    } catch { setError('No se pudo consultar. Revisá tu conexión.'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('c');
    queueMicrotask(() => {
      setMine(loadMyReports());
      if (initial) void lookup(initial);
    });
  }, []);

  const stepIndex = result ? STEPS.indexOf(result.workStatus) : -1;

  return (
    <main className="min-h-dvh bg-white">
      <div className="max-w-lg mx-auto p-5 space-y-5">
        <Link href="/" className="text-[15px] font-semibold text-asfalto underline underline-offset-4">{'\u2190 Volver al mapa'}</Link>
        <h1 className="font-sign font-bold text-[34px] leading-tight text-asfalto">{'Mis reportes'}</h1>
        <p className="text-[15px] text-asfalto-suave">{'Escribí el número que te dimos al reportar, o elegí uno de los que mandaste desde este teléfono.'}</p>
        <form onSubmit={(e) => { e.preventDefault(); void lookup(code); }} className="flex gap-2">
          <input aria-label="Número de seguimiento" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={'N\u00famero (ej: K7P3QX)'} maxLength={8}
            className="flex-1 border border-vereda rounded-xl p-3 font-sign font-bold text-2xl tracking-[0.15em] uppercase text-asfalto" autoCapitalize="characters" />
          <button className="px-5 rounded-xl bg-asfalto text-white font-bold text-[15px]" disabled={loading}>{loading ? '\u2026' : 'Ver'}</button>
        </form>
        {error && <p role="alert" className="text-[15px] font-semibold text-[#b91c1c]">{error}</p>}

        {result && (
          <div className="rounded-2xl border border-vereda overflow-hidden">
            <div className="placa px-4 py-3">
              <p className="text-[13px] text-white/70">{`N.\u00ba ${result.code}, enviado el ${fmt(result.reportedAt)}`}</p>
              <h2 className="font-sign font-bold text-[24px] leading-tight">{INCIDENT_LABELS[result.type] ?? 'Reporte'}</h2>
              {result.addressLabel && <p className="text-[14px] text-white/85">{result.addressLabel}</p>}
            </div>
            <div className="p-4 space-y-3">
            {result.workStatus === 'DESCARTADO' ? (
              <p className="font-sign font-bold text-xl text-asfalto">{result.title}</p>
            ) : (
              <ol className="grid grid-cols-4 gap-1">
                {STEPS.map((s, i) => (
                  <li key={s} className="space-y-1">
                    <div className={`h-2 rounded-full ${i <= stepIndex ? (stepIndex === 3 ? 'bg-[#16a34a]' : 'bg-vial') : 'bg-vereda'}`} />
                    <p className={`text-[12px] font-bold ${i <= stepIndex ? 'text-asfalto' : 'text-slate-500'}`}>{STEP_LABEL[s]}</p>
                  </li>
                ))}
              </ol>
            )}
            <p className="text-[15px] text-asfalto">{result.detail}</p>
            {result.area && <p className="text-xs text-slate-600">{`\u00c1rea: ${result.area}`}</p>}
            <p className="text-[13px] text-slate-500">{`\u00daltima novedad: ${fmt(result.resolvedAt ?? result.updatedAt)}`}</p>
            </div>
          </div>
        )}

        {mine.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-sign font-bold text-xl text-asfalto">{'Enviados desde este tel\u00e9fono'}</h2>
            {mine.map((r) => (
              <button key={r.code} onClick={() => void lookup(r.code)}
                className={`w-full text-left p-3 rounded-xl border bg-white flex items-center justify-between ${result?.code === r.code ? 'border-asfalto' : 'border-vereda'}`}>
                <span className="text-[15px] font-bold text-asfalto">{INCIDENT_LABELS[r.type as IncidentType] ?? 'Reporte'}</span>
                <span className="text-xs text-slate-500">{`${r.code} \u00b7 ${fmt(r.at)}`}</span>
              </button>
            ))}
          </div>
        )}
        <p className="text-xs text-slate-500">{`${BRAND.name} \u00b7 ${BRAND.tagline}`}</p>
      </div>
    </main>
  );
}
