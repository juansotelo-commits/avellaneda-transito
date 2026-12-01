import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createFakeDb } from './helpers/fake-db';

// Pruebas de las rutas críticas con una base falsa en memoria:
// reportes y límites anti-spam, votos, ingreso al Admin, permisos por área y seguimiento.

let db = createFakeDb();
vi.mock('@/lib/prisma', () => ({ get prisma() { return db; } }));

// Cookies simuladas para la sesión del Admin.
const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined) }),
}));

const { POST: postReport } = await import('@/app/api/reports/route');
const { POST: postVote } = await import('@/app/api/reports/[id]/vote/route');
const { POST: login } = await import('@/app/api/admin/login/route');
const { GET: inboxGet, PATCH: inboxPatch } = await import('@/app/api/admin/inbox/route');
const { POST: postCut } = await import('@/app/api/admin/cuts/route');
const { GET: usersGet, POST: usersPost } = await import('@/app/api/admin/users/route');
const { GET: seguimiento } = await import('@/app/api/seguimiento/route');
const { COOKIE_NAME, hashPassword } = await import('@/lib/auth');

const json = (url: string, body: unknown, ip = '200.1.1.1', method = 'POST') =>
  new NextRequest(`https://app.test${url}`, {
    method, body: JSON.stringify(body), headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
  });
const report = (over: Record<string, unknown> = {}) => ({ type: 'SEMAFORO_APAGADO', lat: -34.6628, lng: -58.3644, ...over });

beforeEach(async () => {
  db = createFakeDb();
  jar.clear();
  await db.municipality.create({ data: { id: 'm1', slug: 'avellaneda' } });
});

async function loginAs(email: string, password: string) {
  const res = await login(json('/api/admin/login', { email, password }));
  const token = res.cookies.get(COOKIE_NAME)?.value;
  if (token) jar.set(COOKIE_NAME, token);
  return res;
}

describe('reportes de vecinos', () => {
  it('crea el reporte con número de seguimiento y sin devolver datos internos', async () => {
    const res = await postReport(json('/api/reports', report()));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.incident.trackingCode).toMatch(/^[2-9A-Z]{6}$/);
    expect(JSON.stringify(body)).not.toContain('reporterIpHash');
    expect(db.incidentReport.rows[0].reporterIpHash).toBeTruthy();
    expect(db.incidentReport.rows[0].reporterIpHash).not.toContain('200.1.1.1');
  });

  it('rechaza ubicaciones fuera de Avellaneda', async () => {
    const res = await postReport(json('/api/reports', report({ lat: -34.5, lng: -58.5 })));
    expect(res.status).toBe(400);
  });

  it('rechaza el mismo problema repetido en el mismo lugar', async () => {
    expect((await postReport(json('/api/reports', report()))).status).toBe(201);
    expect((await postReport(json('/api/reports', report({ lat: -34.6629 })))).status).toBe(409);
    // Otro problema distinto en el mismo lugar sí se acepta.
    expect((await postReport(json('/api/reports', report({ type: 'ACCIDENTE' })))).status).toBe(201);
  });

  it('limita la cantidad de reportes seguidos desde una misma conexión', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await postReport(json('/api/reports', report({ lat: -34.66 - i * 0.005 })));
      expect(res.status).toBe(201);
    }
    expect((await postReport(json('/api/reports', report({ lat: -34.70 })))).status).toBe(429);
    // Desde otra conexión se puede seguir reportando.
    expect((await postReport(json('/api/reports', report({ lat: -34.70 }), '200.9.9.9'))).status).toBe(201);
  });

  it('guarda la foto aparte y el reporte solo tiene el link', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await postReport(json('/api/reports', report({ photoBase64: png })));
    expect(db.reportPhoto.rows).toHaveLength(1);
    expect(db.incidentReport.rows[0].photoUrl).toBe(`/api/photos/${db.reportPhoto.rows[0].id}`);
  });
});

describe('votos', () => {
  it('un dispositivo vota una sola vez y una conexión como mucho 3 veces por reporte', async () => {
    const created = await (await postReport(json('/api/reports', report()))).json();
    const vote = (key: string, ip = '201.0.0.1') =>
      postVote(json(`/api/reports/${created.incident.id}/vote`, { voteType: 'CONFIRM', voterKey: key }, ip), { params: Promise.resolve({ id: created.incident.id }) });
    expect((await vote('dispositivo-1')).status).toBe(200);
    expect((await vote('dispositivo-1')).status).toBe(409);
    expect((await vote('dispositivo-2')).status).toBe(200);
    expect((await vote('dispositivo-3')).status).toBe(200);
    expect((await vote('dispositivo-4')).status).toBe(409);
    expect((await vote('dispositivo-4', '201.0.0.2')).status).toBe(200);
  });
});

