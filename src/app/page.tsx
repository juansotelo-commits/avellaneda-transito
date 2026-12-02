'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDialog } from '@/hooks/useDialog';
import TrafficMap from '@/components/TrafficMap';
import type { ParkingDTO } from '@/lib/parking';
import ReportModal from '@/components/ReportModal';
import CabaRouteModal from '@/components/CabaRouteModal';
import AddressSearch, { type SearchPlace } from '@/components/AddressSearch';
import MapLegend from '@/components/MapLegend';
import InstallPrompt from '@/components/InstallPrompt';
import ShareButton from '@/components/ShareButton';
import SignalHistoryLine from '@/components/SignalHistoryLine';
import MyZone from '@/components/MyZone';
import AppHeader from '@/components/AppHeader';
import NewsList from '@/components/NewsList';
import { COVERAGE_LABEL } from '@/lib/coverage';
import { barrioAt, type BarrioStatus } from '@/lib/barrios';
import LayersMenu from '@/components/LayersMenu';
import { INCIDENT_LABELS, TRAFFIC_COLOR_MAP, type CorridorDTO, type IncidentDTO, type LiveTrafficResponse, type OverallStatus, type SignalDTO } from '@/types/traffic';
import { BRAND } from '@/lib/brand';



const AVELLANEDA_CENTER = { lat: -34.6627, lng: -58.3656 };

interface OverviewResponse {
  avellanedaAhora: { status: OverallStatus; label: string; emoji: string; activeCount: number; cutsCount: number; summary: string };
  corridors: CorridorDTO[]; cabaAccesses: CorridorDTO[]; signals: SignalDTO[]; incidents: IncidentDTO[];
  updatedAt?: string;
  barrios?: BarrioStatus[];
}

const SIGNAL_STATUS_COLOR: Record<string, string> = {
  FUNCIONANDO: '#16a34a', APAGADO: '#18181b', TILDADO: '#dc2626', IRREGULAR: '#f97316', SIN_INFORMACION: '#94a3b8',
};

const SIGNAL_STATUS_TEXT: Record<string, string> = {
  FUNCIONANDO: 'Funcionando', APAGADO: 'Apagado', TILDADO: 'Tildado', IRREGULAR: 'Funciona mal', SIN_INFORMACION: 'Sin reportes',
};

