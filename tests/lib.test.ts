import { describe, expect, it } from 'vitest';
import { hashPassword, safeEqual, temporaryPassword, verifyPassword } from '@/lib/auth';
import { parseDataUrl } from '@/lib/photos';
import { parseParkingCoordinates } from '@/lib/parking';
import { effectiveWorkStatus, newTrackingCode, WORK_STATUS_PUBLIC } from '@/lib/work-status';
import { cifsTime, closureSubtype, polyline, segmentAround } from '@/lib/waze-feed';
import { issuesNear } from '@/lib/my-places';
import { AVELLANEDA_CORRIDORS } from '@/lib/avellaneda-network';
import type { IncidentDTO, SignalDTO } from '@/types/traffic';

// Pruebas de las funciones que no tocan la base: contraseñas, fotos, tramos, estados, Waze y "Mi zona".

describe('contraseñas y comparaciones', () => {
  it('verifica la contraseña correcta y rechaza la incorrecta', () => {
    const hash = hashPassword('una-clave-larga');
    expect(verifyPassword('una-clave-larga', hash)).toBe(true);
    expect(verifyPassword('una-clave-largA', hash)).toBe(false);
    expect(verifyPassword('una-clave-larga', 'cualquier-cosa')).toBe(false);
  });
  it('cada hash usa una sal distinta', () => {
    expect(hashPassword('igual')).not.toBe(hashPassword('igual'));
  });
  it('la contraseña temporal es legible y no se repite', () => {
    const a = temporaryPassword(), b = temporaryPassword();
    expect(a).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
    expect(a).not.toBe(b);
  });
  it('safeEqual compara bien', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('fotos de reportes', () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  it('acepta imágenes válidas', () => {
    expect(parseDataUrl(png)?.mimeType).toBe('image/png');
    expect(parseDataUrl(png.replace('image/png', 'image/jpg'))?.mimeType).toBe('image/jpeg');
  });
  it('rechaza otros tipos y fotos demasiado grandes', () => {
    expect(parseDataUrl('data:text/html;base64,PGI+')).toBeNull();
    expect(parseDataUrl('javascript:alert(1)')).toBeNull();
    expect(parseDataUrl(`data:image/jpeg;base64,${'A'.repeat(700_000)}`)).toBeNull();
  });
});

describe('tramos de prohibido estacionar', () => {
  it('acepta un tramo válido dentro de Avellaneda', () => {
    expect(parseParkingCoordinates([[-58.3644, -34.6628], [-58.3663, -34.6614]])).toHaveLength(2);
  });
  it('rechaza puntos repetidos, fuera de Avellaneda o datos rotos', () => {
    expect(parseParkingCoordinates([[-58.36, -34.66], [-58.36, -34.66]])).toBeNull();
    expect(parseParkingCoordinates([[-58.5, -34.66], [-58.36, -34.66]])).toBeNull();
    expect(parseParkingCoordinates('x')).toBeNull();
    expect(parseParkingCoordinates([[1]])).toBeNull();
  });
});

describe('estados de reclamos y seguimiento', () => {
  it('un reporte cerrado por vecinos cuenta como resuelto', () => {
    expect(effectiveWorkStatus({ workStatus: 'NUEVO', status: 'RESUELTO' })).toBe('RESUELTO');
    expect(effectiveWorkStatus({ workStatus: 'NUEVO', status: 'ACTIVO' })).toBe('NUEVO');
    expect(effectiveWorkStatus({ workStatus: 'EN_REPARACION', status: 'ACTIVO' })).toBe('EN_REPARACION');
    expect(effectiveWorkStatus({ workStatus: 'cualquiera', status: 'ACTIVO' })).toBe('NUEVO');
  });
  it('el número de seguimiento tiene 6 caracteres sin letras confusas', () => {
    for (let i = 0; i < 200; i++) expect(newTrackingCode()).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
  });
  it('todos los estados tienen un texto para el vecino', () => {
    for (const s of ['NUEVO', 'ASIGNADO', 'EN_REPARACION', 'RESUELTO', 'DESCARTADO'] as const) {
      expect(WORK_STATUS_PUBLIC[s].title.length).toBeGreaterThan(0);
    }
  });
});

describe('feed para Waze', () => {
  const mitre = AVELLANEDA_CORRIDORS.find((c) => c.code === 'AV_MITRE')!;
  it('arma un tramo de ~120 m sobre la avenida alrededor del corte', () => {
    const seg = segmentAround(mitre.coordinates as [number, number][], [-58.36439, -34.66285])!;
    expect(seg.length).toBeGreaterThanOrEqual(3);
    const [a, b] = [seg[0], seg[seg.length - 1]];
    const meters = Math.hypot((a[1] - b[1]) * 111320, (a[0] - b[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180));
    expect(meters).toBeGreaterThan(90);
    expect(meters).toBeLessThan(130);
  });
  it('no arma tramo si el corte no está sobre la avenida', () => {
    expect(segmentAround(mitre.coordinates as [number, number][], [-58.30, -34.70])).toBeNull();
  });
  it('usa latitud primero y la hora de Argentina', () => {
    expect(polyline([[-58.1, -34.2]])).toBe('-34.200000 -58.100000');
    expect(cifsTime(new Date('2026-12-06T11:00:00Z'))).toBe('2026-12-06T08:00:00-03:00');
  });
  it('clasifica el tipo de corte por el motivo', () => {
    expect(closureSubtype('Feria del sábado')).toBe('ROAD_CLOSED_EVENT');
    expect(closureSubtype('Obra de AySA')).toBe('ROAD_CLOSED_CONSTRUCTION');
    expect(closureSubtype('Árbol caído')).toBe('ROAD_CLOSED_HAZARD');
  });
});

describe('Mi zona', () => {
  const place = { lat: -34.6628, lng: -58.3644 };
  const incident = (over: Partial<IncidentDTO>): IncidentDTO => ({
    id: 'i1', corridorCode: null, signalId: null, type: 'CALLE_CORTADA', severity: 2, description: null, photoUrl: null,
    lat: place.lat + 0.002, lng: place.lng, addressLabel: 'Alsina 100', status: 'ACTIVO', sourceType: 'CITIZEN',
    confirmations: 1, resolutions: 0, reliability: 0.5, reportedAt: '', lastActivityAt: '', ...over,
  });
  const signal = (over: Partial<SignalDTO>): SignalDTO => ({
    id: 's1', intersection: 'Mitre y Alsina', corridorCode: null, lat: place.lat, lng: place.lng + 0.001,
    status: 'APAGADO', sourceType: 'CITIZEN', reportCount: 1, lastReportedAt: null, ...over,
  });
  it('avisa cortes y semáforos con falla cerca, ordenados por distancia', () => {
    const out = issuesNear(place, { incidents: [incident({})], signals: [signal({})], live: [] });
    expect(out.map((x) => x.id)).toEqual(['s-s1', 'i-i1']);
  });
  it('no avisa lo que está lejos ni lo que no es un problema', () => {
    const out = issuesNear(place, {
      incidents: [incident({ lat: place.lat + 0.02 }), incident({ id: 'i2', type: 'TRANSITO_INTENSO' })],
      signals: [signal({ status: 'FUNCIONANDO' })], live: [],
    });
    expect(out).toEqual([]);
  });
});
