'use client';

import { useEffect, useState } from 'react';
import { formatDuration, type SignalHistory } from '@/lib/signal-history';

// Una línea en la ficha del semáforo: cuántas veces falló en los últimos 3 meses y cuánto tardaron en arreglarlo.
export default function SignalHistoryLine({ signalId }: { signalId: string }) {
  const [history, setHistory] = useState<{ id: string; data: SignalHistory } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/signals/${signalId}/history`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SignalHistory | null) => { if (!cancelled && data) setHistory({ id: signalId, data }); })
      .catch(() => { /* sin conexión: la ficha se muestra igual, sin historial */ });
    return () => { cancelled = true; };
  }, [signalId]);

  const h = history?.id === signalId ? history.data : null;
  if (!h) return <p className="text-[13px] text-slate-500">{'Cargando historial…'}</p>;

  if (h.failures === 0) {
    return <p className="text-[13px] text-[#15803d] font-semibold">{'Sin fallas reportadas en los últimos 3 meses'}</p>;
  }
  const last = new Date(h.lastFailureAt!).toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', day: 'numeric', month: 'numeric' });
  return (
    <p className="text-[13px] text-asfalto">
      <span className="font-bold">{h.failures === 1 ? 'Falló 1 vez' : `Falló ${h.failures} veces`}</span>
      {` en los últimos 3 meses, la última el ${last}.`}
      {h.typicalFixHours !== null && ` Suelen arreglarlo en ${formatDuration(h.typicalFixHours)}.`}
    </p>
  );
}
