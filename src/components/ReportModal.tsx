'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useDialog } from '@/hooks/useDialog';
import { type IncidentType } from '@/types/traffic';
import { saveMyReport } from '@/lib/my-reports';

interface ReportModalProps {
  open: boolean;
  coords: { lat: number; lng: number } | null;
  presetSignal?: { id: string; intersection: string } | null;
  onRequestMapPick: () => void;
  onClose: () => void;
  onSubmitted: () => void;
}

// Íconos simples, dibujados con trazos, para reconocer el problema de un vistazo.
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const I = {
  luzApagada: <><rect x="8" y="2.5" width="8" height="19" rx="2.5" {...stroke} /><circle cx="12" cy="7" r="1.6" {...stroke} /><circle cx="12" cy="12" r="1.6" {...stroke} /><circle cx="12" cy="17" r="1.6" {...stroke} /></>,
  luzTrabada: <><rect x="8" y="2.5" width="8" height="19" rx="2.5" {...stroke} /><circle cx="12" cy="7" r="2" fill="currentColor" /><circle cx="12" cy="12" r="1.6" {...stroke} /><circle cx="12" cy="17" r="1.6" {...stroke} /></>,
  luzRara: <><rect x="8" y="2.5" width="8" height="19" rx="2.5" {...stroke} /><path d="M10.5 7h3M10.5 12h3M10.5 17h3" {...stroke} /><path d="M19 5l2-1M19 12h2.5M19 19l2 1" {...stroke} /></>,
  calleCortada: <><path d="M3 9h18v5H3z" {...stroke} /><path d="M6 9l3 5M11 9l3 5M16 9l3 5" {...stroke} /><path d="M6 14v6M18 14v6" {...stroke} /></>,
  avenida: <><path d="M5 21 9 3M19 21 15 3" {...stroke} /><path d="M12 5v2M12 11v2M12 17v2" {...stroke} /><path d="M7 11h10" strokeWidth="3" stroke="currentColor" strokeLinecap="round" /></>,
  obra: <><path d="M12 3 4 20h16L12 3Z" {...stroke} /><path d="M8.5 13h7M7 16.5h10" {...stroke} /></>,
  agua: <><path d="M12 3c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9Z" {...stroke} /><path d="M3 20c2-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0" {...stroke} /></>,
  choque: <><path d="M4 15h9l1.5-4h-8L4 15Z" {...stroke} /><circle cx="6.5" cy="17" r="1.5" {...stroke} /><path d="M16 5l1 3M20 7l-2.5 2M21 12h-3" {...stroke} /></>,
  parado: <><rect x="3" y="10" width="7" height="5" rx="1.5" {...stroke} /><rect x="14" y="10" width="7" height="5" rx="1.5" {...stroke} /><path d="M10 12.5h4" {...stroke} /><path d="M4 18h16" {...stroke} /></>,
  lento: <><path d="M3 17h18" {...stroke} /><rect x="5" y="11" width="9" height="5" rx="1.5" {...stroke} /><path d="M17 9h3M16 12h4" {...stroke} /></>,
  otro: <><circle cx="12" cy="12" r="9" {...stroke} /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17v.3" {...stroke} /></>,
};

interface Option { type: IncidentType; label: string; icon: ReactNode }
const GROUPS: { title: string; options: Option[]; signal?: boolean }[] = [
  { title: 'Semáforo', signal: true, options: [
    { type: 'SEMAFORO_APAGADO', label: 'Apagado', icon: I.luzApagada },
    { type: 'SEMAFORO_TILDADO', label: 'Tildado en una luz', icon: I.luzTrabada },
    { type: 'SEMAFORO_IRREGULAR', label: 'Funciona mal', icon: I.luzRara },
  ] },
  { title: 'La calle', options: [
    { type: 'CALLE_CORTADA', label: 'Calle cortada', icon: I.calleCortada },
    { type: 'AVENIDA_CORTADA', label: 'Avenida cortada', icon: I.avenida },
    { type: 'OBRA', label: 'Obra', icon: I.obra },
    { type: 'ANIEGO', label: 'Calle inundada', icon: I.agua },
  ] },
  { title: 'El tránsito', options: [
    { type: 'ACCIDENTE', label: 'Accidente', icon: I.choque },
    { type: 'TRANSITO_DETENIDO', label: 'Tránsito parado', icon: I.parado },
    { type: 'TRANSITO_INTENSO', label: 'Tránsito lento', icon: I.lento },
    { type: 'OTRO', label: 'Otro problema', icon: I.otro },
  ] },
];
const LABEL = Object.fromEntries(GROUPS.flatMap((g) => g.options.map((o) => [o.type, o.label]))) as Record<IncidentType, string>;

