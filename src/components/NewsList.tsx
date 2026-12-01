'use client';

import { useRef } from 'react';
import { useDialog } from '@/hooks/useDialog';
import { liveIncidentInAvellaneda } from '@/lib/avellaneda-area';
import { INCIDENT_LABELS, LIVE_KIND_LABELS, type IncidentDTO, type LiveIncidentDTO, type SignalDTO } from '@/types/traffic';

// Lista de novedades: lo mismo que muestra el mapa, en texto. Es la forma de usar la app con lector
// de pantalla o con teclado (el mapa no se puede recorrer así), y también sirve para leer todo de un vistazo.

const SIGNAL_TEXT: Record<string, string> = { APAGADO: 'Semáforo apagado', TILDADO: 'Semáforo tildado', IRREGULAR: 'Semáforo con fallas' };
const time = (iso: string) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' });

interface Props {
  open: boolean; onClose: () => void;
  incidents: IncidentDTO[]; signals: SignalDTO[]; live: LiveIncidentDTO[];
  onSelectIncident: (i: IncidentDTO) => void; onSelectSignal: (s: SignalDTO) => void;
  onFocus: (c: { lat: number; lng: number }) => void;
}

export default function NewsList({ open, onClose, incidents, signals, live, onSelectIncident, onSelectSignal, onFocus }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, { open, onClose });
  if (!open) return null;

  const broken = signals.filter((s) => SIGNAL_TEXT[s.status]);
  const liveHere = live.filter(liveIncidentInAvellaneda);
  const total = incidents.length + broken.length + liveHere.length;
  const Item = ({ title, detail, onClick }: { title: string; detail: string; onClick: () => void }) => (
    <li>
      <button onClick={() => { onClick(); onClose(); }} className="w-full text-left px-4 py-3 border-b border-vereda hover:bg-vereda/40">
        <span className="block font-bold text-[15px] text-asfalto">{title}</span>
        <span className="block text-[13px] text-asfalto-suave">{detail}</span>
      </button>
    </li>
  );

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="news-title"
      className="fixed inset-0 z-50 bg-asfalto/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="ficha bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl max-h-[85vh] flex flex-col shadow-2xl">
        <div className="px-5 pt-4 pb-3 border-b border-vereda flex items-start justify-between gap-3">
          <div>
            <h2 id="news-title" tabIndex={-1} className="outline-none font-sign font-bold text-[28px] leading-tight text-asfalto">{'Novedades'}</h2>
            <p className="text-[13px] text-asfalto-suave">{total ? `${total} en el mapa ahora. Tocá una para verla.` : 'No hay cortes, demoras ni semáforos con falla ahora.'}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="w-10 h-10 -mr-2 rounded-xl text-slate-500 hover:bg-vereda">{'\u2715'}</button>
        </div>
        <div className="overflow-y-auto">
          {incidents.length > 0 && (
            <section aria-labelledby="news-reports">
              <h3 id="news-reports" className="px-4 pt-3 pb-1 text-[13px] font-bold text-asfalto-suave">{'Cortes y reportes'}</h3>
              <ul>{incidents.map((i) => (
                <Item key={i.id} title={INCIDENT_LABELS[i.type]}
                  detail={`${i.addressLabel ?? 'Sin dirección'}, ${i.sourceType === 'ADMIN' ? 'informado por el Municipio' : 'reporte de vecinos'} a las ${time(i.lastActivityAt)}`}
                  onClick={() => onSelectIncident(i)} />
              ))}</ul>
            </section>
          )}
          {liveHere.length > 0 && (
            <section aria-labelledby="news-live">
              <h3 id="news-live" className="px-4 pt-3 pb-1 text-[13px] font-bold text-asfalto-suave">{'Tránsito en vivo'}</h3>
              <ul>{liveHere.map((l) => {
                const p = l.geometry.type === 'Point' ? l.geometry.coordinates : l.geometry.coordinates[Math.floor(l.geometry.coordinates.length / 2)];
                const where = [l.from, l.to].filter(Boolean).join(' hasta ');
                const delay = l.delayMinutes ? `, ${Math.round(l.delayMinutes)} min de demora` : '';
                return <Item key={l.id} title={LIVE_KIND_LABELS[l.kind]} detail={`${where || l.description}${delay}`} onClick={() => onFocus({ lat: p[1], lng: p[0] })} />;
              })}</ul>
            </section>
          )}
          {broken.length > 0 && (
            <section aria-labelledby="news-signals">
              <h3 id="news-signals" className="px-4 pt-3 pb-1 text-[13px] font-bold text-asfalto-suave">{'Semáforos con falla'}</h3>
              <ul>{broken.map((s) => <Item key={s.id} title={SIGNAL_TEXT[s.status]} detail={s.intersection} onClick={() => onSelectSignal(s)} />)}</ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
