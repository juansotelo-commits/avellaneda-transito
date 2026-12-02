import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { BARRIOS } from '@/lib/barrios';
import { COVERAGE_LABEL, PARTIDOS, partidoAt } from '@/lib/coverage';
import { AVELLANEDA_CORRIDORS } from '@/lib/avellaneda-network';
import { OSM_SIGNALS } from '@/lib/osm-signals';
import { OSM_SIGNALS_ZS } from '@/lib/osm-signals-zs';
import { OSM_SIGNALS_LZ } from '@/lib/osm-signals-lz';
import { OSM_SIGNALS_AB } from '@/lib/osm-signals-ab';
import { OSM_SIGNALS_FV } from '@/lib/osm-signals-fv';

export const metadata: Metadata = {
  title: `${BRAND.shortName} para municipios`,
  description: 'Reportes de vecinos, semáforos, cortes y tablero de gestión para el área de tránsito de tu municipio.',
};

// Presentación para funcionarios: qué es, qué resuelve y cómo empezar con un piloto.
const forNeighbors = [
  ['\u{1F6A6}', 'Semáforos', 'Mapa de todos los semáforos. Si uno no anda, el vecino lo reporta en un minuto, con foto y ubicación exacta.'],
  ['⛔', 'Cortes y obras', 'Los cortes que carga el Municipio aparecen en el mapa a la hora de inicio y se cierran solos al terminar.'],
  ['\u{1F4E1}', 'Tránsito en vivo', 'Demoras, accidentes y calles cortadas en tiempo real, con datos de TomTom.'],
  ['⭐', 'Mi zona', 'Cada vecino guarda su casa o su trabajo y al abrir la app ve si hay problemas cerca.'],
  ['\u{1F4F1}', 'Sin descargas', 'Funciona en cualquier celular desde el navegador y se instala como app, sin pasar por la tienda.'],
] as const;

const forMunicipality = [
  ['Bandeja de reclamos', 'Cada reporte entra con su ubicación y foto. Se asigna a un área (Tránsito, Semaforización, Defensa Civil…) y pasa por Nuevo → Asignado → En reparación → Resuelto, con notas internas.'],
  ['El vecino ve el avance', 'Cada reporte tiene un número de seguimiento. El vecino ve cuándo se asignó y cuándo se resolvió, sin llamar ni reclamar de nuevo.'],
  ['Tablero con números', 'Reportes por semana, tiempo típico de resolución por área y semáforos que más fallan. Descarga a Excel.'],
  ['Cortes también en Waze', 'Los cortes que carga el Municipio se publican en un formato que Waze for Cities puede leer, para avisar a los conductores que pasan.'],
  ['Cuentas por empleado', 'Cada empleado tiene su usuario y ve lo de su área. Queda registrado quién hizo cada cambio.'],
  ['Carteles con QR', 'Se imprime un cartel por semáforo: el vecino escanea y reporta ese semáforo directamente.'],
] as const;

// Lo que ya está cargado y funcionando, contado desde los datos de la app.
const allSignals = [...OSM_SIGNALS, ...OSM_SIGNALS_ZS, ...OSM_SIGNALS_LZ, ...OSM_SIGNALS_AB, ...OSM_SIGNALS_FV];
const coverage = PARTIDOS.map((p) => ({
  name: p.name,
  signals: allSignals.filter((s) => partidoAt(s.lng, s.lat)?.name === p.name).length,
  barrios: BARRIOS.filter((b) => b.partido === p.name).map((b) => b.name.replace(/ \(.*\)$/, '')),
}));
const roundDown = (n: number) => Math.floor(n / 50) * 50;

const steps = [
  ['1', 'Piloto de 1 o 2 meses', 'En una zona acotada (por ejemplo, el centro o un corredor principal), sin costo.'],
  ['2', 'Carga inicial', 'Semáforos, avenidas y localidades ya están cargados desde datos abiertos; el área de Tránsito los revisa y marca su estado.'],
  ['3', 'Difusión', 'Redes del Municipio y carteles con QR en los semáforos de la zona.'],
  ['4', 'Medición', 'Se compara cuánto tardaba una reparación antes y durante el piloto.'],
] as const;