export default function ReportModal({
  open, coords, presetSignal, onRequestMapPick, onClose, onSubmitted,
}: ReportModalProps) {
  // Sin opción elegida de entrada: el vecino tiene que decir qué pasa.
  const [type, setType] = useState<IncidentType | null>(null);
  const [description, setDescription] = useState('');
  const [addressLabel, setAddressLabel] = useState(presetSignal?.intersection ?? '');
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Número de seguimiento del reporte recién enviado (se muestra la pantalla de confirmación).
  const [sentCode, setSentCode] = useState<string | null>(null);
  // Reporte parecido que ya existe (otro vecino lo mandó antes): se ofrece confirmarlo.
  const [duplicate, setDuplicate] = useState<{ id: string; type: IncidentType; addressLabel: string | null; reportedAt: string; confirmations: number; trackingCode: string | null; agoMin: number } | null>(null);
  // true = se sumó una confirmación a un reporte existente (cambia el texto de la pantalla final).
  const [confirmedExisting, setConfirmedExisting] = useState(false);

  // Accesibilidad: foco adentro al abrir y en cada pantalla, Escape cierra, Tab no se escapa.
  const dialogRef = useRef<HTMLDivElement>(null);
  const screen = sentCode !== null ? 'sent' : duplicate ? 'dup' : 'form';
  const closeAll = () => { setSentCode(null); setConfirmedExisting(false); setDuplicate(null); onClose(); };
  useDialog(dialogRef, { open, onClose: closeAll, focusKey: screen });

  if (!open) return null;

  const handleFile = (file?: File) => {
    if (!file) return;
    const img = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      img.onload = () => {
        const scale = Math.min(1, 800 / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoBase64(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const deviceId = () => localStorage.getItem('avellaneda_device_id') || (() => {
    const id = crypto.randomUUID(); localStorage.setItem('avellaneda_device_id', id); return id;
  })();

  // Suma la confirmación del vecino al reporte que ya existía.
  const confirmExisting = async () => {
    if (!duplicate) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/reports/${duplicate.id}/vote`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voteType: 'CONFIRM', voterKey: deviceId() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'No se pudo sumar tu confirmación. Probá de nuevo.');
      onSubmitted();
      if (duplicate.trackingCode) saveMyReport({ code: duplicate.trackingCode, type: duplicate.type, at: new Date().toISOString() });
      setConfirmedExisting(true);
      setSentCode(duplicate.trackingCode ?? '');
      setDuplicate(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo sumar tu confirmación. Probá de nuevo.');
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent | null, notDuplicate = false) => {
    e?.preventDefault();
    if (!type) { setError('Elegí qué pasa.'); return; }
    if (!coords) { setError('Falta la ubicación: tocá "Cambiar en el mapa" y marcá el lugar.'); return; }
    setLoading(true);
    setError(null);
    try {
      const deviceHash = deviceId();
      const res = await fetch('/api/reports', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, lat: coords.lat, lng: coords.lng, description, addressLabel, signalId: presetSignal?.id, deviceHash, photoBase64, notDuplicate }),
      });
      const data = await res.json();
      if (res.status === 409 && data.duplicate) {
        const agoMin = Math.max(1, Math.round((Date.now() - new Date(data.duplicate.reportedAt).getTime()) / 60000));
        setDuplicate({ ...data.duplicate, agoMin });
        return;
      }
      if (!res.ok) throw new Error(data.error || 'No se pudo enviar el reporte. Probá de nuevo.');
      setDescription(''); setPhotoBase64(null); onSubmitted();
      const code: string | undefined = data.incident?.trackingCode;
      if (code) { saveMyReport({ code, type, at: new Date().toISOString() }); setSentCode(code); } else onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el reporte. Probá de nuevo.');
    } finally { setLoading(false); }
  };

  if (sentCode !== null) {
    const closeSent = () => { setSentCode(null); setConfirmedExisting(false); onClose(); };
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="sent-title" className="fixed inset-0 z-50 bg-asfalto/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="ficha bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
          <div className="placa px-5 py-4">
            <p className="text-white/70 text-sm">{type ? LABEL[type] : 'Reporte'}{addressLabel ? `, ${addressLabel}` : ''}</p>
            <h2 id="sent-title" tabIndex={-1} className="outline-none font-sign font-bold text-[28px] leading-tight">{confirmedExisting ? 'Confirmación sumada' : 'Reporte enviado'}</h2>
          </div>
          <div className="p-5 space-y-4">
            <p className="text-[15px] text-asfalto">
              {confirmedExisting
                ? 'Gracias: el reclamo ya tiene un vecino más que lo confirma. Con este número podés ver cuándo lo arreglan:'
                : 'Ya está en el mapa. Guardá este número para ver si lo están arreglando:'}
            </p>
            {sentCode && <p className="font-sign font-bold text-[44px] leading-none tracking-[0.18em] text-asfalto text-center py-2 rounded-xl bg-vereda/60">{sentCode}</p>}
            <p className="text-[13px] text-asfalto-suave">{'También queda guardado en este teléfono, en el menú, en "Mis reportes".'}</p>
            {sentCode && <a href={`/seguimiento?c=${sentCode}`} className="block w-full py-3 rounded-xl bg-asfalto text-white text-center font-bold text-[15px]">{'Ver el estado'}</a>}
            <button onClick={closeSent} className="w-full py-3 rounded-xl bg-vereda text-asfalto font-bold text-[15px]">{'Volver al mapa'}</button>
          </div>
        </div>
      </div>
    );
  }

  if (duplicate) {
    const ago = duplicate.agoMin;
    const agoText = ago < 60 ? `hace ${ago} min` : `hace ${Math.round(ago / 60)} h`;
    return (
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="dup-title" className="fixed inset-0 z-50 bg-asfalto/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <div className="ficha bg-white w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
          <div className="cinta-aviso h-2" aria-hidden="true" />
          <div className="p-5 space-y-4">
            <h2 id="dup-title" tabIndex={-1} className="outline-none font-sign font-bold text-[28px] leading-tight text-asfalto">{'Ya lo reportaron'}</h2>
            <div className="rounded-xl bg-vereda/60 px-4 py-3">
              <p className="font-bold text-[16px] text-asfalto">{LABEL[duplicate.type] ?? 'Reporte'}{duplicate.addressLabel ? `, ${duplicate.addressLabel}` : ''}</p>
              <p className="text-[14px] text-asfalto-suave">
                {`Reportado ${agoText}, ${duplicate.confirmations} ${duplicate.confirmations === 1 ? 'vecino lo confirmó' : 'vecinos lo confirmaron'}.`}
              </p>
            </div>
            <p className="text-[15px] text-asfalto">{'Si es lo mismo que ves vos, confirmalo: así el Municipio sabe que sigue pasando, sin reclamos repetidos.'}</p>
            {error && <p role="alert" className="text-[14px] font-semibold text-[#b91c1c]">{error}</p>}
            <button onClick={() => void confirmExisting()} disabled={loading}
              className="w-full h-14 rounded-2xl bg-vial text-asfalto font-sign font-bold text-[22px] ring-1 ring-vial-oscuro/40 disabled:opacity-40">
              {loading ? 'Enviando…' : 'Sí, es lo mismo: confirmarlo'}
            </button>
            <button onClick={() => { setDuplicate(null); void handleSubmit(null, true); }} disabled={loading}
              className="w-full py-3 rounded-xl bg-vereda text-asfalto font-bold text-[15px] disabled:opacity-40">
              {'Es otro problema: enviar igual'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const groups = presetSignal ? GROUPS.filter((g) => g.signal) : GROUPS;

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="report-title" className="fixed inset-0 z-50 bg-asfalto/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <form onSubmit={handleSubmit}
        className="ficha bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white z-10 px-5 pt-4 pb-3 border-b border-vereda flex items-start justify-between gap-3">
          <div>
            <h2 id="report-title" tabIndex={-1} className="outline-none font-sign font-bold text-[28px] leading-tight text-asfalto">{'¿Qué pasa?'}</h2>
            {presetSignal && <p className="text-[13px] text-asfalto-suave">{`Semáforo de ${presetSignal.intersection}`}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="w-10 h-10 -mr-2 rounded-xl text-slate-500 hover:bg-vereda">{'✕'}</button>
        </div>

        <div className="px-5 py-4 space-y-5">
          {groups.map((g) => (
            <fieldset key={g.title} className="space-y-2">
              <legend className="text-[13px] font-semibold text-asfalto-suave mb-2">{g.title}</legend>
              <div className={`grid gap-2 ${g.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {g.options.map((o) => {
                  const on = type === o.type;
                  return (
                    <button key={o.type} type="button" onClick={() => { setType(o.type); setError(null); }} aria-pressed={on}
                      className={`min-h-[84px] p-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 text-center text-[13px] font-bold leading-tight transition-colors
                        ${on ? 'border-asfalto bg-asfalto text-white' : 'border-vereda bg-white text-asfalto hover:border-slate-300'}`}>
                      <svg viewBox="0 0 24 24" className={`w-8 h-8 ${on ? 'text-vial' : 'text-asfalto'}`} aria-hidden="true">{o.icon}</svg>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="rounded-xl border border-vereda p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] text-asfalto">
                <span className="font-bold">{'Dónde: '}</span>
                {coords ? (presetSignal ? 'en el semáforo elegido' : 'donde estás o el punto que marcaste') : <span className="text-[#b91c1c] font-semibold">{'falta marcar el lugar'}</span>}
              </p>
              <button type="button" onClick={onRequestMapPick} className="px-3 py-1.5 rounded-lg bg-vereda text-asfalto text-[13px] font-bold shrink-0">{'Cambiar en el mapa'}</button>
            </div>
            <input type="text" aria-label="Esquina o referencia" placeholder={'Esquina o referencia (ej: Mitre y Alsina)'} value={addressLabel} onChange={(e) => setAddressLabel(e.target.value)}
              className="w-full border border-vereda rounded-lg p-2.5 text-[15px] text-asfalto placeholder:text-slate-500" />
          </div>

          <textarea rows={2} maxLength={400} aria-label="Algo más para contar (opcional)" placeholder={'Algo más para contar (opcional). Ej: la mano a CABA está reducida.'}
            value={description} onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-vereda rounded-xl p-3 text-[15px] text-asfalto placeholder:text-slate-500" />

          {photoBase64 ? (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoBase64} alt="Foto elegida" className="w-20 h-20 object-cover rounded-xl border border-vereda" />
              <button type="button" onClick={() => setPhotoBase64(null)} className="text-[14px] font-semibold text-asfalto underline">{'Quitar la foto'}</button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-dashed border-vereda text-[15px] font-semibold text-asfalto cursor-pointer hover:border-slate-300">
              <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" {...stroke} /><circle cx="12" cy="13" r="3.5" {...stroke} /></svg>
              {'Agregar una foto (opcional)'}
              <input type="file" accept="image/*" capture="environment" onChange={(e) => handleFile(e.target.files?.[0])} className="sr-only" />
            </label>
          )}

          {error && <p role="alert" className="text-[14px] font-semibold text-[#b91c1c]">{error}</p>}
          <button type="submit" disabled={loading || !type}
            className="w-full h-14 rounded-2xl bg-vial text-asfalto font-sign font-bold text-[24px] shadow-lg ring-1 ring-vial-oscuro/40 disabled:opacity-40">
            {loading ? 'Enviando…' : type ? `Enviar: ${LABEL[type].toLowerCase()}` : 'Elegí qué pasa'}
          </button>
          <p className="text-[12px] text-center text-slate-500">
            {'Tu reporte se ve en el mapa: no incluyas datos personales. '}
            <a href="/privacidad" target="_blank" rel="noopener" className="underline font-semibold">{'Privacidad'}</a>
          </p>
        </div>
      </form>
    </div>
  );
}
