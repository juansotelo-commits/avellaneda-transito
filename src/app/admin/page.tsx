'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { INCIDENT_LABELS, type IncidentDTO, type SignalDTO } from '@/types/traffic';
import { AVELLANEDA_CORRIDORS, SAME_CORNER_METERS } from '@/lib/avellaneda-network';
import { findIntersection, nearestCorridorCode, type GeorefMatch } from '@/lib/georef';
import { lineLengthMeters, type ParkingDTO } from '@/lib/parking';
import { BRAND } from '@/lib/brand';
import Inbox from '@/components/admin/Inbox';
import Dashboard from '@/components/admin/Dashboard';
import Users from '@/components/admin/Users';
import AccountBar, { type Me } from '@/components/admin/AccountBar';
import LogoMark from '@/components/LogoMark';

const fmtDate = (iso: string) => new Date(iso).toLocaleString('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires', weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit',
});

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  // Quién está conectado: el administrador ve todo; un empleado de área, solo lo suyo.
  const [me, setMe] = useState<Me | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [incidents, setIncidents] = useState<IncidentDTO[]>([]);
  const [signals, setSignals] = useState<SignalDTO[]>([]);
  const [, setStats] = useState<Record<string, number> | null>(null);
  // Corte: se busca la dirección y la ubicación se completa sola (antes había un valor fijo,
  // y un código de avenida inexistente como valor inicial).
  const [cutCorridor, setCutCorridor] = useState<string>('');
  const [cutDesc, setCutDesc] = useState('');
  const [cutAddress, setCutAddress] = useState('');
  const [cutLat, setCutLat] = useState('');
  const [cutLng, setCutLng] = useState('');
  const [cutMatches, setCutMatches] = useState<GeorefMatch[]>([]);
  const [cutChosen, setCutChosen] = useState<string | null>(null);
  const [cutGeoStatus, setCutGeoStatus] = useState<'idle' | 'buscando' | 'sin-resultado' | 'error'>('idle');
  const [cutError, setCutError] = useState<string | null>(null);
  const [cutSearchedFor, setCutSearchedFor] = useState('');
  const [cutSaved, setCutSaved] = useState(false);
  // Fechas opcionales del corte (hora de Argentina, como la muestra el navegador).
  const [cutStart, setCutStart] = useState('');
  const [cutEnd, setCutEnd] = useState('');
  // Corte que se repite todas las semanas: días (0 = domingo ... 6 = sábado) y horario.
  const [cutRepeats, setCutRepeats] = useState(false);
  const [cutDays, setCutDays] = useState<number[]>([]);
  const [cutFrom, setCutFrom] = useState('08:00');
  const [cutTo, setCutTo] = useState('14:00');
  const [recurring, setRecurring] = useState<{ id: string; description: string; addressLabel: string | null; active: boolean; schedule: string; next: { start: string; end: string } | null }[]>([]);
  const [upcoming, setUpcoming] = useState<{ id: string; type: string; description: string | null; addressLabel: string | null; startsAt: string; endsAt: string | null }[]>([]);
  const [sigName, setSigName] = useState('');
  // La ubicación arranca vacía: se completa buscando la esquina (antes había un valor fijo
  // y todos los semáforos que no se corregían a mano quedaban apilados en el mismo punto).
  const [sigLat, setSigLat] = useState('');
  const [sigLng, setSigLng] = useState('');
  const [sigMatches, setSigMatches] = useState<GeorefMatch[]>([]);
  const [sigChosen, setSigChosen] = useState<string | null>(null);
  const [sigGeoStatus, setSigGeoStatus] = useState<'idle' | 'buscando' | 'sin-resultado' | 'error'>('idle');
  const [sigError, setSigError] = useState<string | null>(null);
  const [sigSearchedFor, setSigSearchedFor] = useState('');
  // Buscador de la lista de semáforos (son cientos desde que se sumaron los de OpenStreetMap).
  const [sigFilter, setSigFilter] = useState('');
  const [sigOnlyReported, setSigOnlyReported] = useState(false);
  const [sigSaved, setSigSaved] = useState<string | null>(null);
  // Prohibido estacionar: calle + dos esquinas; el tramo se dibuja entre ambas.
  const [parking, setParking] = useState<ParkingDTO[]>([]);
  const [pkStreet, setPkStreet] = useState('');
  const [pkFrom, setPkFrom] = useState('');
  const [pkTo, setPkTo] = useState('');
  const [pkSchedule, setPkSchedule] = useState('');
  const [pkNotes, setPkNotes] = useState('');
  const [pkFound, setPkFound] = useState<{ from: GeorefMatch; to: GeorefMatch } | null>(null);
  const [pkStatus, setPkStatus] = useState<'idle' | 'buscando' | 'error'>('idle');
  const [pkError, setPkError] = useState<string | null>(null);
  const [pkSaved, setPkSaved] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [ovRes, stRes] = await Promise.all([fetch(`/api/overview?fresh=${Date.now()}`), fetch('/api/admin/cuts')]);
    if (stRes.status === 401) { setAuthed(false); setMe(null); return; }
    setAuthed(true);
    const meRes = await fetch('/api/admin/me', { cache: 'no-store' });
    if (meRes.ok) setMe(await meRes.json());
    if (ovRes.ok) { const ov = await ovRes.json(); setIncidents(ov.incidents); setSignals(ov.signals); }
    if (stRes.ok) { const st = await stRes.json(); setStats(st.stats); setUpcoming(st.upcoming ?? []); setRecurring(st.recurring ?? []); }
    // Con un parámetro distinto cada vez, para no recibir la copia guardada en la CDN.
    const pkRes = await fetch(`/api/parking?fresh=${Date.now()}`);
    if (pkRes.ok) { const pk = await pkRes.json(); setParking(pk.parking ?? []); }
  }, []);

  useEffect(() => { queueMicrotask(() => { void loadData(); }); }, [loadData]);

  // Sin tildes ni mayúsculas, y cada palabra tiene que aparecer en el nombre de la esquina.
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filterWords = norm(sigFilter).split(/[\s,]+/).filter((w) => w && w !== 'y' && w !== 'e' && w !== 'av' && w !== 'av.');
  const visibleSignals = signals
    .filter((s) => !sigOnlyReported || s.status !== 'SIN_INFORMACION')
    .filter((s) => filterWords.every((w) => norm(s.intersection).includes(w)))
    // Primero los que tienen un estado cargado, después por nombre.
    .sort((a, b) => Number(a.status === 'SIN_INFORMACION') - Number(b.status === 'SIN_INFORMACION') || a.intersection.localeCompare(b.intersection, 'es'));

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoginError(null);
    const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setLoginError(res.status === 503 && err.error ? err.error : 'Usuario o contrase\u00f1a incorrectos');
      return;
    }
    loadData();
  };
  const updateReport = async (id: string, status: string) => {
    await fetch(`/api/admin/reports/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); loadData();
  };
  const deleteReport = async (id: string) => { await fetch(`/api/admin/reports/${id}`, { method: 'DELETE' }); loadData(); };
  const chooseCutMatch = (m: GeorefMatch) => {
    setCutLat(String(m.lat)); setCutLng(String(m.lng)); setCutChosen(m.label); setCutError(null);
    // La avenida del mapa más cercana (si está sobre una); si no, "Otra calle".
    setCutCorridor(nearestCorridorCode(m.lat, m.lng, 60) ?? '');
  };
  const searchCutAddress = async (force = false) => {
    const text = cutAddress.trim();
    if (text.length < 4 || (!force && text === cutSearchedFor)) return;
    setCutSearchedFor(text); setCutGeoStatus('buscando'); setCutMatches([]); setCutChosen(null);
    try {
      const found = await findIntersection(text);
      setCutMatches(found);
      setCutGeoStatus(found.length ? 'idle' : 'sin-resultado');
      if (found.length) chooseCutMatch(found[0]);
    } catch {
      setCutGeoStatus('error');
    }
  };
  const createCut = async (e: React.FormEvent) => {
    e.preventDefault();
    setCutError(null); setCutSaved(false);
    const lat = Number(cutLat), lng = Number(cutLng);
    if (!cutLat || !cutLng || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      setCutError('Falta la ubicación: tocá "Buscar" o cargá latitud y longitud.');
      return;
    }
    const res = await fetch('/api/admin/cuts', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        corridorCode: cutCorridor || null, description: cutDesc.trim(), addressLabel: cutChosen ?? (cutAddress.trim() || null), lat, lng,
        ...(cutRepeats
          ? { recurrence: { days: cutDays, startTime: cutFrom, endTime: cutTo } }
          : { startsAt: cutStart ? new Date(cutStart).toISOString() : null, endsAt: cutEnd ? new Date(cutEnd).toISOString() : null }),
      }) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setCutError(err.error || 'No se pudo publicar el corte.');
      return;
    }
    setCutDesc(''); setCutAddress(''); setCutLat(''); setCutLng(''); setCutMatches([]); setCutChosen(null);
    setCutSearchedFor(''); setCutGeoStatus('idle'); setCutCorridor(''); setCutStart(''); setCutEnd(''); setCutRepeats(false); setCutDays([]); setCutSaved(true);
    loadData();
  };
  const updateSignalStatus = async (id: string, status: string) => {
    await fetch('/api/admin/signals', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); loadData();
  };
  const chooseSignalMatch = (m: GeorefMatch) => {
    setSigLat(String(m.lat)); setSigLng(String(m.lng)); setSigChosen(m.label); setSigError(null);
  };
  const searchSignalCorner = async (force = false) => {
    const name = sigName.trim();
    if (name.length < 5 || (!force && name === sigSearchedFor)) return;
    setSigSearchedFor(name); setSigGeoStatus('buscando'); setSigMatches([]); setSigChosen(null);
    try {
      const found = await findIntersection(name);
      setSigMatches(found);
      setSigGeoStatus(found.length ? 'idle' : 'sin-resultado');
      if (found.length) chooseSignalMatch(found[0]);
    } catch {
      setSigGeoStatus('error');
    }
  };
  const resetSignalForm = () => {
    setSigName(''); setSigLat(''); setSigLng(''); setSigMatches([]); setSigChosen(null); setSigSearchedFor(''); setSigGeoStatus('idle');
  };
  // Semáforos ya cargados en la misma esquina que la ubicación elegida.
  const sigLatN = Number(sigLat), sigLngN = Number(sigLng);
  const sigNearby = sigLat && sigLng && Number.isFinite(sigLatN) && Number.isFinite(sigLngN)
    ? signals
      .map((s) => ({ ...s, meters: Math.round(Math.hypot((s.lat - sigLatN) * 111320, (s.lng - sigLngN) * 111320 * Math.cos((sigLatN * Math.PI) / 180))) }))
      .filter((s) => s.meters <= SAME_CORNER_METERS)
      .sort((a, b) => a.meters - b.meters)
    : [];
  const markExistingWorking = async (id: string, name: string) => {
    await updateSignalStatus(id, 'FUNCIONANDO');
    resetSignalForm(); setSigError(null); setSigSaved(`\u2713 Se marc\u00f3 como funcionando: ${name}`);
  };
  const resetParkingSearch = () => { setPkFound(null); setPkStatus('idle'); setPkError(null); setPkSaved(null); };
  const searchParkingStretch = async () => {
    const street = pkStreet.trim(), a = pkFrom.trim(), b = pkTo.trim();
    if (!street || !a || !b) { setPkError('Complet\u00e1 la calle y las dos esquinas.'); return; }
    setPkStatus('buscando'); setPkError(null); setPkFound(null); setPkSaved(null);
    try {
      const [fromMatches, toMatches] = await Promise.all([findIntersection(`${street} y ${a}`), findIntersection(`${street} y ${b}`)]);
      if (!fromMatches.length || !toMatches.length) {
        setPkStatus('idle');
        setPkError(`No encontr\u00e9 la esquina ${!fromMatches.length ? `${street} y ${a}` : `${street} y ${b}`}. Revis\u00e1 los nombres.`);
        return;
      }
      const from = fromMatches[0], to = toMatches[0];
      const len = lineLengthMeters([[from.lng, from.lat], [to.lng, to.lat]]);
      if (len < 10 || len > 3000) {
        setPkStatus('idle');
        setPkError(len < 10 ? 'Las dos esquinas quedaron en el mismo punto: revis\u00e1 los nombres.' : 'El tramo tiene m\u00e1s de 3 km: cargalo en partes.');
        return;
      }
      setPkFound({ from, to }); setPkStatus('idle');
    } catch {
      setPkStatus('error');
    }
  };
  const createParking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkFound) { await searchParkingStretch(); return; }
    setPkError(null);
    const res = await fetch('/api/admin/parking', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        street: pkStreet, fromCorner: pkFrom, toCorner: pkTo, schedule: pkSchedule, notes: pkNotes,
        coordinates: [[pkFound.from.lng, pkFound.from.lat], [pkFound.to.lng, pkFound.to.lat]],
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setPkError(err.error || 'No se pudo guardar el tramo.');
      return;
    }
    setPkSaved(`\u2713 Tramo agregado: ${pkStreet.trim()} entre ${pkFrom.trim()} y ${pkTo.trim()}`);
    setPkFrom(''); setPkTo(''); setPkNotes(''); setPkFound(null);
    loadData();
  };
  const deleteParking = async (p: ParkingDTO) => {
    const label = p.fromCorner && p.toCorner ? `${p.street} entre ${p.fromCorner} y ${p.toCorner}` : p.street;
    if (!window.confirm(`\u00bfQuitar el tramo "${label}" del mapa?`)) return;
    await fetch(`/api/admin/parking?id=${encodeURIComponent(p.id)}`, { method: 'DELETE' });
    loadData();
  };
  const createSignal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigError(null); setSigSaved(null);
    const lat = Number(sigLat), lng = Number(sigLng);
    if (!sigLat || !sigLng || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      setSigError('Falta la ubicación: tocá "Buscar esquina" o cargá latitud y longitud.');
      return;
    }
    const res = await fetch('/api/admin/signals', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      // Si ya se mostró el aviso de esquina repetida y se tocó "agregar igual", se confirma que es otro.
      body: JSON.stringify({ intersection: sigName.trim(), lat, lng, corridorCode: nearestCorridorCode(lat, lng), status: 'FUNCIONANDO', force: sigNearby.length > 0 }) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setSigError(err.error || 'No se pudo guardar el semáforo.');
      if (res.status === 409) loadData(); // la lista estaba desactualizada: así aparece el aviso con opciones
      return;
    }
    setSigSaved(`\u2713 Sem\u00e1foro agregado: ${sigName.trim()}`);
    resetSignalForm();
    loadData();
  };

  if (!authed) {
    return (
      <div className="min-h-screen bg-vereda/60 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 space-y-4">
          <h1 className="font-sign font-bold text-[28px] leading-tight text-asfalto">{"Acceso del Municipio"}</h1>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email administrativo" className="w-full border rounded-xl p-3 text-sm" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={'Contrase\u00f1a'} className="w-full border rounded-xl p-3 text-sm" />
          {loginError && <p className="text-xs font-bold text-red-600">{loginError}</p>}
          <button className="w-full py-3 rounded-xl bg-asfalto text-white font-bold">Ingresar</button>
          <Link href="/" className="block text-center text-[14px] text-asfalto font-semibold underline underline-offset-4">{'\u2190 Volver al mapa'}</Link>
          <Link href="/admin/ayuda" className="block text-center text-[14px] text-asfalto-suave underline underline-offset-4">{'Guía de uso del Admin'}</Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-vereda/40 p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
      <div className="bg-white border border-vereda shadow-sm rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 leading-tight">
          <LogoMark bare size={50} />
          <div>
          <h1 className="font-sign font-bold text-[30px] text-asfalto">{BRAND.shortName}</h1>
          <p className="text-[14px] text-asfalto-suave">{`Centro de control, ${BRAND.city}`}</p>
          </div>
        </div>
        <Link href="/" className="px-4 py-2.5 rounded-xl bg-vial text-asfalto text-[15px] font-bold">{'Ver el mapa'}</Link>
      </div>
      {me && <AccountBar me={me} onLoggedOut={() => { setAuthed(false); setMe(null); }} />}
      <Dashboard />
      <Inbox onChanged={loadData} myArea={me?.role === 'AREA' ? me.area : null} canDelete={me?.role === 'ADMIN'} />
      {me?.role === 'ADMIN' && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form onSubmit={createCut} className="bg-white p-4 rounded-2xl border border-vereda space-y-3">
          <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">Cargar corte manual</h2>
          <div className="flex gap-2">
            <input required placeholder={'Dirección o esquina (ej: Mitre 1400 o Mitre y Alsina)'} value={cutAddress}
              onChange={(e) => { setCutAddress(e.target.value); setCutChosen(null); setCutMatches([]); setCutLat(''); setCutLng(''); setCutGeoStatus('idle'); setCutSearchedFor(''); setCutSaved(false); }}
              onBlur={() => void searchCutAddress()} className="flex-1 min-w-0 border rounded-xl p-2.5 text-sm" />
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => void searchCutAddress(true)}
              className="shrink-0 px-3 rounded-xl bg-slate-100 text-slate-800 font-bold text-xs">{'\u{1F4CD} Buscar'}</button>
          </div>
          {cutGeoStatus === 'buscando' && <p className="text-xs text-slate-500">{'Buscando la dirección…'}</p>}
          {cutGeoStatus === 'sin-resultado' && <p className="text-xs text-amber-700">{'No encontré esa dirección en Avellaneda. Revisá el texto o cargá latitud y longitud a mano.'}</p>}
          {cutGeoStatus === 'error' && <p className="text-xs text-amber-700">{'No se pudo consultar el buscador de direcciones. Probá de nuevo o cargá la ubicación a mano.'}</p>}
          {cutMatches.length > 1 && (
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-slate-500">{'Encontré varias opciones, elegí la correcta:'}</p>
              {cutMatches.map((m) => (
                <button type="button" key={`${m.lat},${m.lng}`} onClick={() => chooseCutMatch(m)}
                  className={`w-full text-left text-xs p-2 rounded-lg border ${cutChosen === m.label && cutLat === String(m.lat) ? 'border-red-600 bg-red-50 font-bold' : 'border-slate-200'}`}>
                  {m.label}
                </button>
              ))}
            </div>
          )}
          {cutChosen && <p className="text-xs text-emerald-700 font-semibold">{`✓ Ubicación: ${cutChosen}`}</p>}
          <label className="block text-[11px] font-bold text-slate-500">
            {'Avenida (se elige sola según la dirección)'}
            <select value={cutCorridor} onChange={(e) => setCutCorridor(e.target.value)} className="mt-1 w-full border rounded-xl p-2.5 text-sm font-normal text-asfalto">
              <option value="">{'Otra calle (no es una avenida principal)'}</option>
              {AVELLANEDA_CORRIDORS.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </select>
          </label>
          <input required placeholder="Motivo (ej: Obra de AySA, acto, choque)" value={cutDesc} onChange={(e) => setCutDesc(e.target.value)} className="w-full border rounded-xl p-2.5 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input value={cutLat} onChange={(e) => { setCutLat(e.target.value); setCutChosen(null); }} placeholder="Latitud" inputMode="decimal" className="border rounded-xl p-2 text-sm" />
            <input value={cutLng} onChange={(e) => { setCutLng(e.target.value); setCutChosen(null); }} placeholder="Longitud" inputMode="decimal" className="border rounded-xl p-2 text-sm" />
          </div>
          <label className="flex items-center gap-2 text-[13px] font-semibold text-asfalto">
            <input type="checkbox" checked={cutRepeats} onChange={(e) => setCutRepeats(e.target.checked)} />
            {'Se repite todas las semanas (feria, acto, corte de los domingos)'}
          </label>
          {cutRepeats ? (
            <div className="space-y-2 rounded-xl border border-vereda p-2.5">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Días">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <button key={d} type="button" aria-pressed={cutDays.includes(d)}
                    onClick={() => setCutDays((v) => (v.includes(d) ? v.filter((x) => x !== d) : [...v, d]))}
                    className={`w-11 py-1.5 rounded-lg text-[13px] font-bold border ${cutDays.includes(d) ? 'bg-asfalto text-white border-asfalto' : 'bg-white text-asfalto border-vereda'}`}>
                    {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][d]}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-[11px] font-bold text-slate-500">{'Desde la hora'}
                  <input type="time" value={cutFrom} onChange={(e) => setCutFrom(e.target.value)} className="mt-1 w-full border rounded-xl p-2 text-sm font-normal text-asfalto" />
                </label>
                <label className="block text-[11px] font-bold text-slate-500">{'Hasta la hora'}
                  <input type="time" value={cutTo} onChange={(e) => setCutTo(e.target.value)} className="mt-1 w-full border rounded-xl p-2 text-sm font-normal text-asfalto" />
                </label>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[11px] font-bold text-slate-500">
              {'Desde (vac\u00edo = ahora)'}
              <input type="datetime-local" value={cutStart} onChange={(e) => setCutStart(e.target.value)} className="mt-1 w-full border rounded-xl p-2 text-sm font-normal text-asfalto" />
            </label>
            <label className="block text-[11px] font-bold text-slate-500">
              {'Hasta (vac\u00edo = lo cierro a mano)'}
              <input type="datetime-local" value={cutEnd} onChange={(e) => setCutEnd(e.target.value)} className="mt-1 w-full border rounded-xl p-2 text-sm font-normal text-asfalto" />
            </label>
          </div>
          )}
          {cutError && <p className="text-xs font-bold text-red-600">{cutError}</p>}
          {cutSaved && <p className="text-xs font-bold text-emerald-700">{'✓ Corte guardado.'}</p>}
          <button className="w-full py-2.5 rounded-xl bg-vial text-asfalto font-bold text-sm">Publicar corte verificado</button>
        </form>
        <form onSubmit={createSignal} className="bg-white p-4 rounded-2xl border border-vereda space-y-3">
          <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{'Cargar sem\u00e1foro manualmente'}</h2>
          <div className="flex gap-2">
            <input required placeholder={'Intersecci\u00f3n (ej: Av. Belgrano y G\u00fcemes)'} value={sigName}
              onChange={(e) => { setSigName(e.target.value); setSigSaved(null); setSigChosen(null); setSigMatches([]); setSigLat(''); setSigLng(''); setSigGeoStatus('idle'); setSigSearchedFor(''); }}
              onBlur={() => void searchSignalCorner()} className="flex-1 min-w-0 border rounded-xl p-2.5 text-sm" />
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => void searchSignalCorner(true)}
              className="shrink-0 px-3 rounded-xl bg-slate-100 text-slate-800 font-bold text-xs">{'\u{1F4CD} Buscar esquina'}</button>
          </div>
          {sigGeoStatus === 'buscando' && <p className="text-xs text-slate-500">Buscando la esquina…</p>}
          {sigGeoStatus === 'sin-resultado' && <p className="text-xs text-amber-700">{'No encontr\u00e9 esa esquina en Avellaneda. Revis\u00e1 el nombre o carg\u00e1 latitud y longitud a mano.'}</p>}
          {sigGeoStatus === 'error' && <p className="text-xs text-amber-700">{'No se pudo consultar el buscador de direcciones. Prob\u00e1 de nuevo o carg\u00e1 la ubicaci\u00f3n a mano.'}</p>}
          {sigMatches.length > 1 && (
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-slate-500">{'Encontr\u00e9 varias opciones, eleg\u00ed la correcta:'}</p>
              {sigMatches.map((m) => (
                <button type="button" key={`${m.lat},${m.lng}`} onClick={() => chooseSignalMatch(m)}
                  className={`w-full text-left text-xs p-2 rounded-lg border ${sigChosen === m.label && sigLat === String(m.lat) ? 'border-asfalto bg-vereda/60 font-bold' : 'border-slate-200'}`}>
                  {m.label}
                </button>
              ))}
            </div>
          )}
          {sigChosen && <p className="text-xs text-emerald-700 font-semibold">{`\u2713 Ubicaci\u00f3n: ${sigChosen}`}</p>}
          <div className="grid grid-cols-2 gap-2">
            <input value={sigLat} onChange={(e) => { setSigLat(e.target.value); setSigChosen(null); }} placeholder="Latitud" inputMode="decimal" className="border rounded-xl p-2 text-sm" />
            <input value={sigLng} onChange={(e) => { setSigLng(e.target.value); setSigChosen(null); }} placeholder="Longitud" inputMode="decimal" className="border rounded-xl p-2 text-sm" />
          </div>
          {sigNearby.length > 0 && (
            <div className="p-3 rounded-xl border border-amber-300 bg-amber-50 space-y-2">
              <p className="text-xs font-bold text-amber-900">{'Esta esquina ya tiene sem\u00e1foro cargado:'}</p>
              {sigNearby.slice(0, 3).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-800 min-w-0">
                    <span className="font-bold">{s.intersection}</span>
                    <span className="text-slate-500">{` \u00b7 a ${s.meters} m \u00b7 ${s.status === 'SIN_INFORMACION' ? 'sin reportes' : s.status.toLowerCase()}`}</span>
                  </p>
                  {s.status !== 'FUNCIONANDO' && (
                    <button type="button" onClick={() => void markExistingWorking(s.id, s.intersection)}
                      className="shrink-0 px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">{'Marcar funcionando'}</button>
                  )}
                </div>
              ))}
              <p className="text-[11px] text-amber-900">{'No hace falta cargarlo de nuevo: cambi\u00e1 su estado ac\u00e1 o en la lista de abajo. Si de verdad es otro sem\u00e1foro, pod\u00e9s agregarlo igual.'}</p>
            </div>
          )}
          {sigError && <p className="text-xs font-bold text-red-600">{sigError}</p>}
          {sigSaved && <p className="text-xs font-bold text-emerald-700">{sigSaved}</p>}
          <button className={`w-full py-2.5 rounded-xl font-bold text-sm ${sigNearby.length ? 'bg-white text-slate-700 border border-slate-300' : 'bg-asfalto text-white'}`}>
            {sigNearby.length ? 'Es otro sem\u00e1foro: agregarlo igual' : 'Agregar intersecci\u00f3n semaforizada'}
          </button>
        </form>
      </div>
      )}
      {me?.role === 'ADMIN' && (
      <section className="bg-white p-4 rounded-2xl border border-vereda space-y-3">
        {recurring.length > 0 && (
          <div className="space-y-2 pb-3 border-b">
            <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{`Cortes que se repiten (${recurring.length})`}</h2>
            {recurring.map((r) => (
              <div key={r.id} className={`p-3 border rounded-xl flex flex-wrap items-center justify-between gap-2 ${r.active ? 'bg-white' : 'bg-vereda/40 opacity-70'}`}>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-asfalto">{r.addressLabel || 'Corte'}{r.active ? '' : ' (pausado)'}</p>
                  <p className="text-xs text-slate-600">{r.description}</p>
                  <p className="text-xs font-bold text-asfalto">{r.schedule}</p>
                  {r.active && r.next && <p className="text-xs text-slate-500">{`Próxima vez: ${fmtDate(r.next.start)}`}</p>}
                </div>
                <div className="flex gap-2">
                  <button onClick={async () => { await fetch('/api/admin/cuts', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recurringId: r.id, active: !r.active }) }); void loadData(); }}
                    className="px-3 py-1.5 rounded-lg bg-vereda text-asfalto text-xs font-bold">{r.active ? 'Pausar' : 'Reanudar'}</button>
                  <button onClick={async () => { if (!window.confirm('¿Borrar este corte que se repite?')) return; await fetch(`/api/admin/cuts?recurringId=${encodeURIComponent(r.id)}`, { method: 'DELETE' }); void loadData(); }}
                    className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold">Borrar</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {upcoming.length > 0 && (
          <div className="space-y-2 pb-3 border-b">
            <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{`Cortes programados (${upcoming.length})`}</h2>
            {upcoming.map((u) => (
              <div key={u.id} className="p-3 border rounded-xl flex items-center justify-between gap-2 bg-slate-50">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-asfalto">{u.addressLabel || INCIDENT_LABELS[u.type as keyof typeof INCIDENT_LABELS] || 'Corte'}</p>
                  <p className="text-xs text-slate-600">{u.description}</p>
                  <p className="text-xs font-bold text-slate-700">{`Desde ${fmtDate(u.startsAt)}${u.endsAt ? ` hasta ${fmtDate(u.endsAt)}` : ''}`}</p>
                </div>
                <button onClick={() => { if (window.confirm('\u00bfCancelar este corte programado?')) void deleteReport(u.id); }}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold">Cancelar</button>
              </div>
            ))}
          </div>
        )}
        <p className="text-[11px] text-slate-500">
          {'Link de datos para Waze for Cities (los cortes y los sem\u00e1foros que marques con falla): '}
          <a href="/api/waze" target="_blank" rel="noopener" className="font-mono underline">{'/api/waze'}</a>
        </p>
        <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{`Cortes publicados por el Municipio (${incidents.filter((i) => i.sourceType === 'ADMIN').length})`}</h2>
        <div className="space-y-2">
          {incidents.filter((i) => i.sourceType === 'ADMIN').map((inc) => (
            <div key={inc.id} className="p-3 border rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-bold text-sm text-asfalto">{INCIDENT_LABELS[inc.type]} <span className="text-xs px-2 py-0.5 rounded bg-slate-100">{inc.status}</span></p>
                <p className="text-xs text-slate-600">{inc.description || inc.addressLabel || `${inc.lat}, ${inc.lng}`} - Confianza {Math.round(inc.reliability * 100)}%</p>
                {inc.endsAt && <p className="text-xs font-bold text-slate-700">{`Se cierra solo: ${fmtDate(inc.endsAt)}`}</p>}
              </div>
              <div className="flex gap-2 flex-wrap">
                <button onClick={() => updateReport(inc.id, 'RESUELTO')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">{'Terminar corte'}</button>
                <button onClick={() => { if (window.confirm('\u00bfBorrar este corte?')) void deleteReport(inc.id); }} className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold">Borrar</button>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
      <section className="bg-white p-4 rounded-2xl border border-vereda space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{'Sem\u00e1foros'} ({signals.length})</h2>
          <Link href="/admin/qr" className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">{'\u{1F5A8} Carteles con QR'}</Link>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input type="search" value={sigFilter} onChange={(e) => setSigFilter(e.target.value)}
            placeholder={'Buscar por calle (ej.: Mitre, Belgrano y Alsina)'} className="flex-1 border rounded-xl p-2.5 text-sm" />
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <input type="checkbox" checked={sigOnlyReported} onChange={(e) => setSigOnlyReported(e.target.checked)} />
            {'Solo con estado cargado'}
          </label>
        </div>
        {visibleSignals.length === 0 && <p className="text-xs text-slate-500">{'Ning\u00fan sem\u00e1foro coincide con la b\u00fasqueda.'}</p>}
        {visibleSignals.length > 0 && (sigFilter || sigOnlyReported) && <p className="text-xs text-slate-500">{`Mostrando ${visibleSignals.length}`}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {visibleSignals.slice(0, 120).map((sig) => (
            <div key={sig.id} className="p-3 border rounded-xl flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{sig.intersection}</p>
                <p className="text-xs text-slate-500">Reportes: {sig.reportCount}</p>
              </div>
              <select value={sig.status} onChange={(e) => updateSignalStatus(sig.id, e.target.value)} className="border rounded-lg p-1.5 text-xs font-bold">
                <option value="SIN_INFORMACION">{'Sin informaci\u00f3n reciente'}</option>
                <option value="FUNCIONANDO">Funcionando</option>
                <option value="APAGADO">Apagado</option>
                <option value="TILDADO">Tildado</option>
                <option value="IRREGULAR">Funcionamiento irregular</option>
              </select>
            </div>
          ))}
        </div>
        {visibleSignals.length > 120 && <p className="text-xs text-slate-500">{`Hay ${visibleSignals.length - 120} m\u00e1s: busc\u00e1 por calle para encontrarlos.`}</p>}
      </section>
      {me?.role === 'ADMIN' && (
      <section className="bg-white p-4 rounded-2xl border border-vereda space-y-3">
        <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{`\u{1F6AB} Prohibido estacionar (${parking.length} tramos)`}</h2>
        <form onSubmit={createParking} className="space-y-2">
          <input required value={pkStreet} onChange={(e) => { setPkStreet(e.target.value); resetParkingSearch(); }}
            placeholder={'Calle (ej: Av. Mitre)'} className="w-full border rounded-xl p-2.5 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input required value={pkFrom} onChange={(e) => { setPkFrom(e.target.value); resetParkingSearch(); }}
              placeholder={'Desde la esquina (ej: Alsina)'} className="border rounded-xl p-2.5 text-sm" />
            <input required value={pkTo} onChange={(e) => { setPkTo(e.target.value); resetParkingSearch(); }}
              placeholder={'Hasta la esquina (ej: Berutti)'} className="border rounded-xl p-2.5 text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input value={pkSchedule} onChange={(e) => setPkSchedule(e.target.value)}
              placeholder={'Horario (opcional, ej: Lun a vie 7 a 20 h)'} className="border rounded-xl p-2.5 text-sm" />
            <input value={pkNotes} onChange={(e) => setPkNotes(e.target.value)}
              placeholder={'Detalle (opcional, ej: Mano izquierda)'} className="border rounded-xl p-2.5 text-sm" />
          </div>
          {pkStatus === 'buscando' && <p className="text-xs text-slate-500">{'Buscando las esquinas\u2026'}</p>}
          {pkStatus === 'error' && <p className="text-xs text-amber-700">{'No se pudo consultar el buscador de direcciones. Prob\u00e1 de nuevo.'}</p>}
          {pkFound && (
            <p className="text-xs text-emerald-700 font-semibold">
              {`\u2713 Desde ${pkFound.from.label} hasta ${pkFound.to.label} (${Math.round(lineLengthMeters([[pkFound.from.lng, pkFound.from.lat], [pkFound.to.lng, pkFound.to.lat]]))} m)`}
            </p>
          )}
          {pkError && <p className="text-xs font-bold text-red-600">{pkError}</p>}
          {pkSaved && <p className="text-xs font-bold text-emerald-700">{pkSaved}</p>}
          <button className="w-full py-2.5 rounded-xl bg-asfalto text-white font-bold text-sm">
            {pkFound ? 'Guardar tramo' : '\u{1F4CD} Buscar tramo'}
          </button>
        </form>
        {parking.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {parking.map((p) => (
              <div key={p.id} className="p-3 border rounded-xl flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-sm">{p.fromCorner && p.toCorner ? `${p.street} entre ${p.fromCorner} y ${p.toCorner}` : p.street}</p>
                  <p className="text-xs text-slate-500">
                    {[p.schedule || 'Todo el d\u00eda', p.notes, p.sourceType === 'OSM' ? 'De OpenStreetMap' : null].filter(Boolean).join(' \u00b7 ')}
                  </p>
                </div>
                <button type="button" onClick={() => void deleteParking(p)} className="shrink-0 px-2 py-1 rounded-lg bg-red-100 text-red-700 text-[11px] font-bold">Quitar</button>
              </div>
            ))}
          </div>
        )}
      </section>
      )}
      {me?.role === 'ADMIN' && <Users me={me} />}
    </div>
  );
}
