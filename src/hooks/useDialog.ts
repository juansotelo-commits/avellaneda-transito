'use client';

import { useEffect, type RefObject } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accesibilidad de ventanas y fichas:
 * - Al abrir, lleva el foco adentro (al título si tiene tabIndex=-1, si no al primer control).
 * - Escape cierra.
 * - trap: Tab no se escapa a lo que quedó detrás (solo en ventanas que tapan la pantalla).
 * - Al cerrar, devuelve el foco a lo que lo tenía antes (por ejemplo, el botón que la abrió).
 * - focusKey: si cambia (otra pantalla dentro de la misma ventana), el foco vuelve al título nuevo.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, { open, onClose, trap = true, focusKey = '' }: { open: boolean; onClose: () => void; trap?: boolean; focusKey?: string }) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const target = el?.querySelector<HTMLElement>('[data-autofocus], [tabindex="-1"]') ?? el?.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (!trap || e.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true });
    };
    // onClose cambia en cada render; el efecto solo debe correr al abrir y cerrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ref, trap, focusKey]);
}
