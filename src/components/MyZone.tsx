'use client';

import { useEffect, useMemo, useState } from 'react';
import type { IncidentDTO, LiveIncidentDTO, SignalDTO } from '@/types/traffic';
import { MAX_PLACES, NEAR_METERS, issuesNear, loadPlaces, savePlaces, type MyPlace } from '@/lib/my-places';

// "Mi zona": el vecino guarda hasta 3 lugares y, al abrir la app, ve si hay problemas cerca.
// Los lugares quedan solo en su teléfono.

interface Props {
  incidents: IncidentDTO[]; signals: SignalDTO[]; live: LiveIncidentDTO[];
  searchPlace: { lat: number; lng: number; label: string } | null;
  userLocation: { lat: number; lng: number } | null;
  onFocus: (coords: { lat: number; lng: number }) => void;
}

const DISMISS_KEY = 'transitando_mi_zona_aviso_cerrado';
const QUICK_NAMES = ['Casa', 'Trabajo', 'Escuela'];

export default function MyZone({ incidents, signals, live, searchPlace, userLocation, onFocus }: Props) {
  const [places, setPlaces] = useState<MyPlace[]>([]);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setPlaces(loadPlaces());
      try { setDismissed(sessionStorage.getItem(DISMISS_KEY)); } catch { /* sin storage */ }
    });
  }, []);

  const update = (list: MyPlace[]) => { setPlaces(list); savePlaces(list); };
  const add = (name: string, at: { lat: number; lng: number }) => {
    if (places.length >= MAX_PLACES) return;
    update([...places, { id: crypto.randomUUID(), name, lat: at.lat, lng: at.lng }]);
    setOpen(true);
  };

  const byPlace = useMemo(
    () => places.map((p) => ({ place: p, issues: issuesNear(p, { incidents, signals, live }) })),
    [places, incidents, signals, live],
  );
  const withIssues = byPlace.filter((x) => x.issues.length);
  // Firma de lo avisado: si aparece algo nuevo, el aviso vuelve a mostrarse aunque se haya cerrado.
  const signature = withIssues.flatMap((x) => x.issues.map((i) => i.id)).sort().join(',');
  const showAlert = withIssues.length > 0 && !open && dismissed !== signature;

  const searchSaved = searchPlace && places.some((p) => Math.abs(p.lat - searchPlace.lat) < 1e-4 && Math.abs(p.lng - searchPlace.lng) < 1e-4);
  const candidate = searchPlace && !searchSaved ? searchPlace : null;
  const canAdd = places.length < MAX_PLACES;

  return (
    <div className="pointer-events-auto space-y-2">
      {showAlert && (
        <div role="status" className="bg-amber-50 border border-amber-300 rounded-2xl shadow-lg p-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="font-black text-amber-900">{'⚠️ Hay novedades en tu zona'}</p>
            <button aria-label="Cerrar aviso" className="text-amber-900 font-bold"
              onClick={() => { setDismissed(signature); try { sessionStorage.setItem(DISMISS_KEY, signature); } catch { /* sin storage */ } }}>{'✕'}</button>
          </div>
          <ul className="mt-1 space-y-0.5">
            {withIssues.map(({ place, issues }) => (
              <li key={place.id}>
                <button onClick={() => onFocus(issues[0])} className="text-left text-xs text-amber-900 underline-offset-2 hover:underline">
                  <span className="font-bold">{`Cerca de ${place.name}: `}</span>{issues.slice(0, 2).map((i) => i.label).join(' · ')}{issues.length > 2 ? ` y ${issues.length - 2} más` : ''}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open}
          className={`px-3 py-2 rounded-xl text-xs font-black shadow-md border ${open ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-800 border-slate-200'}`}>
          {`⭐ Mi zona${places.length ? ` (${places.length})` : ''}`}
        </button>
        {candidate && canAdd && (
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl shadow-md px-2 py-1">
            <span className="text-[11px] font-bold text-slate-600">{'Guardar como:'}</span>
            {QUICK_NAMES.filter((n) => !places.some((p) => p.name === n)).map((n) => (
              <button key={n} onClick={() => add(n, candidate)} className="px-2 py-1 rounded-lg bg-slate-100 text-xs font-black text-slate-800">{n}</button>
            ))}
            <button onClick={() => add(candidate.label.split(',')[0].slice(0, 30), candidate)} className="px-2 py-1 rounded-lg bg-slate-100 text-xs font-black text-slate-800">{'Otro'}</button>
          </div>
        )}
      </div>

      {open && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-3 space-y-2 text-sm">
          {places.length === 0 && (
            <p className="text-xs text-slate-600">{`Guardá tu casa, tu trabajo o la escuela, y al abrir la app te avisamos si hay cortes o semáforos con falla a menos de ${NEAR_METERS} m. Buscá la dirección arriba y tocá "Guardar como".`}</p>
          )}
          {byPlace.map(({ place, issues }) => (
            <div key={place.id} className="flex items-start justify-between gap-2 border-b last:border-0 pb-2 last:pb-0">
              <button onClick={() => onFocus(place)} className="text-left min-w-0">
                <p className="font-black text-slate-900">{place.name}</p>
                <p className={`text-xs ${issues.length ? 'text-amber-800 font-bold' : 'text-emerald-700'}`}>
                  {issues.length ? issues.slice(0, 3).map((i) => i.label).join(' · ') : '✓ Sin problemas cerca'}
                </p>
              </button>
              <button onClick={() => update(places.filter((p) => p.id !== place.id))} aria-label={`Quitar ${place.name}`}
                className="text-xs font-bold text-slate-400 shrink-0">{'Quitar'}</button>
            </div>
          ))}
          {userLocation && canAdd && (
            <button onClick={() => add(places.some((p) => p.name === 'Casa') ? 'Mi lugar' : 'Casa', userLocation)}
              className="w-full py-2 rounded-xl bg-slate-100 text-xs font-black text-slate-800">{'\u{1F4CD} Guardar donde estoy ahora'}</button>
          )}
          <p className="text-[10px] text-slate-400">{'Tus lugares quedan solo en este teléfono.'}</p>
        </div>
      )}
    </div>
  );
}
