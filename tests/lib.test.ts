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

describe('historial del semáforo', async () => {
  const { computeSignalHistory, formatDuration } = await import('@/lib/signal-history');
  const now = new Date('2026-12-01T12:00:00Z');
  const h = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * 3600_000);

  it('sin reportes: ninguna falla', () => {
    expect(computeSignalHistory([], now)).toMatchObject({ failures: 0, lastFailureAt: null, typicalFixHours: null, openNow: false });
  });
  it('varios reportes de la misma falla cuentan como una, y calcula el tiempo de arreglo', () => {
    const out = computeSignalHistory([
      { type: 'SEMAFORO_APAGADO', reportedAt: h(100), resolvedAt: h(96) },
      { type: 'SEMAFORO_APAGADO', reportedAt: h(99), resolvedAt: null },
      { type: 'SEMAFORO_TILDADO', reportedAt: h(50), resolvedAt: h(40) },
      { type: 'ACCIDENTE', reportedAt: h(10), resolvedAt: null },
    ], now);
    expect(out.failures).toBe(2);
    expect(out.typicalFixHours).toBe(7);
    expect(out.openNow).toBe(false);
  });
  it('marca si la última falla sigue sin arreglarse y descarta lo de hace más de 90 días', () => {
    const out = computeSignalHistory([
      { type: 'SEMAFORO_APAGADO', reportedAt: h(24 * 120), resolvedAt: h(24 * 119) },
      { type: 'SEMAFORO_IRREGULAR', reportedAt: h(3), resolvedAt: null },
    ], now);
    expect(out.failures).toBe(1);
    expect(out.openNow).toBe(true);
  });
  it('escribe las duraciones en palabras simples', () => {
    expect(formatDuration(0.5)).toBe('30 min');
    expect(formatDuration(5.2)).toBe('5 h');
    expect(formatDuration(72)).toBe('3 días');
  });
});

describe('Ir a CABA', async () => {
  const { analyzeRoutesToCaba, CABA_ROUTES } = await import('@/lib/caba-router');
  const { AVELLANEDA_CORRIDORS } = await import('@/lib/avellaneda-network');
  const codes = new Set(AVELLANEDA_CORRIDORS.map((c) => c.code));
  const mitre = AVELLANEDA_CORRIDORS.find((c) => c.code === 'AV_MITRE')!.coordinates;
  const midMitre = mitre[Math.floor(mitre.length / 2)];
  const jam = (over: Record<string, unknown> = {}) => ({
    id: 'tt1', kind: 'EMBOTELLAMIENTO', severity: 3, description: 'Tránsito detenido', from: null, to: null,
    delayMinutes: 15, lengthMeters: 800, startTime: null, geometry: { type: 'Point', coordinates: midMitre }, ...over,
  }) as never;

  it('todas las rutas usan avenidas y puentes que existen en el mapa', () => {
    for (const r of CABA_ROUTES) for (const c of r.corridorCodes) expect(codes.has(c), `${r.id}: ${c}`).toBe(true);
  });
  it('con tránsito en vivo y sin problemas, dice que circula normal', () => {
    const out = analyzeRoutesToCaba({ originZone: 'avellaneda-centro', destinationZone: 'centro', incidents: [], signals: [], liveIncidents: [] });
    expect(out.trafficLevel).toBe('NORMAL');
    expect(out.recommendedRoute).toContain('Mitre');
  });
  it('sin datos en vivo ni reportes, avisa que no puede confirmar', () => {
    const out = analyzeRoutesToCaba({ originZone: 'avellaneda-centro', destinationZone: 'centro', incidents: [], signals: [], liveIncidents: null });
    expect(out.trafficLevel).toBe('SIN_DATOS');
  });
  it('si Mitre tiene tránsito parado en vivo, recomienda otra ruta y lo explica', () => {
    const out = analyzeRoutesToCaba({ originZone: 'avellaneda-centro', destinationZone: 'centro', incidents: [], signals: [], liveIncidents: [jam()] });
    expect(out.recommendedRoute).not.toContain('Av. Mitre');
    expect(out.alertBanner).toContain('15 min de demora');
  });
  it('un incidente lejos de la ruta no la afecta', () => {
    const out = analyzeRoutesToCaba({ originZone: 'avellaneda-centro', destinationZone: 'centro', incidents: [], signals: [],
      liveIncidents: [jam({ geometry: { type: 'Point', coordinates: [-58.30, -34.71] } })] });
    expect(out.recommendedRoute).toContain('Mitre');
    expect(out.trafficLevel).toBe('NORMAL');
  });
});