describe('ingreso al Admin', () => {
  it('sin sesión o con un pase falsificado, rechaza', async () => {
    expect((await inboxGet(new NextRequest('https://app.test/api/admin/inbox'))).status).toBe(401);
    jar.set(COOKIE_NAME, 'eyJlbWFpbCI6ImpAbS50ZXN0In0.firma-falsa');
    expect((await inboxGet(new NextRequest('https://app.test/api/admin/inbox'))).status).toBe(401);
  });

  it('con contraseña incorrecta, rechaza', async () => {
    expect((await loginAs('jefe@municipio.test', 'otra')).status).toBe(401);
    expect(jar.size).toBe(0);
  });

  it('el administrador principal entra y puede manejar cuentas', async () => {
    expect((await loginAs('jefe@municipio.test', 'clave-principal-de-prueba')).status).toBe(200);
    expect((await inboxGet(new NextRequest('https://app.test/api/admin/inbox'))).status).toBe(200);
    const created = await usersPost(json('/api/admin/users', { name: 'Ana', email: 'ana@municipio.test', role: 'AREA', area: 'Tránsito' }));
    expect(created.status).toBe(201);
    const body = await created.json();
    expect(body.password).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}-[a-z2-9]{4}$/);
    // La contraseña se guarda cifrada, nunca en texto.
    expect(JSON.stringify(db.adminUser.rows)).not.toContain(body.password);
  });
});

describe('permisos por área', () => {
  beforeEach(async () => {
    await db.adminUser.create({ data: { id: 'u1', email: 'ana@municipio.test', name: 'Ana', role: 'AREA', area: 'Tránsito', passwordHash: hashPassword('clave-de-ana-123'), createdBy: 'test' } });
    await db.incidentReport.create({ data: { id: 'r-transito', type: 'ACCIDENTE', lat: -34.66, lng: -58.36, assignedArea: 'Tránsito', municipalityId: 'm1' } });
    await db.incidentReport.create({ data: { id: 'r-defensa', type: 'ANIEGO', lat: -34.66, lng: -58.36, assignedArea: 'Defensa Civil', municipalityId: 'm1' } });
    await db.incidentReport.create({ data: { id: 'r-libre', type: 'OTRO', lat: -34.66, lng: -58.36, municipalityId: 'm1' } });
    await loginAs('ana@municipio.test', 'clave-de-ana-123');
  });
  const patch = (body: Record<string, unknown>) => inboxPatch(json('/api/admin/inbox', body, '1.1.1.1', 'PATCH'));

  it('ve solo los reclamos de su área y los sin asignar', async () => {
    const res = await inboxGet(new NextRequest('https://app.test/api/admin/inbox?view=todos'));
    const ids = (await res.json()).items.map((i: { id: string }) => i.id).sort();
    expect(ids).toEqual(['r-libre', 'r-transito']);
  });

  it('puede avanzar un reclamo de su área, pero no tocar los de otra', async () => {
    expect((await patch({ id: 'r-transito', workStatus: 'EN_REPARACION' })).status).toBe(200);
    expect(db.incidentReport.rows.find((r) => r.id === 'r-transito')!.workStatus).toBe('EN_REPARACION');
    expect((await patch({ id: 'r-defensa', workStatus: 'RESUELTO' })).status).toBe(403);
  });

  it('puede tomar un reclamo libre para su área, pero no asignarlo a otra', async () => {
    expect((await patch({ id: 'r-libre', assignedArea: 'Defensa Civil' })).status).toBe(403);
    expect((await patch({ id: 'r-libre', assignedArea: 'Tránsito' })).status).toBe(200);
    expect(db.incidentReport.rows.find((r) => r.id === 'r-libre')!.workStatus).toBe('ASIGNADO');
  });

  it('no puede cargar cortes ni manejar cuentas', async () => {
    expect((await postCut(json('/api/admin/cuts', { description: 'x', lat: -34.66, lng: -58.36 }))).status).toBe(403);
    expect((await usersGet()).status).toBe(403);
  });

  it('si se desactiva la cuenta, la sesión deja de valer al instante', async () => {
    db.adminUser.rows[0].active = false;
    expect((await inboxGet(new NextRequest('https://app.test/api/admin/inbox'))).status).toBe(401);
  });
});

describe('seguimiento del vecino', () => {
  it('muestra el estado sin datos internos', async () => {
    await db.incidentReport.create({ data: { id: 'r1', trackingCode: 'K7P3QX', type: 'SEMAFORO_APAGADO', lat: 0, lng: 0, status: 'RESUELTO', resolvedAt: new Date(), assignedArea: 'Semaforización', reporterIpHash: 'secreto' } });
    const res = await seguimiento(new NextRequest('https://app.test/api/seguimiento?c=k7p3qx'));
    const body = await res.json();
    expect(body.workStatus).toBe('RESUELTO');
    expect(body.title).toBe('Resuelto');
    expect(JSON.stringify(body)).not.toContain('secreto');
  });
  it('avisa si el número no existe o está mal escrito', async () => {
    expect((await seguimiento(new NextRequest('https://app.test/api/seguimiento?c=ZZZZZZ'))).status).toBe(404);
    expect((await seguimiento(new NextRequest('https://app.test/api/seguimiento?c=AB'))).status).toBe(400);
  });
});

