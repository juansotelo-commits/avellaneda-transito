'use client';

import { useCallback, useEffect, useState } from 'react';
import { INCIDENT_LABELS, type IncidentType } from '@/types/traffic';
import { AREAS, WORK_STATUSES, WORK_STATUS_LABEL, type WorkStatus } from '@/lib/work-status';

// Bandeja de reclamos del Municipio: cada reporte de vecino pasa por
// Nuevo → Asignado → En reparación → Resuelto (o Descartado), con área y notas internas.

interface InboxItem {
  id: string; type: IncidentType; description: string | null; addressLabel: string | null; photoUrl: string | null;
  lat: number; lng: number; status: string; workStatus: WorkStatus; assignedArea: string | null;
  trackingCode: string | null; reportedAt: string; resolvedAt: string | null; confirmations: number; resolutions: number;
  notes: { id: string; text: string; author: string; createdAt: string }[];
}

const VIEWS = [
  { key: 'abiertos', label: 'Abiertos' },
  { key: 'cerrados', label: 'Cerrados' },
  { key: 'todos', label: 'Todos' },
] as const;

const BADGE: Record<WorkStatus, string> = {
  NUEVO: 'bg-red-100 text-red-800', ASIGNADO: 'bg-amber-100 text-amber-800', EN_REPARACION: 'bg-blue-100 text-blue-800',
  RESUELTO: 'bg-emerald-100 text-emerald-800', DESCARTADO: 'bg-slate-200 text-slate-700',
};

const fmt = (iso: string) => new Date(iso).toLocaleString('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit',
});

function ago(iso: string) {
  const h = (Date.now() - new Date(iso).getTime()) / 3600000;
  if (h < 1) return 'hace menos de 1 h';
  if (h < 48) return `hace ${Math.round(h)} h`;
  return `hace ${Math.round(h / 24)} días`;
}

