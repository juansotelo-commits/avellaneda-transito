'use client';

import { useEffect, useRef, useState } from 'react';
import { useDialog } from '@/hooks/useDialog';
import type { CabaAnalysisResult } from '@/lib/caba-router';

export default function CabaRouteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [origin, setOrigin] = useState('avellaneda-centro');
  const [destination, setDestination] = useState('centro');
  const [result, setResult] = useState<CabaAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) setLoading(true); });
    fetch(`/api/routes/caba?origin=${origin}&destination=${destination}`)
      .then((r) => r.json()).then((d) => { if (!cancelled) setResult(d); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [open, origin, destination]);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, { open, onClose });

  if (!open) return null;

  const selectCls = 'w-full mt-1 border border-vereda rounded-xl p-3 text-[15px] font-semibold text-asfalto bg-white';
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="caba-title" className="fixed inset-0 z-50 bg-asfalto/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="ficha bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white z-10 px-5 pt-4 pb-3 border-b border-vereda flex items-start justify-between gap-3">
          <h2 id="caba-title" tabIndex={-1} className="outline-none font-sign font-bold text-[28px] leading-tight text-asfalto">{'Ir a CABA'}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="w-10 h-10 -mr-2 rounded-xl text-slate-500 hover:bg-vereda">{'\u2715'}</button>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-[13px] font-semibold text-asfalto-suave">
              {'Salgo desde'}
              <select value={origin} onChange={(e) => setOrigin(e.target.value)} className={selectCls}>
                <optgroup label="Avellaneda">
                  <option value="avellaneda-centro">Avellaneda Centro / Crucecita</option>
                  <option value="pineyro">{'Pi\u00f1eyro / Gerli'}</option>
                  <option value="dock-sud">Dock Sud / Isla Maciel</option>
                  <option value="sarandi">{'Sarand\u00ed'}</option>
                  <option value="villa-dominico">{'Villa Dom\u00ednico'}</option>
                  <option value="wilde">Wilde</option>
                </optgroup>
                <optgroup label="Lanús">
                  <option value="lanus-este">{'Lan\u00fas Este'}</option>
                  <option value="lanus-oeste">{'Lan\u00fas Oeste'}</option>
                  <option value="valentin-alsina">{'Valent\u00edn Alsina'}</option>
                  <option value="remedios-escalada">Remedios de Escalada</option>
                </optgroup>
                <optgroup label="Quilmes">
                  <option value="quilmes-centro">Quilmes Centro</option>
                  <option value="bernal">Bernal</option>
                  <option value="ezpeleta">Ezpeleta</option>
                  <option value="solano">{'San Francisco Solano'}</option>
                </optgroup>
                <optgroup label="Lomas de Zamora">
                  <option value="lomas-centro">Lomas Centro</option>
                  <option value="banfield">Banfield</option>
                  <option value="temperley">Temperley</option>
                  <option value="villa-fiorito">Villa Fiorito / Budge</option>
                </optgroup>
                <optgroup label="Almirante Brown">
                  <option value="adrogue">{'Adrogu\u00e9 / Jos\u00e9 M\u00e1rmol'}</option>
                  <option value="burzaco">Burzaco / Claypole</option>
                  <option value="longchamps">Longchamps / Glew</option>
                </optgroup>
                <optgroup label="Berazategui">
                  <option value="berazategui-centro">Berazategui Centro</option>
                  <option value="ranelagh">Ranelagh / Sourigues</option>
                  <option value="hudson">{'Hudson / Pl\u00e1tanos'}</option>
                </optgroup>
                <optgroup label="Florencio Varela">
                  <option value="varela-centro">Varela Centro</option>
                  <option value="zeballos">Zeballos / Villa Vatteone</option>
                  <option value="bosques">Bosques / Ingeniero Allan</option>
                </optgroup>
              </select>
            </label>
            <label className="block text-[13px] font-semibold text-asfalto-suave">
              {'Voy a'}
              <select value={destination} onChange={(e) => setDestination(e.target.value)} className={selectCls}>
                <option value="centro">Microcentro / Obelisco</option>
                <option value="puerto-madero">Puerto Madero / Retiro</option>
                <option value="la-boca">La Boca</option>
                <option value="barracas">Barracas</option>
                <option value="constitucion">{'Constituci\u00f3n'}</option>
                <option value="oeste">Au. 25 de Mayo / Oeste</option>
              </select>
            </label>
          </div>
          {loading && <p role="status" className="text-[14px] text-asfalto-suave">{'Mirando cortes y demoras\u2026'}</p>}
          {result && (
            <div className="space-y-3" aria-live="polite">
              {result.alertBanner && (
                <div className="rounded-xl overflow-hidden border border-vial-oscuro/40">
                  <div className="cinta-aviso h-2" aria-hidden="true" />
                  <p className="p-3 text-[14px] font-semibold text-asfalto">{result.alertBanner}</p>
                </div>
              )}
              <div className="rounded-2xl overflow-hidden border border-vereda">
                <div className="placa px-4 py-3">
                  <p className="text-[13px] text-white/70">{'Te conviene ir por'}</p>
                  <p className="font-sign font-bold text-[22px] leading-tight">{result.recommendedRoute}</p>
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="text-[15px] font-bold text-asfalto">{result.trafficStatusLabel}</p>
                  <p className="text-[14px] text-asfalto-suave leading-snug">{result.reason}</p>
                </div>
              </div>
              {result.alternativeRoute && (
              <div className="rounded-2xl border border-vereda p-4 space-y-1">
                <p className="text-[13px] text-asfalto-suave">{'Si no, por'}</p>
                <p className="text-[16px] font-bold text-asfalto">{result.alternativeRoute}</p>
                <p className="text-[13px] text-asfalto-suave">{result.alternativeStatusLabel}</p>
              </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
