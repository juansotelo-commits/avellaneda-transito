// Base de datos falsa en memoria, con lo justo de la API de Prisma que usan las rutas.
// Permite probar las rutas sin conectarse a la base real.

type Row = Record<string, unknown>;
type Where = Record<string, unknown>;

let seq = 0;
const newId = () => `id${++seq}`;

function matches(row: Row, where: Where | undefined): boolean {
  if (!where) return true;
  return Object.entries(where).every(([key, cond]) => {
    if (key === 'OR') return (cond as Where[]).some((w) => matches(row, w));
    if (key === 'AND') return (cond as Where[]).every((w) => matches(row, w));
    const value = row[key];
    if (cond !== null && typeof cond === 'object' && !(cond instanceof Date) && !Array.isArray(cond)) {
      const c = cond as Record<string, unknown>;
      // Claves compuestas como reportId_voterKey: { reportId, voterKey }
      if (key.includes('_') && !(key in row)) return matches(row, c);
      const cmp = (v: unknown) => (v instanceof Date ? v.getTime() : v) as number;
      if ('in' in c && !(c.in as unknown[]).includes(value)) return false;
      if ('not' in c && value === c.not) return false;
      if ('gte' in c && !(value != null && cmp(value) >= cmp(c.gte))) return false;
      if ('gt' in c && !(value != null && cmp(value) > cmp(c.gt))) return false;
      if ('lte' in c && !(value != null && cmp(value) <= cmp(c.lte))) return false;
      if ('startsWith' in c && !(typeof value === 'string' && value.startsWith(c.startsWith as string))) return false;
      return true;
    }
    return value === cond;
  });
}

function model(defaults: (data: Row) => Row = () => ({})) {
  const rows: Row[] = [];
  const api = {
    rows,
    findUnique: async ({ where }: { where: Where }) => rows.find((r) => matches(r, where)) ?? null,
    findFirst: async ({ where }: { where?: Where } = {}) => rows.find((r) => matches(r, where)) ?? null,
    findMany: async ({ where, take }: { where?: Where; take?: number } = {}) =>
      rows.filter((r) => matches(r, where)).slice(0, take ?? Infinity).map((r) => ({ notes: [], ...r })),
    count: async ({ where }: { where?: Where } = {}) => rows.filter((r) => matches(r, where)).length,
    create: async ({ data }: { data: Row }) => {
      const row = { id: newId(), createdAt: new Date(), ...defaults(data), ...data };
      rows.push(row);
      return row;
    },
    createMany: async ({ data }: { data: Row[] }) => { for (const d of data) await api.create({ data: d }); return { count: data.length }; },
    update: async ({ where, data }: { where: Where; data: Row }) => {
      const row = rows.find((r) => matches(r, where));
      if (!row) throw new Error('No existe');
      for (const [k, v] of Object.entries(data)) {
        row[k] = v && typeof v === 'object' && 'increment' in (v as Row) ? (row[k] as number) + ((v as Row).increment as number) : v;
      }
      return row;
    },
    updateMany: async ({ where, data }: { where: Where; data: Row }) => {
      const list = rows.filter((r) => matches(r, where));
      list.forEach((r) => Object.assign(r, data));
      return { count: list.length };
    },
    delete: async ({ where }: { where: Where }) => { const i = rows.findIndex((r) => matches(r, where)); return rows.splice(i, 1)[0]; },
    deleteMany: async ({ where }: { where: Where }) => {
      const before = rows.length;
      for (let i = rows.length - 1; i >= 0; i--) if (matches(rows[i], where)) rows.splice(i, 1);
      return { count: before - rows.length };
    },
  };
  return api;
}

export function createFakeDb() {
  const db = {
    municipality: model(),
    roadCorridor: model(),
    trafficSignal: model(() => ({ reportCount: 0, status: 'SIN_INFORMACION', sourceType: 'CITIZEN' })),
    incidentReport: model(() => ({
      reportedAt: new Date(), lastActivityAt: new Date(), status: 'ACTIVO', workStatus: 'NUEVO', sourceType: 'CITIZEN',
      confirmations: 1, resolutions: 0, reliability: 0.45, assignedArea: null, resolvedAt: null, signalId: null,
      startsAt: null, endsAt: null, photoUrl: null, addressLabel: null, description: null, trackingCode: null, corridorCode: null,
    })),
    reportVote: model(),
    reportPhoto: model(),
    reportNote: model(),
    statusHistory: model(),
    adminUser: model(() => ({ active: true, role: 'AREA', area: null, lastLoginAt: null })),
    parkingRestriction: model(),
    recurringCut: model(() => ({ active: true })),
    $transaction: async (ops: Promise<unknown>[]) => Promise.all(ops),
  };
  return db;
}
