import { describe, expect, it } from 'vitest';
import { computeAvellanedaAhora } from '@/lib/avellaneda-status';
import type { LiveIncidentDTO } from '@/types/traffic';

// Un punto dentro de Quilmes, lejos de las avenidas cargadas.
const P: [number, number] = [-58.2905, -34.7395];
let n = 0;
const live = (kind: LiveIncidentDTO['kind'], severity: 1 | 2 | 3, delayMinutes: number, lengthMeters: number): LiveIncidentDTO => ({
  id: `t${n++}`, kind, severity, description: '', from: null, to: null, delayMinutes, lengthMeters, startTime: null,
  geometry: { type: 'Point', coordinates: P },
});

describe('estado general', () => {
  it('muchos tramos lentos cortos (hora pico normal) no son "crítico"', () => {
    const r = computeAvellanedaAhora([], [], Array.from({ length: 17 }, () => live('EMBOTELLAMIENTO', 3, 4, 300)));
    expect(r.status).toBe('MODERADO');
  });
  it('dos embotellamientos largos o con mucha demora: complicado', () => {
    const r = computeAvellanedaAhora([], [], [live('EMBOTELLAMIENTO', 3, 12, 400), live('EMBOTELLAMIENTO', 3, 3, 1500)]);
    expect(r.status).toBe('COMPLICADO');
  });
  it('cinco accidentes: crítico, y se nombran en el resumen', () => {
    const r = computeAvellanedaAhora([], [], Array.from({ length: 5 }, () => live('ACCIDENTE', 3, 0, 0)));
    expect(r.status).toBe('CRITICO');
    expect(r.summary).toContain('5 accidentes');
  });
});

describe('estado general sin tránsito en vivo', () => {
  it('sin datos en vivo y sin reportes no dice "circulación normal"', () => {
    const r = computeAvellanedaAhora([], [], null);
    expect(r.status).toBe('SIN_DATOS');
    expect(r.summary).toContain('No pudimos actualizar el tránsito en vivo');
  });
  it('con datos en vivo y sin problemas, circulación normal', () => {
    expect(computeAvellanedaAhora([], [], []).status).toBe('NORMAL');
  });
});