describe('cortes que se repiten', async () => {
  const { currentOccurrence, occurrences, describeRecurrence } = await import('@/lib/recurring');
  const feria = { days: '6', startTime: '08:00', endTime: '14:00', active: true };
  // Sábado 5/12/2026, 10:00 de Argentina = 13:00 UTC.
  const sabado10 = new Date('2026-12-05T13:00:00Z');
  it('está vigente dentro del horario del día elegido', () => {
    const occ = currentOccurrence(feria, sabado10)!;
    expect(occ.start.toISOString()).toBe('2026-12-05T11:00:00.000Z');
    expect(occ.end.toISOString()).toBe('2026-12-05T17:00:00.000Z');
  });
  it('no está vigente fuera de horario ni otro día', () => {
    expect(currentOccurrence(feria, new Date('2026-12-05T18:00:00Z'))).toBeNull();
    expect(currentOccurrence(feria, new Date('2026-12-06T13:00:00Z'))).toBeNull();
    expect(currentOccurrence({ ...feria, active: false }, sabado10)).toBeNull();
  });
  it('un corte que cruza la medianoche sigue al día siguiente', () => {
    const noche = { days: '5', startTime: '22:00', endTime: '02:00', active: true };
    // Sábado 1:00 de Argentina = 04:00 UTC: sigue el corte del viernes.
    expect(currentOccurrence(noche, new Date('2026-12-05T04:00:00Z'))).not.toBeNull();
  });
  it('calcula la próxima vez y lo describe en palabras', () => {
    const next = occurrences(feria, new Date('2026-12-01T12:00:00Z'))[0];
    expect(next.start.toISOString()).toBe('2026-12-05T11:00:00.000Z');
    expect(describeRecurrence({ days: '0,6', startTime: '08:00', endTime: '14:00' })).toBe('Todos los sábados y domingos de 08:00 a 14:00');
  });
});

describe('estado por barrio', async () => {
  const { barrioAt, barrioStatuses, BARRIOS } = await import('@/lib/barrios');
  it('reconoce las localidades de todos los partidos por su ubicación', () => {
    expect(BARRIOS).toHaveLength(67);
    expect(barrioAt(-58.2747, -34.8086)?.name).toBe('San Juan Bautista (Varela centro)');
    expect(barrioAt(-58.3925, -34.7445)?.name).toBe('Banfield');
    expect(barrioAt(-58.3887, -34.7751)?.name).toBe('Temperley');
    expect(barrioAt(-58.375, -34.712)?.name).toBe('Lanús Este');
    expect(barrioAt(-58.396, -34.706)?.name).toBe('Lanús Oeste');
    expect(barrioAt(-58.2540, -34.7240)?.name).toBe('Quilmes');
    expect(barrioAt(-58.2780, -34.7120)?.partido).toBe('Quilmes');
    expect(barrioAt(-58.3146, -34.6984)?.name).toBe('Wilde');
    expect(barrioAt(-58.3471, -34.6522)?.name).toBe('Dock Sud');
    expect(barrioAt(-58.3463, -34.6808)?.name).toBe('Sarandí');
    expect(barrioAt(-58.3883, -34.6697)?.name).toBe('Piñeyro');
    expect(barrioAt(-58.50, -34.60)).toBeNull();
  });
  it('un corte complica solo su barrio', () => {
    const cut = { id: 'c1', corridorCode: null, signalId: null, type: 'CALLE_CORTADA', severity: 3, description: null, photoUrl: null,
      lat: -34.6984, lng: -58.3146, addressLabel: null, status: 'VERIFICADO', sourceType: 'ADMIN', confirmations: 1, resolutions: 0,
      reliability: 1, reportedAt: '', lastActivityAt: '' } as never;
    const out = barrioStatuses({ incidents: [cut], signals: [], live: [] });
    expect(out.find((b) => b.name === 'Wilde')).toMatchObject({ level: 'COMPLICADO', summary: '1 corte' });
    expect(out.filter((b) => b.level === 'NORMAL')).toHaveLength(66);
  });
});

describe('estado por barrio: solo lo que pasa dentro del partido', async () => {
  const { barrioStatuses } = await import('@/lib/barrios');
  it('un corte del lado de Lanús no cuenta para ningún barrio', () => {
    const corteLanus = { id: 'x', kind: 'CORTE', severity: 3, description: '', from: null, to: null, delayMinutes: null, lengthMeters: null,
      startTime: null, geometry: { type: 'LineString', coordinates: [[-58.3856, -34.685], [-58.3848, -34.6844]] } } as never;
    const out = barrioStatuses({ incidents: [], signals: [], live: [corteLanus] });
    expect(out.every((b) => b.level === 'NORMAL')).toBe(true);
  });
});

