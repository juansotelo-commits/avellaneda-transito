import crypto from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

const COOKIE_NAME = 'avellaneda_admin_session';
const isProd = process.env.NODE_ENV === 'production';

export type AdminRole = 'ADMIN' | 'AREA';
export interface AdminSession {
  email: string; name: string; role: AdminRole; area: string | null;
  userId: string | null; // null = administrador principal (variables de Vercel)
}

// En producción no hay valores de repuesto: si falta la variable en Vercel, el Admin queda cerrado.
// Los valores de desarrollo solo sirven en la computadora de quien programa.
function getSecret(): string | null {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  return isProd ? null : 'dev-only-local-secret';
}

export function getAdminCredentials(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) return { email, password };
  return isProd ? null : { email: 'admin@local.test', password: 'dev-local' };
}

// Compara textos sin filtrar por el tiempo de respuesta cuántos caracteres coinciden.
export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Contraseñas de empleados: scrypt con sal propia. Formato: scrypt$<sal>$<hash>
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 32);
  return `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}
export function verifyPassword(password: string, stored: string): boolean {
  const [alg, saltB64, hashB64] = stored.split('$');
  if (alg !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64url');
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64url'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}
// Contraseña temporal legible (sin letras que se confunden), para que el administrador se la pase al empleado.
export function temporaryPassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(12);
  const raw = Array.from(bytes, (b) => chars[b % chars.length]).join('');
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function createAdminToken(s: { email: string; userId: string | null }): string | null {
  const secret = getSecret();
  if (!secret) return null;
  const payload = Buffer.from(
    JSON.stringify({ email: s.email, uid: s.userId, role: 'STAFF', exp: Date.now() + 1000 * 60 * 60 * 12 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * Sesión del Admin. Para empleados, el rol y el área se leen de la base en cada pedido:
 * si se desactiva una cuenta o se le cambia el área, rige al instante.
 */
export async function verifyAdminSession(): Promise<AdminSession | null> {
  const secret = getSecret();
  if (!secret) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEqual(sig, expected)) return null;
  let parsed: { email?: string; uid?: string | null; role?: string; exp?: number };
  try { parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch { return null; }
  if (typeof parsed.exp !== 'number' || parsed.exp < Date.now() || typeof parsed.email !== 'string') return null;
  // Sesiones anteriores a las cuentas por empleado (role ADMIN sin uid) = administrador principal.
  if (!parsed.uid) {
    if (parsed.role !== 'ADMIN' && parsed.role !== 'STAFF') return null;
    const main = getAdminCredentials();
    if (!main || main.email.trim().toLowerCase() !== parsed.email.trim().toLowerCase()) return null;
    return { email: main.email, name: 'Administrador principal', role: 'ADMIN', area: null, userId: null };
  }
  const user = await prisma.adminUser.findUnique({ where: { id: parsed.uid } });
  if (!user || !user.active) return null;
  return { email: user.email, name: user.name, role: user.role === 'ADMIN' ? 'ADMIN' : 'AREA', area: user.area, userId: user.id };
}

export const isAdminRole = (s: AdminSession | null): s is AdminSession => !!s && s.role === 'ADMIN';

export { COOKIE_NAME };
