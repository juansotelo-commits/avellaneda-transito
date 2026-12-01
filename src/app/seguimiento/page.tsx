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
    <main className="min-h-dvh bg-slate-50">
      <div className="max-w-lg mx-auto p-5 space-y-5">
        <Link href="/" className="text-sm font-bold text-blue-700">{'\u2190 Volver al mapa'}</Link>
        <h1 className="text-2xl font-black text-slate-900">{'Seguimiento de reportes'}</h1>
        <form onSubmit={(e) => { e.preventDefault(); void lookup(code); }} className="flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={'N\u00famero (ej: K7P3QX)'} maxLength={8}
            className="flex-1 border rounded-xl p-3 text-base font-black tracking-widest uppercase" autoCapitalize="characters" />
          <button className="px-4 rounded-xl bg-slate-900 text-white font-black text-sm" disabled={loading}>{loading ? '\u2026' : 'Ver'}</button>
        </form>
        {error && <p className="text-sm font-bold text-red-600">{error}</p>}

        {result && (
          <div className="bg-white rounded-2xl border p-4 space-y-3">
            <div>
              <p className="text-[11px] font-black uppercase text-slate-500">{`Reporte N.\u00ba ${result.code}`}</p>
              <h2 className="font-black text-lg text-slate-900">{INCIDENT_LABELS[result.type] ?? 'Reporte'}</h2>
              {result.addressLabel && <p className="text-sm text-slate-600">{result.addressLabel}</p>}
              <p className="text-xs text-slate-500">{`Enviado: ${fmt(result.reportedAt)}`}</p>
            </div>
            {result.workStatus === 'DESCARTADO' ? (
              <p className="text-sm font-bold text-slate-700">{result.title}</p>
            ) : (
              <ol className="grid grid-cols-4 gap-1">
                {STEPS.map((s, i) => (
                  <li key={s} className="space-y-1">
                    <div className={`h-2 rounded-full ${i <= stepIndex ? (stepIndex === 3 ? 'bg-emerald-500' : 'bg-blue-600') : 'bg-slate-200'}`} />
                    <p className={`text-[11px] font-bold ${i <= stepIndex ? 'text-slate-900' : 'text-slate-400'}`}>{STEP_LABEL[s]}</p>
                  </li>
                ))}
              </ol>
            )}
            <p className="text-sm text-slate-700">{result.detail}</p>
            {result.area && <p className="text-xs text-slate-600">{`\u00c1rea: ${result.area}`}</p>}
            <p className="text-xs text-slate-500">{`\u00daltima novedad: ${fmt(result.resolvedAt ?? result.updatedAt)}`}</p>
          </div>
        )}

        {mine.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-black text-slate-900">{'Tus reportes desde este tel\u00e9fono'}</h2>
            {mine.map((r) => (
              <button key={r.code} onClick={() => void lookup(r.code)}
                className={`w-full text-left p-3 rounded-xl border bg-white flex items-center justify-between ${result?.code === r.code ? 'border-blue-600' : ''}`}>
                <span className="text-sm font-bold text-slate-900">{INCIDENT_LABELS[r.type as IncidentType] ?? 'Reporte'}</span>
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