export default function MunicipiosPage() {
  return (
    <main className="min-h-dvh bg-white text-slate-900">
      <section className="bg-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-5 py-14 sm:py-20 space-y-5">
          <p className="text-xs font-black uppercase tracking-widest text-amber-400">{'Para municipios'}</p>
          <h1 className="text-4xl sm:text-5xl font-black leading-tight">{`${BRAND.shortName}: ${BRAND.tagline.toLowerCase()}, en el mapa y en tiempo real`}</h1>
          <p className="text-lg text-slate-300 max-w-2xl">
            {'Los vecinos reportan semáforos apagados, cortes y problemas de tránsito con su ubicación exacta. El Municipio los recibe ordenados por área, los resuelve y el vecino ve el avance.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/" className="px-5 py-3 rounded-xl bg-amber-400 text-slate-900 font-black">{`Ver ${BRAND.name} funcionando`}</Link>
            {BRAND.contactEmail && (
              <a href={`mailto:${BRAND.contactEmail}?subject=${encodeURIComponent(`${BRAND.shortName} para mi municipio`)}`}
                className="px-5 py-3 rounded-xl border border-slate-500 font-black">{'Pedir una demo'}</a>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-5 py-12 space-y-6">
        <div className="space-y-2">
          <h2 className="text-2xl font-black">{`Ya funciona en ${COVERAGE_LABEL}`}</h2>
          <p className="text-slate-700 max-w-3xl leading-relaxed">
            {`Más de ${roundDown(allSignals.length)} semáforos, ${AVELLANEDA_CORRIDORS.length} avenidas y puentes con su estado en vivo y ${BARRIOS.length} localidades con su propio resumen. Sumar otro partido lleva días, no meses: los datos de base salen de fuentes abiertas.`}
          </p>
        </div>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coverage.map((p) => (
            <li key={p.name} className="rounded-2xl border p-5 space-y-2">
              <h3 className="font-black text-lg">{p.name}</h3>
              <p className="text-sm font-bold text-slate-800">{`${p.signals} semáforos cargados`}</p>
              <p className="text-sm text-slate-600 leading-relaxed">{p.barrios.join(', ')}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="max-w-4xl mx-auto px-5 pb-12 space-y-4">
        <h2 className="text-2xl font-black">{'El problema'}</h2>
        <p className="text-slate-700 max-w-3xl leading-relaxed">
          {'Hoy un semáforo apagado llega al Municipio por teléfono, por redes o por WhatsApp, muchas veces sin la esquina exacta y repetido por varios vecinos. Nadie sabe cuánto se tardó en arreglarlo, y el vecino no se entera si alguien lo atendió. Mientras tanto, los cortes programados se comunican en posteos que pocos ven a tiempo.'}
        </p>
      </section>

      <section className="bg-slate-50">
        <div className="max-w-4xl mx-auto px-5 py-12 space-y-6">
          <h2 className="text-2xl font-black">{'Para los vecinos'}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {forNeighbors.map(([icon, title, text]) => (
              <div key={title} className="bg-white rounded-2xl border p-5 space-y-1">
                <p className="text-2xl" aria-hidden="true">{icon}</p>
                <h3 className="font-black">{title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-5 py-12 space-y-6">
        <h2 className="text-2xl font-black">{'Para el Municipio'}</h2>
        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5">
          {forMunicipality.map(([title, text]) => (
            <div key={title} className="space-y-1 border-l-4 border-amber-400 pl-4">
              <h3 className="font-black">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="max-w-4xl mx-auto px-5 py-12 space-y-6">
          <h2 className="text-2xl font-black">{'Cómo empezar'}</h2>
          <ol className="grid sm:grid-cols-4 gap-4">
            {steps.map(([n, title, text]) => (
              <li key={n} className="bg-white rounded-2xl border p-5 space-y-2">
                <p className="w-8 h-8 rounded-full bg-slate-900 text-white font-black flex items-center justify-center">{n}</p>
                <h3 className="font-black leading-tight">{title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-5 py-12 space-y-3">
        <h2 className="text-2xl font-black">{'Datos y privacidad'}</h2>
        <p className="text-slate-700 max-w-3xl leading-relaxed">
          {'No se pide nombre, email ni cuenta para reportar. La ubicación del vecino se usa solo en su teléfono. Los datos de reportes son del Municipio y se pueden descargar en cualquier momento. '}
          <Link href="/privacidad" className="underline font-bold">{'Ver la política de privacidad'}</Link>.
        </p>
      </section>

      <footer className="border-t">
        <div className="max-w-4xl mx-auto px-5 py-6 text-xs text-slate-500 flex flex-wrap justify-between gap-2">
          <span>{`${BRAND.shortName} · ${BRAND.tagline}`}</span>
          {BRAND.contactEmail && <a href={`mailto:${BRAND.contactEmail}`} className="underline">{BRAND.contactEmail}</a>}
        </div>
      </footer>
    </main>
  );
}