describe('estado por barrio: huecos entre localidades', async () => {
  const { assignBarrio } = await import('@/lib/barrios');
  const { isInAvellaneda } = await import('@/lib/avellaneda-area');
  it('todo punto del partido tiene una localidad asignada', () => {
    let checked = 0;
    for (let lat = -34.72; lat <= -34.63; lat += 0.004) {
      for (let lng = -58.41; lng <= -58.29; lng += 0.004) {
        if (!isInAvellaneda(lng, lat)) continue;
        checked++;
        expect(assignBarrio(lng, lat)).not.toBeNull();
      }
    }
    expect(checked).toBeGreaterThan(100);
  });
});

describe('zona cubierta', async () => {
  const { isInCoverage, partidoAt, COVERAGE_LABEL, inCoverageBox } = await import('@/lib/coverage');
  it('cubre los siete partidos, y nada más', () => {
    expect(COVERAGE_LABEL).toBe('Avellaneda, Lanús, Quilmes, Lomas de Zamora, Almirante Brown, Berazategui y Florencio Varela');
    expect(partidoAt(-58.4013, -34.7609)?.name).toBe('Lomas de Zamora');
    expect(partidoAt(-58.3890, -34.8000)?.name).toBe('Almirante Brown'); // Adrogué
    expect(partidoAt(-58.3628, -34.6648)?.name).toBe('Avellaneda');
    expect(partidoAt(-58.3960, -34.7060)?.name).toBe('Lanús');
    expect(partidoAt(-58.2540, -34.7240)?.name).toBe('Quilmes');
    expect(isInCoverage(-58.3816, -34.6037)).toBe(false); // Obelisco
    expect(partidoAt(-58.2030, -34.7700)?.name).toBe('Berazategui');
    expect(partidoAt(-58.2747, -34.8086)?.name).toBe('Florencio Varela');
    expect(isInCoverage(-58.5200, -34.8200)).toBe(false); // Esteban Echeverría
    expect(inCoverageBox(-58.2540, -34.7240)).toBe(true);
  });
});

describe('Ir a CABA desde Lanús y Quilmes', async () => {
  const { analyzeRoutesToCaba } = await import('@/lib/caba-router');
  const run = (originZone: string, destinationZone: string) =>
    analyzeRoutesToCaba({ originZone, destinationZone, incidents: [], signals: [], liveIncidents: [] });
  it('desde Quilmes recomienda una ruta que sale de Quilmes', () => {
    expect(run('quilmes-centro', 'centro').recommendedRoute).toContain('Calchaquí');
  });
  it('desde Valentín Alsina hacia el oeste recomienda el Puente Alsina', () => {
    expect(run('valentin-alsina', 'oeste').recommendedRoute).toContain('Puente Alsina');
  });
  it('desde Lanús Este hacia el centro recomienda Yrigoyen y el Puente Pueyrredón', () => {
    expect(run('lanus-este', 'centro').recommendedRoute).toContain('Yrigoyen (Lanús)');
  });
});

describe('Ir a CABA: solo rutas que salen de la zona elegida', async () => {
  const { analyzeRoutesToCaba } = await import('@/lib/caba-router');
  const { AVELLANEDA_CORRIDORS } = await import('@/lib/avellaneda-network');
  const calchaqui = AVELLANEDA_CORRIDORS.find((c) => c.code === 'QL_CALCHAQUI')!.coordinates;
  const p = calchaqui[Math.floor(calchaqui.length / 2)];
  it('aunque la ruta de Quilmes tenga demoras, no manda a cruzar por Dock Sud', () => {
    const jam = { id: 'j', kind: 'EMBOTELLAMIENTO', severity: 3, description: '', from: null, to: null, delayMinutes: 20,
      lengthMeters: 500, startTime: null, geometry: { type: 'Point', coordinates: p } } as never;
    const out = analyzeRoutesToCaba({ originZone: 'quilmes-centro', destinationZone: 'centro', incidents: [], signals: [], liveIncidents: [jam] });
    expect(out.recommendedRoute).not.toContain('Dock Sud');
    expect(out.recommendedRoute).toContain('Camino Gral. Belgrano');
  });
});