export default function Inbox({ onChanged, myArea = null, canDelete = true }: { onChanged?: () => void; myArea?: string | null; canDelete?: boolean }) {
  // Un empleado de área solo puede asignar a su área (o dejar sin asignar).
  const areaOptions: readonly string[] = myArea ? [myArea] : AREAS;
  const [view, setView] = useState<(typeof VIEWS)[number]['key']>('abiertos');
  const [area, setArea] = useState('');
  const [items, setItems] = useState<InboxItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/inbox?view=${view}`, { cache: 'no-store' });
    if (res.ok) { const d = await res.json(); setItems(d.items); setCounts(d.counts ?? {}); }
    setLoading(false);
  }, [view]);

  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusy(true);
    const res = await fetch('/api/admin/inbox', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...body }) });
    setBusy(false);
    if (!res.ok) { const e = await res.json().catch(() => ({})); window.alert(e.error || 'No se pudo guardar.'); return false; }
    await load(); onChanged?.();
    return true;
  };

  const confirmOnMap = async (id: string) => {
    await fetch(`/api/admin/reports/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'VERIFICADO' }) });
    await load(); onChanged?.();
  };
  const remove = async (id: string) => {
    if (!window.confirm('¿Eliminar este reporte por falso? No se puede deshacer.')) return;
    await fetch(`/api/admin/reports/${id}`, { method: 'DELETE' });
    await load(); onChanged?.();
  };

  const shown = items.filter((i) => !area || (area === '__none' ? !i.assignedArea : i.assignedArea === area));
  const openCount = (counts.NUEVO ?? 0) + (counts.ASIGNADO ?? 0) + (counts.EN_REPARACION ?? 0);

  return (
    <section className="bg-white p-4 rounded-2xl border border-vereda space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{`Bandeja de reclamos (${openCount} abiertos)`}</h2>
        <div className="flex gap-1 text-[11px] font-bold">
          {(['NUEVO', 'ASIGNADO', 'EN_REPARACION'] as WorkStatus[]).map((s) => (
            <span key={s} className={`px-2 py-0.5 rounded ${BADGE[s]}`}>{`${WORK_STATUS_LABEL[s]}: ${counts[s] ?? 0}`}</span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button key={v.key} onClick={() => { setView(v.key); setLoading(true); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${view === v.key ? 'bg-asfalto text-white border-asfalto' : 'bg-white text-slate-700'}`}>
            {v.label}
          </button>
        ))}
        {!myArea && <select value={area} onChange={(e) => setArea(e.target.value)} className="border rounded-lg px-2 py-1.5 text-xs font-bold">
          <option value="">Todas las áreas</option>
          <option value="__none">Sin asignar</option>
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>}
      </div>

      {loading && <p className="text-xs text-slate-500">Cargando…</p>}
      {!loading && shown.length === 0 && <p className="text-xs text-slate-500">No hay reclamos en esta vista.</p>}

      <div className="space-y-2">
        {shown.map((r) => {
          const expanded = openId === r.id;
          return (
            <div key={r.id} className="border rounded-xl">
              <button onClick={() => { setOpenId(expanded ? null : r.id); setNoteText(''); }}
                className="w-full text-left p-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-asfalto">
                    {INCIDENT_LABELS[r.type] ?? 'Reporte'}
                    <span className={`ml-2 text-[11px] px-2 py-0.5 rounded ${BADGE[r.workStatus]}`}>{WORK_STATUS_LABEL[r.workStatus]}</span>
                  </p>
                  <p className="text-xs text-slate-600 truncate">{r.addressLabel || r.description || `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}`}</p>
                  <p className="text-[11px] text-slate-500">
                    {[ago(r.reportedAt), r.assignedArea ?? 'Sin asignar', r.trackingCode ? `N.º ${r.trackingCode}` : null,
                      r.confirmations > 1 ? `${r.confirmations} vecinos lo confirmaron` : null].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="text-slate-400 text-xs">{expanded ? '▲' : '▼'}</span>
              </button>
              {expanded && (
                <div className="px-3 pb-3 space-y-3 border-t pt-3">
                  {r.description && <p className="text-sm text-slate-700">{r.description}</p>}
                  {r.photoUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={r.photoUrl} alt="Foto del reporte" className="w-full max-h-48 object-cover rounded-lg border" />
                  )}
                  <p className="text-xs text-slate-500">
                    {`Recibido ${fmt(r.reportedAt)}`}{r.resolvedAt ? ` · Cerrado ${fmt(r.resolvedAt)}` : ''}{' · '}
                    <a className="underline" target="_blank" rel="noopener" href={`https://www.google.com/maps?q=${r.lat},${r.lng}`}>Ver en el mapa</a>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="text-[11px] font-bold text-slate-500">
                      Estado
                      <select disabled={busy} value={r.workStatus} onChange={(e) => void patch(r.id, { workStatus: e.target.value })}
                        className="mt-1 w-full border rounded-lg p-2 text-sm font-bold text-asfalto">
                        {WORK_STATUSES.map((s) => <option key={s} value={s}>{WORK_STATUS_LABEL[s]}</option>)}
                      </select>
                    </label>
                    <label className="text-[11px] font-bold text-slate-500">
                      Área responsable
                      <select disabled={busy} value={r.assignedArea ?? ''} onChange={(e) => void patch(r.id, { assignedArea: e.target.value || null })}
                        className="mt-1 w-full border rounded-lg p-2 text-sm font-bold text-asfalto">
                        <option value="">Sin asignar</option>
                        {areaOptions.map((a) => <option key={a} value={a}>{a}</option>)}
                      </select>
                    </label>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-slate-500">Notas internas (no las ven los vecinos)</p>
                    {r.notes.map((n) => (
                      <div key={n.id} className="text-xs bg-slate-50 rounded-lg p-2">
                        <p className="text-slate-800 whitespace-pre-wrap">{n.text}</p>
                        <p className="text-[10px] text-slate-500">{`${n.author} · ${fmt(n.createdAt)}`}</p>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input value={noteText} onChange={(e) => setNoteText(e.target.value)} maxLength={500}
                        placeholder="Ej: Cuadrilla enviada, falta repuesto…" className="flex-1 border rounded-lg p-2 text-sm" />
                      <button disabled={busy || !noteText.trim()} onClick={async () => { if (await patch(r.id, { note: noteText })) setNoteText(''); }}
                        className="px-3 rounded-lg bg-asfalto text-white text-xs font-bold disabled:opacity-40">Agregar</button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.status === 'ACTIVO' && (
                      <button onClick={() => void confirmOnMap(r.id)} className="px-3 py-1.5 rounded-lg bg-asfalto text-white text-xs font-bold">Confirmar en el mapa</button>
                    )}
                    {canDelete && (
                      <button onClick={() => void remove(r.id)} className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold">Eliminar falso</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
