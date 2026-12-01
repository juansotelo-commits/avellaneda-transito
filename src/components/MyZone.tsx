'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { IncidentDTO, LiveIncidentDTO, SignalDTO } from '@/types/traffic';
import { MAX_PLACES, NEAR_METERS, issuesNear, loadPlaces, savePlaces, type MyPlace } from '@/lib/my-places';

// "Mi zona": el vecino guarda hasta 3 lugares y, al abrir la app, ve si hay problemas cerca.
// Los lugares quedan solo en su teléfono.

interface Props {
  incidents: IncidentDTO[]; signals: SignalDTO[]; live: LiveIncidentDTO[];
  searchPlace: { lat: number; lng: number; label: string } | null;
  userLocation: { lat: number; lng: number } | null;
  onFocus: (coords: { lat: number; lng: number }) => void;
  /** El buscador de direcciones: va en la misma fila que el botón de Mi zona. */
  search: ReactNode;
}

const DISMISS_KEY = 'transitando_mi_zona_aviso_cerrado';
const QUICK_NAMES = ['Casa', 'Trabajo', 'Escuela'];

export default function MyZone({ incidents, signals, live, searchPlace, userLocation, onFocus, search }: Props) {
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

  const dismiss = () => { setDismissed(signature); try { sessionStorage.setItem(DISMISS_KEY, signature); } catch { /* sin storage */ } };

  return (
    <div className="pointer-events-auto space-y-2">
      <div className="flex gap-2 items-stretch">
        <div className="flex-1 min-w-0">{search}</div>
        <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`Mi zona${places.length ? `, ${places.length} lugares guardados` : ''}${withIssues.length ? ', hay novedades cerca' : ''}`}
          className={`relative w-12 shrink-0 rounded-2xl shadow-lg border flex items-center justify-center ${open ? 'bg-asfalto border-asfalto text-vial' : 'bg-white border-vereda text-asfalto'}`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill={places.length ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8L12 3Z" />
          </svg>
          {withIssues.length > 0 && <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#dc2626] ring-2 ring-white" />}
        </button>
      </div>

      {candidate && canAdd && (
        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-vereda rounded-2xl shadow-md px-3 py-2">
          <span className="text-[13px] font-semibold text-asfalto mr-1">{'Guardar en Mi zona como'}</span>
          {QUICK_NAMES.filter((n) => !places.some((p) => p.name === n)).map((n) => (
            <button key={n} onClick={() => add(n, candidate)} className="px-2.5 py-1 rounded-lg bg-vereda text-[13px] font-bold text-asfalto">{n}</button>
          ))}
          <button onClick={() => add(candidate.label.split(',')[0].slice(0, 30), candidate)} className="px-2.5 py-1 rounded-lg bg-vereda text-[13px] font-bold text-asfalto">{'Otro'}</button>
        </div>
      )}

      {showAlert && (
        <div role="status" className="bg-white rounded-2xl shadow-lg overflow-hidden border border-vial-oscuro/40">
          <div className="cinta-aviso h-2" aria-hidden="true" />
          <div className="p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-sign font-bold text-lg text-asfalto leading-tight">{'Hay novedades cerca de tus lugares'}</p>
              <button aria-label="Cerrar aviso" className="text-slate-500 font-bold -mt-0.5" onClick={dismiss}>{'\u2715'}</button>
            </div>
            <ul className="mt-1 space-y-1">
              {withIssues.map(({ place, issues }) => (
                <li key={place.id}>
                  <button onClick={() => onFocus(issues[0])} className="text-left text-[13px] text-asfalto-suave hover:underline">
                    <span className="font-bold text-asfalto">{`${place.name}: `}</span>
                    {issues.slice(0, 2).map((i) => i.label).join(', ')}{issues.length > 2 ? ` y ${issues.length - 2} m\u00e1s` : ''}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {open && (
        <div className="bg-white border border-vereda rounded-2xl shadow-lg p-3 space-y-2">
          <p className="font-sign font-bold text-lg text-asfalto leading-tight">{'Mi zona'}</p>
          {places.length === 0 && (
            <p className="text-[13px] text-asfalto-suave">{`Guard\u00e1 tu casa, tu trabajo o la escuela. Al abrir la app te avisamos si hay cortes o sem\u00e1foros con falla a menos de ${NEAR_METERS} m. Busc\u00e1 la direcci\u00f3n arriba y eleg\u00ed c\u00f3mo guardarla.`}</p>
          )}
          {byPlace.map(({ place, issues }) => (
            <div key={place.id} className="flex items-start justify-between gap-2 border-b border-vereda last:border-0 pb-2 last:pb-0">
              <button onClick={() => onFocus(place)} className="text-left min-w-0">
                <p className="font-bold text-[15px] text-asfalto">{place.name}</p>
                <p className={`text-[13px] ${issues.length ? 'text-[#b45309] font-semibold' : 'text-[#15803d]'}`}>
                  {issues.length ? issues.slice(0, 3).map((i) => i.label).join(', ') : 'Sin problemas cerca'}
                </p>
              </button>
              <button onClick={() => update(places.filter((p) => p.id !== place.id))} aria-label={`Quitar ${place.name}`}
                className="text-[13px] font-semibold text-slate-500 shrink-0">{'Quitar'}</button>
            </div>
          ))}
          {userLocation && canAdd && (
            <button onClick={() => add(places.some((p) => p.name === 'Casa') ? 'Mi lugar' : 'Casa', userLocation)}
              className="w-full py-2.5 rounded-xl bg-vereda text-[14px] font-bold text-asfalto">{'Guardar donde estoy ahora'}</button>
          )}
          <p className="text-[11px] text-slate-500">{'Tus lugares quedan solo en este tel\u00e9fono.'}</p>
        </div>
      )}
    </div>
  );
}