describe('estado por barrio: cortes chicos en vivo pesan menos', async () => {
  const { barrioStatuses } = await import('@/lib/barrios');
  const corte = (lng: number, lat: number) => ({ id: `c${lng}`, kind: 'CORTE', severity: 3, description: '', from: null, to: null,
    delayMinutes: null, lengthMeters: null, startTime: null, geometry: { type: 'Point', coordinates: [lng, lat] } }) as never;
  it('un corte de TomTom en una calle chica deja el barrio "con demoras", no crítico', () => {
    // Calle interna de Don Bosco (Quilmes), lejos de las avenidas del mapa.
    const out = barrioStatuses({ incidents: [], signals: [], live: [corte(-58.3050, -34.7040)] });
    expect(out.find((b) => b.name === 'Don Bosco')?.level).toBe('MODERADO');
  });
});

describe('Ir a CABA desde Lomas de Zamora', async () => {
  const { analyzeRoutesToCaba } = await import('@/lib/caba-router');
  const run = (originZone: string, destinationZone: string) =>
    analyzeRoutesToCaba({ originZone, destinationZone, incidents: [], signals: [], liveIncidents: [] }).recommendedRoute;
  it('desde Temperley al centro, por Yrigoyen', () => expect(run('temperley', 'centro')).toContain('Yrigoyen (Lomas)'));
  it('desde Villa Fiorito al oeste, por Camino Negro', () => expect(run('villa-fiorito', 'oeste')).toContain('Camino Negro'));
});

describe('Ir a CABA: sin alternativa repetida', async () => {
  const { analyzeRoutesToCaba } = await import('@/lib/caba-router');
  it('si desde la zona hay una sola ruta, no la ofrece también como alternativa', () => {
    const out = analyzeRoutesToCaba({ originZone: 'temperley', destinationZone: 'centro', incidents: [], signals: [], liveIncidents: [] });
    expect(out.alternativeRoute).toBeNull();
  });
});

describe('Ir a CABA: el destino pesa', async () => {
  const { analyzeRoutesToCaba } = await import('@/lib/caba-router');
  const { AVELLANEDA_CORRIDORS } = await import('@/lib/avellaneda-network');
  const mid = (code: string) => { const c = AVELLANEDA_CORRIDORS.find((x) => x.code === code)!.coordinates; return c[Math.floor(c.length / 2)]; };
  const jam = (code: string, delayMinutes: number) => ({ id: `j-${code}`, kind: 'EMBOTELLAMIENTO', severity: 3, description: '', from: null, to: null,
    delayMinutes, lengthMeters: 400, startTime: null, geometry: { type: 'Point', coordinates: mid(code) } }) as never;
  const cut = (code: string) => ({ id: `c-${code}`, kind: 'CORTE', severity: 3, description: '', from: null, to: null,
    delayMinutes: null, lengthMeters: null, startTime: null, geometry: { type: 'Point', coordinates: mid(code) } }) as never;
  const run = (live: never[]) => analyzeRoutesToCaba({ originZone: 'banfield', destinationZone: 'constitucion', incidents: [], signals: [], liveIncidents: live }).recommendedRoute;
  it('unos minutos más de demora no justifican desviarse por Camino Negro', () => {
    expect(run([jam('LZ_YRIGOYEN', 10), jam('LZ_CAMINO_NEGRO', 5)])).toContain('Yrigoyen (Lomas)');
  });
  it('con Yrigoyen cortada, sí conviene Camino Negro', () => {
    expect(run([cut('LZ_YRIGOYEN')])).toContain('Camino Negro');
  });
});

describe('Ir a CABA desde Almirante Brown y Berazategui', async () => {
  const { analyzeRoutesToCaba } = await import('@/lib/caba-router');
  const run = (originZone: string, destinationZone: string) =>
    analyzeRoutesToCaba({ originZone, destinationZone, incidents: [], signals: [], liveIncidents: [] }).recommendedRoute;
  it('desde Adrogué, por Yrigoyen', () => expect(run('adrogue', 'centro')).toContain('Alte. Brown'));
  it('desde Hudson al centro, por la autopista', () => expect(run('hudson', 'centro')).toContain('La Plata'));
  it('desde Berazategui a Constitución, por Camino Belgrano', () => expect(run('berazategui-centro', 'constitucion')).toContain('Camino Gral. Belgrano'));
});

describe('Ir a CABA desde Florencio Varela', async () => {
  const { analyzeRoutesToCaba } = await import('@/lib/caba-router');
  it('desde Varela centro, por Calchaquí y la autopista', () => {
    const out = analyzeRoutesToCaba({ originZone: 'varela-centro', destinationZone: 'centro', incidents: [], signals: [], liveIncidents: [] });
    expect(out.recommendedRoute).toContain('Calchaquí');
  });
});