describe('reportes repetidos de distintos vecinos', () => {
  it('si otro vecino ya reportó lo mismo cerca, ofrece confirmarlo en lugar de duplicar', async () => {
    const first = await (await postReport(json('/api/reports', report({ type: 'CALLE_CORTADA' }), '10.0.0.1'))).json();
    const res = await postReport(json('/api/reports', report({ type: 'CALLE_CORTADA', lat: -34.6631 }), '10.0.0.2'));
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.duplicate.id).toBe(first.incident.id);
    expect(body.duplicate.trackingCode).toBe(first.incident.trackingCode);
    expect(JSON.stringify(body)).not.toContain('reporterIpHash');
    expect(db.incidentReport.rows).toHaveLength(1);
  });

  it('si el vecino aclara que es otro problema, se crea igual', async () => {
    await postReport(json('/api/reports', report({ type: 'CALLE_CORTADA' }), '10.0.0.1'));
    const res = await postReport(json('/api/reports', report({ type: 'CALLE_CORTADA', notDuplicate: true }), '10.0.0.2'));
    expect(res.status).toBe(201);
  });

  it('un problema distinto o lejos no cuenta como repetido', async () => {
    await postReport(json('/api/reports', report({ type: 'CALLE_CORTADA' }), '10.0.0.1'));
    expect((await postReport(json('/api/reports', report({ type: 'ANIEGO' }), '10.0.0.2'))).status).toBe(201);
    expect((await postReport(json('/api/reports', report({ type: 'CALLE_CORTADA', lat: -34.6700 }), '10.0.0.3'))).status).toBe(201);
  });

  it('cualquier falla del mismo semáforo cuenta como el mismo reclamo', async () => {
    await db.trafficSignal.create({ data: { id: 'sem1', intersection: 'Mitre y Alsina', lat: -34.6628, lng: -58.3644, municipalityId: 'm1' } });
    expect((await postReport(json('/api/reports', report({ type: 'SEMAFORO_APAGADO', signalId: 'sem1' }), '10.0.0.1'))).status).toBe(201);
    const res = await postReport(json('/api/reports', report({ type: 'SEMAFORO_TILDADO', signalId: 'sem1' }), '10.0.0.2'));
    expect(res.status).toBe(409);
  });

  it('un reporte viejo ya no cuenta como repetido', async () => {
    await postReport(json('/api/reports', report({ type: 'ACCIDENTE' }), '10.0.0.1'));
    db.incidentReport.rows[0].lastActivityAt = new Date(Date.now() - 7 * 3600_000);
    expect((await postReport(json('/api/reports', report({ type: 'ACCIDENTE' }), '10.0.0.2'))).status).toBe(201);
  });

  it('confirmar el reporte existente suma una confirmación', async () => {
    const first = await (await postReport(json('/api/reports', report({ type: 'OBRA' }), '10.0.0.1'))).json();
    const id = first.incident.id;
    const res = await postVote(json(`/api/reports/${id}/vote`, { voteType: 'CONFIRM', voterKey: 'vecino-2' }, '10.0.0.2'), { params: Promise.resolve({ id }) });
    expect(res.status).toBe(200);
    expect(db.incidentReport.rows[0].confirmations).toBe(2);
  });
});

describe('cortes que se repiten (Admin)', () => {
  it('el administrador carga un corte semanal y se valida el horario', async () => {
    await loginAs('jefe@municipio.test', 'clave-principal-de-prueba');
    const base = { description: 'Feria', lat: -34.6628, lng: -58.3644, addressLabel: 'Alsina y Mitre' };
    const ok = await postCut(json('/api/admin/cuts', { ...base, recurrence: { days: [6], startTime: '08:00', endTime: '14:00' } }));
    expect(ok.status).toBe(201);
    expect(db.recurringCut.rows[0]).toMatchObject({ days: '6', startTime: '08:00', endTime: '14:00' });
    expect(db.incidentReport.rows).toHaveLength(0);
    expect((await postCut(json('/api/admin/cuts', { ...base, recurrence: { days: [], startTime: '08:00', endTime: '14:00' } }))).status).toBe(400);
    expect((await postCut(json('/api/admin/cuts', { ...base, recurrence: { days: [6], startTime: '8', endTime: '14:00' } }))).status).toBe(400);
  });
});
