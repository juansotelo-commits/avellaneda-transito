'use client';

import { useCallback, useEffect, useState } from 'react';
import { INCIDENT_LABELS, type IncidentType } from '@/types/traffic';

// Tablero del Municipio: cuántos reportes llegan, cuánto se tarda en resolverlos y dónde fallan más los semáforos.

interface Stats {
  days: number;
  totals: { reports: number; open: number; resolved: number; discarded: number; medianResolutionHours: number | null; signalsTotal: number; signalsBroken: number };
  perWeek: { week: string; n: number }[];
  byType: { type: string; n: number }[];
  byArea: { area: string; resolved: number; medianHours: number | null; open: number }[];
  topSignals: { id: string; reports: number; intersection: string; status: string | null }[];
}

const PERIODS = [7, 30, 90, 365];
const BAR = '#262B30';

function duration(h: number | null) {
  if (h === null) return '—';
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 48) return `${h.toFixed(h < 10 ? 1 : 0).replace('.', ',')} h`;
  return `${(h / 24).toFixed(1).replace('.', ',')} días`;
}

function Bars({ rows }: { rows: { label: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-2 text-xs">
          <span className="truncate text-slate-700">{r.label}</span>
          <span className="h-3 rounded-sm bg-slate-100 overflow-hidden">
            <span className="block h-full rounded-sm" style={{ width: `${(r.n / max) * 100}%`, backgroundColor: BAR }} />
          </span>
          <span className="text-right font-bold text-asfalto tabular-nums">{r.n}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/stats?days=${days}`, { cache: 'no-store' });
    if (res.ok) { setStats(await res.json()); setError(false); } else setError(true);
  }, [days]);
  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  const t = stats?.totals;
  const tiles = t ? [
    { label: 'Reportes de vecinos', value: String(t.reports) },
    { label: 'Abiertos', value: String(t.open) },
    { label: 'Resueltos', value: String(t.resolved) },
    { label: 'Tiempo típico de resolución', value: duration(t.medianResolutionHours), hint: 'mediana' },
    { label: 'Semáforos con falla hoy', value: `${t.signalsBroken} de ${t.signalsTotal}` },
  ] : [];
  const weekLabel = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric' });

  return (
    <section className="bg-white p-4 rounded-2xl border border-vereda space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">Tablero</h2>
        <div className="flex flex-wrap items-center gap-1">
          {PERIODS.map((d) => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${days === d ? 'bg-asfalto text-white border-asfalto' : 'bg-white text-slate-700'}`}>
              {d === 365 ? '1 año' : `${d} días`}
            </button>
          ))}
          <a href={`/api/admin/export?days=${days}`} className="ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white">
            {'⬇ Descargar Excel'}
          </a>
        </div>
      </div>
      {error && <p className="text-xs text-red-600 font-bold">No se pudieron cargar los números.</p>}
      {!stats && !error && <p className="text-xs text-slate-500">Cargando…</p>}
      {stats && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {tiles.map((x) => (
              <div key={x.label} className="rounded-xl border border-slate-200 p-3">
                <p className="text-[11px] font-bold text-slate-500 leading-tight">{x.label}</p>
                <p className="text-xl font-bold text-asfalto tabular-nums">{x.value}</p>
                {x.hint && <p className="text-[10px] text-slate-400">{x.hint}</p>}
              </div>
            ))}
          </div>
          {stats.totals.reports === 0 ? (
            <p className="text-sm text-slate-500">{'Todavía no hay reportes de vecinos en este período.'}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-500">Reportes por semana</h3>
                <Bars rows={stats.perWeek.map((w) => ({ label: `Semana del ${weekLabel(w.week)}`, n: w.n }))} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-500">Por tipo de problema</h3>
                <Bars rows={stats.byType.map((x) => ({ label: INCIDENT_LABELS[x.type as IncidentType] ?? x.type, n: x.n }))} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-500">{'Por área'}</h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-slate-500"><th className="font-bold py-1">{'Área'}</th><th className="font-bold text-right">Abiertos</th><th className="font-bold text-right">Resueltos</th><th className="font-bold text-right">Tiempo típico</th></tr>
                  </thead>
                  <tbody>
                    {stats.byArea.map((a) => (
                      <tr key={a.area} className="border-t">
                        <td className="py-1.5 text-slate-800">{a.area}</td>
                        <td className="text-right tabular-nums font-bold">{a.open}</td>
                        <td className="text-right tabular-nums">{a.resolved}</td>
                        <td className="text-right tabular-nums">{duration(a.medianHours)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-500">{'Semáforos con más reportes'}</h3>
                {stats.topSignals.length === 0
                  ? <p className="text-xs text-slate-500">{'Ningún reporte de semáforo en este período.'}</p>
                  : <Bars rows={stats.topSignals.map((s) => ({ label: s.intersection, n: s.reports }))} />}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
