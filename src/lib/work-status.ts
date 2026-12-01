// Estados de la bandeja de reclamos y cómo se le muestran al vecino.

export const WORK_STATUSES = ['NUEVO', 'ASIGNADO', 'EN_REPARACION', 'RESUELTO', 'DESCARTADO'] as const;
export type WorkStatus = (typeof WORK_STATUSES)[number];

export const WORK_STATUS_LABEL: Record<WorkStatus, string> = {
  NUEVO: 'Nuevo', ASIGNADO: 'Asignado', EN_REPARACION: 'En reparación', RESUELTO: 'Resuelto', DESCARTADO: 'Descartado',
};

// Lo que ve el vecino en la página de seguimiento.
export const WORK_STATUS_PUBLIC: Record<WorkStatus, { title: string; detail: string }> = {
  NUEVO: { title: 'Recibido', detail: 'Tu reporte llegó y está a la espera de que lo revisen.' },
  ASIGNADO: { title: 'Asignado', detail: 'El área responsable ya tiene tu reporte.' },
  EN_REPARACION: { title: 'En reparación', detail: 'Están trabajando en el problema.' },
  RESUELTO: { title: 'Resuelto', detail: 'El problema figura como solucionado. ¡Gracias por avisar!' },
  DESCARTADO: { title: 'Cerrado', detail: 'El reporte se cerró sin cambios (por ejemplo, porque ya estaba informado o no se pudo verificar).' },
};

export const AREAS = ['Tránsito', 'Semaforización', 'Defensa Civil', 'Obras Públicas', 'Alumbrado'] as const;

export function isWorkStatus(v: unknown): v is WorkStatus {
  return typeof v === 'string' && (WORK_STATUSES as readonly string[]).includes(v);
}

// El estado que se muestra: si el reporte se cerró por votos de vecinos o por vencimiento, cuenta como resuelto.
export function effectiveWorkStatus(r: { workStatus: string; status: string }): WorkStatus {
  if (isWorkStatus(r.workStatus) && r.workStatus !== 'NUEVO') return r.workStatus;
  return r.status === 'RESUELTO' ? 'RESUELTO' : 'NUEVO';
}

// Código corto sin letras que se confunden (0/O, 1/I/L).
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function newTrackingCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}