export default function HomePage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [showSignals, setShowSignals] = useState(true);
  const [showAccessDrawer, setShowAccessDrawer] = useState(false);
  const [showCabaModal, setShowCabaModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [pickLocationMode, setPickLocationMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [focusCoords, setFocusCoords] = useState<{ lat: number; lng: number } | null>(null);
  // Link compartido (?s=semáforo o ?r=reporte): se abre su ficha una sola vez, cuando llegan los datos.
  const deepLinkDone = useRef(false);
  const [selectedSignal, setSelectedSignal] = useState<SignalDTO | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<IncidentDTO | null>(null);
  const [presetSignalForReport, setPresetSignalForReport] = useState<{ id: string; intersection: string } | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [searchPlace, setSearchPlace] = useState<SearchPlace | null>(null);
  const [live, setLive] = useState<LiveTrafficResponse | null>(null);
  const [showLive, setShowLive] = useState(true);
  const [showNews, setShowNews] = useState(false);
  // Si el mapa se mueve fuera de la zona cubierta, se avisa que ahí todavía no hay datos.
  const [outsideCoverage, setOutsideCoverage] = useState(false);
  const [parking, setParking] = useState<ParkingDTO[]>([]);
  const [showParking, setShowParking] = useState(true);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const startTracking = useCallback(() => {
    if (!('geolocation' in navigator) || watchIdRef.current !== null) return;
    let centered = false;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setLocationError(null);
        if (!centered) { centered = true; setFocusCoords(coords); }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
          setUserLocation(null);
          setLocationError('No pudimos acceder a tu ubicación. Podés habilitarla desde la configuración del navegador.');
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
  }, []);

  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    let cancelled = false;
    const decide = async () => {
      let state: PermissionState | 'unknown' = 'unknown';
      try { state = (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { /* Safari antiguo */ }
      if (cancelled) return;
      if (state === 'granted') startTracking();
      else if (state !== 'denied') {
        let dismissed = false;
        try { dismissed = sessionStorage.getItem('avellaneda_location_dismissed') === '1'; } catch { /* sin storage */ }
        if (!dismissed) setShowLocationPrompt(true);
      }
    };
    decide();
    return () => {
      cancelled = true;
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    };
  }, [startTracking]);

  const acceptLocation = () => { setShowLocationPrompt(false); startTracking(); };
  const dismissLocation = () => {
    setShowLocationPrompt(false);
    try { sessionStorage.setItem('avellaneda_location_dismissed', '1'); } catch { /* sin storage */ }
  };

  // fresh: después de reportar o votar, se piden datos al momento (sin la copia de 15 s de la CDN).
  const loadOverview = useCallback(async (fresh = false) => {
    try {
      const res = await fetch(fresh ? `/api/overview?fresh=${Date.now()}` : '/api/overview', { cache: 'no-store' });
      if (res.ok) setData(await res.json());
    } catch { /* sin conexión y sin copia guardada: se reintenta en el próximo ciclo */ }
  }, []);

  // Sin conexión: la app sigue mostrando la última copia de los datos, con un aviso de cuándo es.
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const goOffline = () => setOffline(true);
    // Al volver la señal, se piden los datos al momento.
    const goOnline = () => { setOffline(false); void loadOverview(true); };
    queueMicrotask(() => setOffline(!navigator.onLine));
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline); };
  }, [loadOverview]);

  useEffect(() => {
    queueMicrotask(() => { void loadOverview(); });
    const timer = setInterval(() => { void loadOverview(); }, 30000);
    return () => clearInterval(timer);
  }, [loadOverview]);

  // Tránsito en vivo (TomTom): se actualiza cada 3 minutos.
  useEffect(() => {
    let stopped = false;
    const loadLive = async () => {
      try {
        const res = await fetch('/api/live-traffic');
        if (res.ok && !stopped) setLive(await res.json());
      } catch { /* sin conexión: se reintenta en el próximo ciclo */ }
    };
    loadLive();
    const timer = setInterval(loadLive, 180000);
    return () => { stopped = true; clearInterval(timer); };
  }, []);

  // Tramos con prohibido estacionar: cambian poco, se actualizan cada 10 minutos.
  useEffect(() => {
    let stopped = false;
    const loadParking = async () => {
      try {
        const res = await fetch('/api/parking');
        if (res.ok && !stopped) setParking((await res.json()).parking ?? []);
      } catch { /* sin conexión: se reintenta en el próximo ciclo */ }
    };
    loadParking();
    const timer = setInterval(loadParking, 600000);
    return () => { stopped = true; clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!data || deepLinkDone.current) return;
    deepLinkDone.current = true;
    const params = new URLSearchParams(window.location.search);
    const signalId = params.get('s'), reportId = params.get('r');
    const sig = signalId ? data.signals.find((x) => x.id === signalId) : undefined;
    const inc = reportId ? data.incidents.find((x) => x.id === reportId) : undefined;
    // Se aplaza al próximo ciclo para no actualizar el estado dentro del efecto.
    queueMicrotask(() => {
      if (sig) { setSelectedSignal(sig); setFocusCoords({ lat: sig.lat, lng: sig.lng }); }
      else if (inc) { setSelectedIncident(inc); setFocusCoords({ lat: inc.lat, lng: inc.lng }); }
      if (signalId || reportId) window.history.replaceState(null, '', '/');
    });
  }, [data]);

  const liveIncidents = live?.enabled ? live.incidents : [];
  // Configurado pero sin respuesta de TomTom (por ejemplo, una clave vencida o mal cargada).
  const liveDown = !!live?.enabled && (!!live.error || !live.updatedAt);
  const [showLegend, setShowLegend] = useState(false);

  const openReportWithGPS = (signal?: SignalDTO) => {
    setPresetSignalForReport(signal ? { id: signal.id, intersection: signal.intersection } : null);
    if (signal) { setPickedCoords({ lat: signal.lat, lng: signal.lng }); setShowReportModal(true); return; }
    if (userLocation) { setPickedCoords(userLocation); setShowReportModal(true); return; }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => { setPickedCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setShowReportModal(true); },
        () => { setPickedCoords({ lat: AVELLANEDA_CENTER.lat, lng: AVELLANEDA_CENTER.lng }); setShowReportModal(true); },
        { enableHighAccuracy: true, timeout: 4000 }
      );
    } else {
      setPickedCoords({ lat: AVELLANEDA_CENTER.lat, lng: AVELLANEDA_CENTER.lng }); setShowReportModal(true);
    }
  };

  const voteIncident = async (id: string, voteType: 'CONFIRM' | 'RESOLVED') => {
    const voterKey = localStorage.getItem('avellaneda_device_id') || (() => {
      const uid = crypto.randomUUID(); localStorage.setItem('avellaneda_device_id', uid); return uid;
    })();
    const res = await fetch(`/api/reports/${id}/vote`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voteType, voterKey }),
    });
    if (res.ok) { setSelectedIncident(null); void loadOverview(true); }
    else { const err = await res.json(); alert(err.error || 'No se pudo registrar tu validaci\u00f3n'); }
  };

  // Accesibilidad: el aviso de ubicación es una ventana (foco adentro, Escape cierra); las fichas
  // reciben el foco al abrirse para que el lector de pantalla las anuncie, y Escape las cierra.
  const locationRef = useRef<HTMLDivElement>(null);
  const signalCardRef = useRef<HTMLElement>(null);
  const incidentCardRef = useRef<HTMLElement>(null);
  useDialog(locationRef, { open: showLocationPrompt, onClose: dismissLocation });
  useDialog(signalCardRef, { open: !!selectedSignal, onClose: () => setSelectedSignal(null), trap: false, focusKey: selectedSignal?.id });
  useDialog(incidentCardRef, { open: !!selectedIncident, onClose: () => setSelectedIncident(null), trap: false, focusKey: selectedIncident?.id });

  return (
    <main className="relative w-screen h-dvh overflow-hidden bg-slate-100 select-none">
      <TrafficMap
        corridors={data?.corridors ?? []} signals={data?.signals ?? []} incidents={data?.incidents ?? []}
        showSignals={showSignals} pickLocationMode={pickLocationMode} pickedCoords={pickedCoords}
        onSelectSignal={(s) => { setSelectedIncident(null); setSelectedSignal(s); }}
        onSelectIncident={(i) => { setSelectedSignal(null); setSelectedIncident(i); }}
        onPickLocation={(coords) => setPickedCoords(coords)} focusCoords={focusCoords}
        userLocation={userLocation} searchPlace={searchPlace}
        liveIncidents={liveIncidents} showLive={showLive}
        parking={parking} showParking={showParking}
        onCoverageChange={(inside) => setOutsideCoverage(!inside)}
      />
      {outsideCoverage && !selectedSignal && !selectedIncident && (
        <p role="status" className="absolute bottom-[9.25rem] left-1/2 -translate-x-1/2 z-20 w-max max-w-[calc(100vw-7.5rem)] rounded-xl bg-asfalto text-white px-3.5 py-2 text-[13px] shadow-lg text-center">
          <span className="font-bold text-vial">{`Por ahora la app cubre ${COVERAGE_LABEL}. `}</span>
          {'Acá no hay datos de semáforos ni reportes.'}
        </p>
      )}
      {!selectedSignal && !selectedIncident && (
        <MapLegend open={showLegend} onToggle={() => setShowLegend((v) => !v)} showLive={!!live?.enabled} showParking={showParking && parking.length > 0} />
      )}
      {userLocation && !selectedSignal && !selectedIncident && (
        <button onClick={() => setFocusCoords({ ...userLocation })} aria-label={'Centrar el mapa en mi ubicación'}
          className="absolute bottom-[9.25rem] right-3 z-20 w-11 h-11 rounded-xl bg-white shadow-lg border border-vereda flex items-center justify-center text-asfalto">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
        </button>
      )}
      {showLocationPrompt && (
        <div className="absolute inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-3">
          <div ref={locationRef} role="dialog" aria-modal="true" aria-labelledby="location-prompt-title"
            className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-5 space-y-3">
            <p className="text-3xl" aria-hidden="true">{'\u{1F4CD}'}</p>
            <h2 id="location-prompt-title" tabIndex={-1} className="outline-none font-sign font-bold text-2xl text-asfalto leading-tight">{'¿Querés compartir tu ubicación?'}</h2>
            <p className="text-sm text-slate-600 leading-snug">
              {'Te mostramos en el mapa dónde estás y el punto se va moviendo con vos. Tu ubicación no se guarda ni se envía a nadie.'}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button onClick={dismissLocation} className="py-3 rounded-xl bg-vereda text-asfalto font-bold text-[15px]">Ahora no</button>
              <button onClick={acceptLocation} className="py-3 rounded-xl bg-asfalto text-white font-bold text-[15px]">Compartir</button>
            </div>
          </div>
        </div>
      )}
      {locationError && (
        <div className="absolute bottom-24 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-96 z-40 bg-amber-50 border border-amber-300 text-amber-900 rounded-2xl shadow-lg p-3 flex items-start gap-2">
          <p className="text-xs font-semibold flex-1">{locationError}</p>
          <button onClick={() => setLocationError(null)} className="font-bold text-amber-700">{'✕'}</button>
        </div>
      )}
      <header className="absolute top-3 left-3 right-14 z-20 flex flex-col gap-2 max-w-md pointer-events-none">
        <AppHeader status={data?.avellanedaAhora ?? null} liveUpdatedAt={live?.enabled ? live.updatedAt : null} liveDown={liveDown}
          barrios={data?.barrios ?? []} userBarrio={userLocation ? barrioAt(userLocation.lng, userLocation.lat)?.name ?? null : null}
          onFocusBarrio={(b) => setFocusCoords({ lat: b.lat, lng: b.lng })} onOpenNews={() => setShowNews(true)} />
        {offline && (
          <p role="status" className="pointer-events-auto bg-asfalto text-white rounded-xl px-3 py-2 text-[13px] shadow-lg">
            <span className="font-bold text-vial">{'Sin conexión. '}</span>
            {data?.updatedAt
              ? `Estás viendo los datos de las ${new Date(data.updatedAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' })}.`
              : 'Cuando vuelva la señal, se actualiza solo.'}
          </p>
        )}
        <MyZone incidents={data?.incidents ?? []} signals={data?.signals ?? []} live={liveIncidents}
          searchPlace={searchPlace} userLocation={userLocation} onFocus={(c) => setFocusCoords({ lat: c.lat, lng: c.lng })}
          search={<AddressSearch onSelect={(place) => { setShowAccessDrawer(false); setSearchPlace(place); }} onClear={() => setSearchPlace(null)} />} />
      </header>
      {!selectedSignal && !selectedIncident && (
        <div className="absolute bottom-24 right-3 z-20">
          <LayersMenu accessesCount={data?.cabaAccesses.length ?? 0} onOpenAccesses={() => setShowAccessDrawer(true)} layers={[
            { key: 'signals', label: 'Semáforos', detail: 'Estado de cada esquina con semáforo', on: showSignals, toggle: () => setShowSignals((v) => !v), available: true },
            { key: 'live', label: 'Tránsito en vivo', detail: 'Demoras, cortes y accidentes (TomTom)', on: showLive, toggle: () => setShowLive((v) => !v), available: !!live?.enabled },
            { key: 'parking', label: 'Prohibido estacionar', detail: 'Tramos marcados en la calle', on: showParking, toggle: () => setShowParking((v) => !v), available: parking.length > 0 },
          ]} />
        </div>
      )}
      {pickLocationMode && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 bg-asfalto text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-3 w-max max-w-[calc(100vw-1.5rem)]">
          <span className="text-[13px] font-semibold">{'Toc\u00e1 el mapa para mover el pin'}</span>
          <button onClick={() => { setPickLocationMode(false); setShowReportModal(true); }} className="bg-vial text-asfalto px-3 py-1.5 rounded-xl text-[13px] font-bold">Confirmar punto</button>
        </div>
      )}
      {showAccessDrawer && data && (
        <aside className="ficha absolute bottom-24 left-3 right-3 sm:left-auto sm:right-4 sm:w-96 max-h-[55vh] overflow-y-auto z-30 bg-white rounded-2xl shadow-2xl border border-vereda p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-sign font-bold text-2xl text-asfalto leading-tight">Accesos a CABA</h3>
            <button onClick={() => setShowAccessDrawer(false)} className="text-slate-500 font-bold">{'\u2715'}</button>
          </div>
          {data.cabaAccesses.map((acc) => {
            const meta = TRAFFIC_COLOR_MAP[acc.status];
            return (
              <button key={acc.id} onClick={() => { setFocusCoords({ lat: acc.centerLat, lng: acc.centerLng }); setShowAccessDrawer(false); }}
                className="w-full text-left p-3 rounded-xl border border-vereda hover:bg-vereda/40 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{acc.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {acc.lastReportAt ? `\u00daltimo reporte: ${new Date(acc.lastReportAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' })}` : 'Sin reportes recientes'}
                  </p>
                </div>
                <span className="text-[13px] font-bold px-2.5 py-1 rounded-full bg-vereda text-asfalto shrink-0 flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.hex }} />{meta.label}</span>
              </button>
            );
          })}
        </aside>
      )}
      {selectedSignal && (
        <section ref={signalCardRef} aria-label="Semáforo" className="ficha absolute bottom-24 left-3 right-3 sm:left-auto sm:right-4 sm:w-96 z-30 bg-white rounded-2xl shadow-2xl border border-vereda p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] text-slate-500">{'Sem\u00e1foro'}</p>
              <h3 tabIndex={-1} className="outline-none font-sign font-bold text-2xl text-asfalto leading-tight">{selectedSignal.intersection}</h3>
            </div>
            <button onClick={() => setSelectedSignal(null)} aria-label="Cerrar" className="w-9 h-9 -mr-1 -mt-1 rounded-lg text-slate-500 hover:bg-vereda shrink-0">{'\u2715'}</button>
          </div>
          <p className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-vereda/70 text-[15px] font-bold text-asfalto">
            <span aria-hidden="true" className="w-3 h-3 rounded-full" style={{ backgroundColor: SIGNAL_STATUS_COLOR[selectedSignal.status] ?? '#94a3b8' }} />
            {SIGNAL_STATUS_TEXT[selectedSignal.status] ?? selectedSignal.status}
          </p>
          <SignalHistoryLine signalId={selectedSignal.id} />
          <p className="text-[13px] text-asfalto-suave">
            {selectedSignal.lastReportedAt
              ? `\u00daltimo dato: ${new Date(selectedSignal.lastReportedAt).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short' })}`
              : 'Todav\u00eda nadie report\u00f3 este sem\u00e1foro'}
            {selectedSignal.reportCount > 0 ? `, ${selectedSignal.reportCount} ${selectedSignal.reportCount === 1 ? 'reporte' : 'reportes'}` : ''}
          </p>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <button onClick={() => openReportWithGPS(selectedSignal)} className="py-3 rounded-xl bg-vial text-asfalto font-bold text-[15px]">{'Reportar un problema'}</button>
            <ShareButton className="px-4" path={`/?s=${selectedSignal.id}`}
              text={`\u{1F6A6} Sem\u00e1foro ${selectedSignal.intersection}: ${(SIGNAL_STATUS_TEXT[selectedSignal.status] ?? '').toLowerCase()} \u00b7 ${BRAND.name}`} />
          </div>
        </section>
      )}
      {selectedIncident && (
        <section ref={incidentCardRef} aria-label="Reporte" className="ficha absolute bottom-24 left-3 right-3 sm:left-auto sm:right-4 sm:w-96 max-h-[65vh] overflow-y-auto z-30 bg-white rounded-2xl shadow-2xl border border-vereda p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] text-slate-500">
                {selectedIncident.sourceType === 'ADMIN' ? 'Informado por el Municipio' : `Reporte de vecinos, ${selectedIncident.confirmations} ${selectedIncident.confirmations === 1 ? 'confirmaci\u00f3n' : 'confirmaciones'}`}
              </p>
              <h3 tabIndex={-1} className="outline-none font-sign font-bold text-2xl text-asfalto leading-tight">{INCIDENT_LABELS[selectedIncident.type]}</h3>
              <p className="text-[13px] text-asfalto-suave">
                {selectedIncident.addressLabel || BRAND.city}{', '}
                {new Date(selectedIncident.lastActivityAt).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short' })}
              </p>
            </div>
            <button onClick={() => setSelectedIncident(null)} aria-label="Cerrar" className="w-9 h-9 -mr-1 -mt-1 rounded-lg text-slate-500 hover:bg-vereda shrink-0">{'\u2715'}</button>
          </div>
          {selectedIncident.endsAt && (
            <p className="inline-flex px-3 py-1.5 rounded-full bg-vereda/70 text-[14px] font-bold text-asfalto">
              {`Hasta el ${new Date(selectedIncident.endsAt).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'long', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}`}
            </p>
          )}
          {selectedIncident.description && <p className="text-[15px] text-asfalto leading-snug">{selectedIncident.description}</p>}
          {selectedIncident.photoUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={selectedIncident.photoUrl} alt="Foto del reporte" className="w-full h-40 object-cover rounded-xl border border-vereda" />
          )}
          {selectedIncident.sourceType !== 'ADMIN' && (
            <div className="space-y-1.5">
              <p className="text-[13px] font-semibold text-asfalto">{'\u00bfSigue as\u00ed?'}</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => voteIncident(selectedIncident.id, 'CONFIRM')} className="py-3 rounded-xl bg-asfalto text-white font-bold text-[15px]">
                  {'S\u00ed, sigue'}
                </button>
                <button onClick={() => voteIncident(selectedIncident.id, 'RESOLVED')} className="py-3 rounded-xl bg-vereda text-asfalto font-bold text-[15px]">
                  {'Ya se solucion\u00f3'}
                </button>
              </div>
            </div>
          )}
          <ShareButton className="w-full" path={`/?r=${selectedIncident.id}`}
            text={`\u26A0\uFE0F ${INCIDENT_LABELS[selectedIncident.type]}${selectedIncident.addressLabel ? ` en ${selectedIncident.addressLabel}` : ''} \u00b7 ${BRAND.name}`} />
        </section>
      )}
      <footer className="absolute bottom-4 left-3 right-3 z-20 flex items-center justify-center gap-3 max-w-xl mx-auto">
        <button onClick={() => setShowCabaModal(true)} className="flex-1 h-14 px-4 rounded-2xl bg-asfalto hover:bg-asfalto-suave text-white font-sign font-bold text-[22px] shadow-xl">
          {'Ir a CABA'}
        </button>
        <button onClick={() => openReportWithGPS()} className="flex-1 h-14 px-4 rounded-2xl bg-vial hover:bg-[#f5cd4f] text-asfalto font-sign font-bold text-[22px] shadow-xl ring-1 ring-vial-oscuro/40 flex items-center justify-center gap-2">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4M12 17v.5" strokeLinecap="round" /></svg>
          {'Reportar'}
        </button>
      </footer>
      {/* Se muestra solo cuando no hay otro cartel abierto. */}
      <InstallPrompt blocked={showLocationPrompt || showReportModal || showCabaModal || pickLocationMode || !!selectedSignal || !!selectedIncident} />
      <ReportModal key={presetSignalForReport?.id ?? 'free'} open={showReportModal} coords={pickedCoords} presetSignal={presetSignalForReport}
        onRequestMapPick={() => { setShowReportModal(false); setPickLocationMode(true); }} onClose={() => setShowReportModal(false)} onSubmitted={() => { void loadOverview(true); }} />
      <CabaRouteModal open={showCabaModal} onClose={() => setShowCabaModal(false)} />
      <NewsList open={showNews} onClose={() => setShowNews(false)} incidents={data?.incidents ?? []} signals={data?.signals ?? []} live={liveIncidents}
        onSelectIncident={(i) => { setSelectedSignal(null); setSelectedIncident(i); setFocusCoords({ lat: i.lat, lng: i.lng }); }}
        onSelectSignal={(s) => { setSelectedIncident(null); setSelectedSignal(s); setFocusCoords({ lat: s.lat, lng: s.lng }); }}
        onFocus={(c) => setFocusCoords(c)} />
    </main>
  );
}
