import { describe, expect, it } from 'vitest';
import { COVERAGE_BOUNDS, PARTIDOS, boundsOf, initialBounds, isInCoverage } from '@/lib/coverage';

describe('vista inicial del mapa', () => {
  it('sin partido recordado abre mostrando toda la zona', () => {
    expect(initialBounds()).toEqual(COVERAGE_BOUNDS);
    for (const p of PARTIDOS) for (const [lng, lat] of p.ring) {
      expect(lng).toBeGreaterThanOrEqual(COVERAGE_BOUNDS[0][0]);
      expect(lat).toBeGreaterThanOrEqual(COVERAGE_BOUNDS[0][1]);
      expect(lng).toBeLessThanOrEqual(COVERAGE_BOUNDS[1][0]);
      expect(lat).toBeLessThanOrEqual(COVERAGE_BOUNDS[1][1]);
    }
  });
  it('el recuadro de cada partido contiene su centro', () => {
    for (const p of PARTIDOS) {
      const [[w, s], [e, n]] = boundsOf(p.ring);
      expect(w).toBeLessThan(e);
      expect(s).toBeLessThan(n);
    }
    expect(isInCoverage(-58.3656, -34.6627)).toBe(true);
  });
});
