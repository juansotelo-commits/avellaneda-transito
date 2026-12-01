'use client';

import { useEffect, useState } from 'react';

// Cartel "Instalá la app": aparece una sola vez en el celular, con los pasos según el teléfono.
// - Android con Chrome/Edge: botón "Instalar" (usa el aviso de instalación del navegador).
// - iPhone: no hay botón posible; se explican los pasos de "Compartir → Agregar a inicio".
// No aparece si la app ya está instalada (abierta desde el ícono) ni en computadoras.

const DISMISSED_KEY = 'avellaneda_install_dismissed';

type Platform = 'android-prompt' | 'android-manual' | 'ios-safari' | 'ios-chrome' | 'ios-other';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function detectPlatform(): Platform | null {
  const ua = navigator.userAgent;
  // iPadOS se presenta como Mac: se lo reconoce por la pantalla táctil.
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (isIOS) {
    if (/CriOS/.test(ua)) return 'ios-chrome';
    if (/FxiOS|EdgiOS|OPiOS/.test(ua)) return 'ios-other';
    return 'ios-safari';
  }
  if (/Android/.test(ua)) return 'android-manual'; // pasa a 'android-prompt' si el navegador ofrece instalar
  return null;
}

export default function InstallPrompt({ blocked }: { blocked: boolean }) {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try { if (localStorage.getItem(DISMISSED_KEY)) return; } catch { /* sin storage: se muestra */ }
    if (isStandalone()) return;
    const detected = detectPlatform();
    if (!detected) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setPlatform('android-prompt');
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    // Se espera unos segundos, para no tapar el mapa apenas se abre.
    const timer = setTimeout(() => { setPlatform((p) => p ?? detected); setVisible(true); }, 6000);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); clearTimeout(timer); };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try { localStorage.setItem(DISMISSED_KEY, '1'); } catch { /* sin storage */ }
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => null);
    setDeferred(null);
    dismiss();
  };

  if (!visible || blocked || !platform) return null;

  const steps: Record<Exclude<Platform, 'android-prompt'>, string[]> = {
    'ios-safari': ['Tocá el botón Compartir (el cuadrado con la flecha, abajo en el centro).', 'Elegí «Agregar a inicio» y después «Agregar».'],
    'ios-chrome': ['Tocá el botón Compartir (el cuadrado con la flecha, arriba al lado de la dirección).', 'Elegí «Agregar a pantalla de inicio». Si no aparece, tocá «Editar acciones…» al final del menú.'],
    'ios-other': ['Abrí esta página en Safari.', 'Tocá Compartir y elegí «Agregar a inicio».'],
    'android-manual': ['Tocá el menú del navegador (⋮ arriba a la derecha).', 'Elegí «Instalar app» o «Agregar a la pantalla principal».'],
  };

  return (
    <div role="dialog" aria-labelledby="install-title"
      className="ficha absolute bottom-24 inset-x-3 z-40 mx-auto max-w-sm bg-white rounded-2xl shadow-2xl border border-vereda p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="flex flex-col items-center justify-between w-[13px] h-[30px] rounded-[4px] bg-asfalto py-[3px] shrink-0"><span className="w-[7px] h-[7px] rounded-full bg-[#ef4444]" /><span className="w-[7px] h-[7px] rounded-full bg-[#f59e0b]" /><span className="w-[7px] h-[7px] rounded-full bg-[#22c55e]" /></span>
          <h2 id="install-title" className="font-sign font-bold text-asfalto text-xl leading-tight">
            {'Instalá la app en tu celular'}
          </h2>
        </div>
        <button onClick={dismiss} aria-label="Cerrar" className="w-9 h-9 -mr-1 -mt-1 rounded-lg text-slate-500 hover:bg-vereda">{'✕'}</button>
      </div>
      <p className="text-[14px] text-asfalto-suave">{'Queda un ícono en la pantalla de inicio y se abre a pantalla completa, como cualquier app.'}</p>
      {platform === 'android-prompt' ? (
        <button onClick={() => void install()} className="w-full py-3 rounded-xl bg-asfalto text-white font-bold text-[15px]">
          {'Instalar'}
        </button>
      ) : (
        <ol className="list-decimal pl-5 space-y-1 text-[14px] text-asfalto">
          {steps[platform].map((s) => <li key={s}>{s}</li>)}
        </ol>
      )}
      {platform !== 'android-prompt' && (
        <button onClick={dismiss} className="w-full py-2.5 rounded-xl bg-vereda text-asfalto font-bold text-[14px]">{'Entendido'}</button>
      )}
    </div>
  );
}
